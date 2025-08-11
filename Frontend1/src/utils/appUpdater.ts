import { Platform, Linking, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from './config';
import api from './api';

// 应用商店地址
const APP_STORES = {
  android: 'market://details?id=com.frontend',  // Google Play
  ios: 'itms-apps://itunes.apple.com/app/id123456789', // App Store
};

// 存储键
const LAST_UPDATE_CHECK_KEY = '@app_update:last_check_time';
const IGNORED_VERSION_KEY = '@app_update:ignored_version';

// 更新信息接口
interface UpdateInfo {
  version: string;
  versionCode: number;
  changelog: string;
  forceUpdate: boolean;
  downloadUrl: {
    android: string;
    ios: string;
  };
  minRequiredVersion: number;
}

/**
 * 应用更新器
 * 处理版本检查、更新提示等功能
 */
const appUpdater = {
  /**
   * 检查应用更新
   * @param currentVersion 当前版本号
   * @param currentVersionCode 当前版本码
   * @param checkInterval 检查间隔时间（毫秒），默认24小时
   * @returns 更新信息
   */
  checkUpdate: async (
    currentVersion: string,
    currentVersionCode: number,
    checkInterval = 24 * 60 * 60 * 1000
  ): Promise<UpdateInfo | null> => {
    try {
      // 检查是否达到了检查间隔
      const lastCheckTime = await AsyncStorage.getItem(LAST_UPDATE_CHECK_KEY);
      const now = Date.now();

      if (lastCheckTime && now - parseInt(lastCheckTime, 10) < checkInterval) {
        console.log('Update check skipped: within interval');
        return null;
      }

      // 记录本次检查时间
      await AsyncStorage.setItem(LAST_UPDATE_CHECK_KEY, now.toString());

      // 获取更新信息
      const updateInfo = await api.get<UpdateInfo>('/app/update-info', {
        platform: Platform.OS,
        version: currentVersion,
        versionCode: currentVersionCode,
      });

      if (!updateInfo) {
        return null;
      }

      // 检查是否已忽略此版本
      const ignoredVersion = await AsyncStorage.getItem(IGNORED_VERSION_KEY);
      if (ignoredVersion === updateInfo.version && !updateInfo.forceUpdate) {
        return null;
      }

      // 如果有更新且版本码大于当前版本，返回更新信息
      if (updateInfo.versionCode > currentVersionCode) {
        return updateInfo;
      }

      return null;
    } catch (error) {
      console.error('检查更新失败:', error);
      return null;
    }
  },

  /**
   * 显示更新提示
   * @param updateInfo 更新信息
   */
  showUpdateDialog: (updateInfo: UpdateInfo): void => {
    if (!updateInfo) return;

    const buttons = [];

    // 非强制更新时，可以稍后更新
    if (!updateInfo.forceUpdate) {
      buttons.push({
        text: '稍后再说',
        onPress: async () => {
          // 记录已忽略的版本
          await AsyncStorage.setItem(IGNORED_VERSION_KEY, updateInfo.version);
        },
        style: 'cancel',
      });
    }

    // 添加更新按钮
    buttons.push({
      text: '立即更新',
      onPress: () => {
        appUpdater.openAppStore(updateInfo);
      },
    });

    // 显示更新提示
    Alert.alert(
      `发现新版本 ${updateInfo.version}`,
      `${updateInfo.changelog}\n\n${updateInfo.forceUpdate ? '此更新为必要更新，请立即安装' : ''}`,
      buttons,
      { cancelable: !updateInfo.forceUpdate }
    );
  },

  /**
   * 打开应用商店或下载链接
   * @param updateInfo 更新信息
   */
  openAppStore: async (updateInfo: UpdateInfo) => {
    const platform = Platform.OS;

    try {
      // 优先使用应用商店链接
      const storeUrl = APP_STORES[platform];
      const canOpenStore = await Linking.canOpenURL(storeUrl);

      if (canOpenStore) {
        Linking.openURL(storeUrl);
        return;
      }

      // 如果应用商店链接不可用，使用下载链接
      const downloadUrl = updateInfo.downloadUrl[platform];
      if (downloadUrl) {
        Linking.openURL(downloadUrl);
      } else {
        throw new Error('No download URL available');
      }
    } catch (error) {
      console.error('无法打开应用商店或下载链接:', error);
      Alert.alert(
        '无法打开应用商店',
        '请手动访问应用商店搜索并更新应用。'
      );
    }
  },

  /**
   * 检查并提示更新
   * @param currentVersion 当前版本号
   * @param currentVersionCode 当前版本码
   * @param checkInterval 检查间隔时间（毫秒）
   */
  checkAndPromptUpdate: async (
    currentVersion: string,
    currentVersionCode: number,
    checkInterval?: number
  ) => {
    const updateInfo = await appUpdater.checkUpdate(
      currentVersion,
      currentVersionCode,
      checkInterval
    );

    if (updateInfo) {
      appUpdater.showUpdateDialog(updateInfo);
      return true;
    }

    return false;
  }
};

export default appUpdater; 
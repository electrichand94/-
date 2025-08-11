/**
 * 编辑个人信息页面 - 重构版本
 * 使用React Native Elements和新的组件库
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { authService } from '../../services/auth.service';
import { User } from '../../types';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDLoading,
} from '../../components';

type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
};

export const EditProfileScreen = () => {
  const navigation = useNavigation<StackNavigationProp<ProfileStackParamList>>();
  const [showAvatarOptions, setShowAvatarOptions] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    avatar: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUserInfo();
  }, []);

  const loadUserInfo = async () => {
    try {
      setLoading(true);
      const userInfo = await authService.getCurrentUser();
      setUser(userInfo);
      setFormData({
        name: userInfo.name || '',
        email: userInfo.email || '',
        phone: userInfo.phone || '',
        avatar: userInfo.avatar || '',
      });
    } catch (error) {
      console.error('获取用户信息失败:', error);
      Alert.alert('获取用户信息失败', '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert('提示', '请输入用户名');
      return;
    }

    if (!formData.email.trim()) {
      Alert.alert('提示', '请输入邮箱地址');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert('提示', '请输入有效的邮箱地址');
      return;
    }

    try {
      setSaving(true);
      await authService.updateProfile(formData);

      Alert.alert('成功', '保存成功');
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('保存失败', error.message || '请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = () => {
    setShowAvatarOptions(true);
  };

  const selectAvatarSource = (source: 'camera' | 'gallery') => {
    setShowAvatarOptions(false);
    // 这里应该调用图片选择器
    Alert.alert('提示', `${source === 'camera' ? '拍照' : '从相册选择'}功能开发中`);
  };

  if (loading) {
    return <JDLoading />;
  }

  return (
    <SafeContainer>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <JDHeader
          title="编辑个人信息"
          showBack
          onBackPress={() => navigation.goBack()}
          rightComponent={
            <JDButton
              title={saving ? "保存中..." : "保存"}
              onPress={handleSave}
              disabled={saving}
              variant="ghost"
              customStyle={styles.saveButton}
              customTextStyle={styles.saveButtonText}
            />
          }
          customStyle={styles.header}
        />

        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            {/* 头像设置 */}
            <JDCard customStyle={styles.avatarSection}>
              <View style={styles.avatarContainer}>
                <Text style={styles.sectionTitle}>头像</Text>
                <TouchableOpacity onPress={handleAvatarChange} style={styles.avatarWrapper}>
                  <View style={styles.avatarImageContainer}>
                    {formData.avatar ? (
                      <Image source={{ uri: formData.avatar }} style={styles.avatarImage} />
                    ) : (
                      <View style={styles.avatarPlaceholder}>
                        <Text style={styles.avatarPlaceholderText}>
                          {formData.name.charAt(0).toUpperCase() || 'U'}
                        </Text>
                      </View>
                    )}
                    <View style={styles.cameraIcon}>
                      <Icon name="camera" size={16} color="#FFFFFF" />
                    </View>
                  </View>
                </TouchableOpacity>
                <Text style={styles.avatarHint}>点击更换头像</Text>
              </View>
            </JDCard>

            {/* 基本信息 */}
            <JDCard customStyle={styles.infoSection}>
              <Text style={styles.sectionTitle}>基本信息</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>用户名</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="请输入用户名"
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>邮箱地址</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="请输入邮箱地址"
                  value={formData.email}
                  onChangeText={(text) => setFormData({ ...formData, email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>手机号码</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="请输入手机号码"
                  value={formData.phone}
                  onChangeText={(text) => setFormData({ ...formData, phone: text })}
                  keyboardType="phone-pad"
                />
              </View>
            </JDCard>

            {/* 安全设置 */}
            <JDCard customStyle={styles.securitySection}>
              <Text style={styles.sectionTitle}>安全设置</Text>

              <TouchableOpacity style={styles.securityItem}>
                <View style={styles.securityItemContent}>
                  <Text style={styles.securityItemTitle}>修改密码</Text>
                  <Text style={styles.securityItemDesc}>定期修改密码保护账户安全</Text>
                </View>
                <Icon name="chevron-forward" size={20} color="#CCCCCC" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.securityItem}>
                <View style={styles.securityItemContent}>
                  <Text style={styles.securityItemTitle}>绑定手机</Text>
                  <Text style={styles.securityItemDesc}>
                    {formData.phone ? `已绑定 ${formData.phone}` : '未绑定手机号'}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={20} color="#CCCCCC" />
              </TouchableOpacity>
            </JDCard>
          </View>
        </ScrollView>

        {/* 头像选择对话框 */}
        {showAvatarOptions && (
          <View style={styles.overlay}>
            <View style={styles.avatarOptionsDialog}>
              <Text style={styles.dialogTitle}>选择头像</Text>
              <TouchableOpacity
                style={styles.avatarOption}
                onPress={() => selectAvatarSource('camera')}
              >
                <Icon name="camera" size={24} color="#FF6900" />
                <Text style={styles.avatarOptionText}>拍照</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.avatarOption}
                onPress={() => selectAvatarSource('gallery')}
              >
                <Icon name="images" size={24} color="#FF6900" />
                <Text style={styles.avatarOptionText}>从相册选择</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.avatarOptionCancel}
                onPress={() => setShowAvatarOptions(false)}
              >
                <Text style={styles.avatarOptionCancelText}>取消</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {saving && <JDLoading />}
      </KeyboardAvoidingView>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    backgroundColor: '#FF6900',
  },
  saveButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatarContainer: {
    alignItems: 'center',
    gap: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    position: 'relative',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#999999',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FF6900',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarHint: {
    fontSize: 14,
    color: '#999999',
  },
  infoSection: {
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
    backgroundColor: '#FFFFFF',
  },
  securitySection: {
    gap: 16,
  },
  securityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  securityItemContent: {
    flex: 1,
  },
  securityItemTitle: {
    fontSize: 16,
    color: '#333333',
    marginBottom: 4,
  },
  securityItemDesc: {
    fontSize: 14,
    color: '#999999',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  avatarOptionsDialog: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 24,
    width: '100%',
    gap: 16,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  avatarOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 16,
  },
  avatarOptionText: {
    fontSize: 16,
    color: '#333333',
  },
  avatarOptionCancel: {
    paddingVertical: 16,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    marginTop: 8,
  },
  avatarOptionCancelText: {
    fontSize: 16,
    color: '#999999',
  },
});

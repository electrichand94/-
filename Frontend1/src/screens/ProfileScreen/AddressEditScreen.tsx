/**
 * 地址编辑/添加页面
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { Address } from '../../types';
import { SafeContainer, JDHeader, JDButton } from '../../components';
import storage from '../../utils/storage';

// 省份数据
const PROVINCES = [
  '北京市', '上海市', '天津市', '重庆市', '河北省', '山西省', '辽宁省',
  '吉林省', '黑龙江省', '江苏省', '浙江省', '安徽省', '福建省', '江西省',
  '山东省', '河南省', '湖北省', '湖南省', '广东省', '海南省', '四川省',
  '贵州省', '云南省', '陕西省', '甘肃省', '青海省', '台湾省', '内蒙古自治区',
  '广西壮族自治区', '西藏自治区', '宁夏回族自治区', '新疆维吾尔自治区', '香港特别行政区', '澳门特别行政区'
];

// 简化的城市数据（实际项目中应该是省份关联的）
const CITIES = {
  '北京市': ['北京市'],
  '上海市': ['上海市'],
  '天津市': ['天津市'],
  '重庆市': ['重庆市'],
  '广东省': ['广州市', '深圳市', '珠海市', '汕头市', '佛山市', '韶关市', '东莞市', '中山市'],
  '江苏省': ['南京市', '苏州市', '无锡市', '常州市', '南通市', '扬州市', '徐州市'],
  '浙江省': ['杭州市', '宁波市', '温州市', '嘉兴市', '湖州市', '绍兴市', '金华市'],
  // 其他省份城市...
};

// 简化的区县数据（实际项目中应该是城市关联的）
const DISTRICTS = {
  '北京市': ['东城区', '西城区', '朝阳区', '丰台区', '石景山区', '海淀区', '昌平区'],
  '上海市': ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区'],
  '广州市': ['越秀区', '荔湾区', '海珠区', '天河区', '白云区', '黄埔区', '番禺区'],
  '深圳市': ['福田区', '罗湖区', '南山区', '宝安区', '龙岗区', '盐田区', '龙华区'],
  // 其他城市区县...
};

// 获取城市列表
const getCities = (province: string): string[] => {
  return CITIES[province] || [];
};

// 获取区县列表
const getDistricts = (city: string): string[] => {
  return DISTRICTS[city] || [];
};

type AddressStackParamList = {
  AddressList: undefined;
  AddressEdit: { address?: Address };
};

type AddressEditScreenRouteProp = RouteProp<AddressStackParamList, 'AddressEdit'>;
type AddressEditScreenNavigationProp = StackNavigationProp<AddressStackParamList>;

export const AddressEditScreen: React.FC = () => {
  const route = useRoute<AddressEditScreenRouteProp>();
  const navigation = useNavigation<AddressEditScreenNavigationProp>();

  // 如果是编辑，从路由中获取地址信息
  const editAddress = route.params?.address;
  const isEdit = !!editAddress;

  // 表单状态
  const [name, setName] = useState(editAddress?.name || '');
  const [phone, setPhone] = useState(editAddress?.phone || '');
  const [province, setProvince] = useState(editAddress?.province || '');
  const [city, setCity] = useState(editAddress?.city || '');
  const [district, setDistrict] = useState(editAddress?.district || '');
  const [address, setAddress] = useState(editAddress?.address || '');
  const [isDefault, setIsDefault] = useState(editAddress?.isDefault || false);
  const [saving, setSaving] = useState(false);

  // 表单错误状态
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [addressError, setAddressError] = useState('');

  // 选择器状态
  const [selectorType, setSelectorType] = useState<'province' | 'city' | 'district' | null>(null);
  const [selectorVisible, setSelectorVisible] = useState(false);

  // 可选城市和区县列表
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);

  // 当省份改变时更新城市列表
  useEffect(() => {
    if (province) {
      const cities = getCities(province);
      setAvailableCities(cities);

      // 如果当前城市不在新的城市列表中，重置城市和区县
      if (!cities.includes(city)) {
        setCity('');
        setDistrict('');
      }
    } else {
      setAvailableCities([]);
      setCity('');
      setDistrict('');
    }
  }, [province]);

  // 当城市改变时更新区县列表
  useEffect(() => {
    if (city) {
      const districts = getDistricts(city);
      setAvailableDistricts(districts);

      // 如果当前区县不在新的区县列表中，重置区县
      if (!districts.includes(district)) {
        setDistrict('');
      }
    } else {
      setAvailableDistricts([]);
      setDistrict('');
    }
  }, [city]);

  // 打开选择器
  const openSelector = (type: 'province' | 'city' | 'district') => {
    setSelectorType(type);
    setSelectorVisible(true);
  };

  // 关闭选择器
  const closeSelector = () => {
    setSelectorVisible(false);
    setSelectorType(null);
  };

  // 选择项目
  const handleSelect = (value: string) => {
    if (selectorType === 'province') {
      setProvince(value);
    } else if (selectorType === 'city') {
      setCity(value);
    } else if (selectorType === 'district') {
      setDistrict(value);
    }
    closeSelector();
  };

  // 验证表单
  const validateForm = (): boolean => {
    let isValid = true;

    // 验证姓名
    if (!name.trim()) {
      setNameError('请输入收货人姓名');
      isValid = false;
    } else {
      setNameError('');
    }

    // 验证手机号
    if (!phone.trim()) {
      setPhoneError('请输入手机号码');
      isValid = false;
    } else if (!/^1[3-9]\d{9}$/.test(phone)) {
      setPhoneError('请输入有效的手机号码');
      isValid = false;
    } else {
      setPhoneError('');
    }

    // 验证详细地址
    if (!address.trim()) {
      setAddressError('请输入详细地址');
      isValid = false;
    } else {
      setAddressError('');
    }

    return isValid;
  };

  // 保存地址
  const handleSaveAddress = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    console.log('开始保存地址...');

    try {
      const newAddress: Address = {
        id: editAddress?.id || '',
        name,
        phone,
        province,
        city,
        district,
        address,
        isDefault,
      };

      console.log('准备保存地址:', JSON.stringify(newAddress));

      if (isEdit) {
        // 更新地址
        console.log('更新现有地址:', newAddress.id);
        await storage.user.updateAddress(newAddress);

        Alert.alert('成功', '地址已更新', [
          {
            text: '确定', onPress: () => {
              console.log('地址更新成功，返回地址列表');
              navigation.goBack();
            }
          }
        ]);
      } else {
        // 添加新地址
        console.log('添加新地址');
        const result = await storage.user.addAddress(newAddress);
        console.log('添加地址结果:', result.length, '个地址');

        Alert.alert('成功', '地址已添加', [
          {
            text: '确定', onPress: () => {
              console.log('地址添加成功，返回地址列表');
              navigation.goBack();
            }
          }
        ]);
      }
    } catch (error) {
      console.error('保存地址失败:', error);
      Alert.alert('保存失败', '请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeContainer>
      <JDHeader
        title={isEdit ? "编辑地址" : "添加地址"}
        showBack
        onBackPress={() => navigation.goBack()}
        customStyle={styles.header}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoid}
      >
        <ScrollView style={styles.scrollView}>
          <View style={styles.formContainer}>
            {/* 收货人信息 */}
            <View style={styles.formSection}>
              <Text style={styles.sectionTitle}>收货人信息</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>姓名</Text>
                <TextInput
                  style={[styles.input, nameError ? styles.inputError : null]}
                  placeholder="收货人姓名"
                  value={name}
                  onChangeText={setName}
                />
                {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>手机号码</Text>
                <TextInput
                  style={[styles.input, phoneError ? styles.inputError : null]}
                  placeholder="手机号码"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={11}
                />
                {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}
              </View>
            </View>

            {/* 收货地址 */}
            <View style={styles.formSection}>
              <Text style={styles.sectionTitle}>收货地址</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>省份</Text>
                <TouchableOpacity
                  style={[styles.input, styles.selector]}
                  onPress={() => openSelector('province')}
                >
                  <Text style={province ? styles.inputText : styles.placeholderText}>
                    {province || "请选择省份"}
                  </Text>
                  <Icon name="chevron-down" size={16} color="#999" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>城市</Text>
                <TouchableOpacity
                  style={[styles.input, styles.selector, !province ? styles.disabledInput : null]}
                  onPress={() => province && openSelector('city')}
                  disabled={!province}
                >
                  <Text style={city ? styles.inputText : styles.placeholderText}>
                    {city || (province ? "请选择城市" : "请先选择省份")}
                  </Text>
                  <Icon name="chevron-down" size={16} color="#999" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>区县</Text>
                <TouchableOpacity
                  style={[styles.input, styles.selector, !city ? styles.disabledInput : null]}
                  onPress={() => city && openSelector('district')}
                  disabled={!city}
                >
                  <Text style={district ? styles.inputText : styles.placeholderText}>
                    {district || (city ? "请选择区县" : "请先选择城市")}
                  </Text>
                  <Icon name="chevron-down" size={16} color="#999" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>详细地址</Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.multilineInput,
                    addressError ? styles.inputError : null
                  ]}
                  placeholder="街道门牌信息"
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  numberOfLines={3}
                />
                {addressError ? <Text style={styles.errorText}>{addressError}</Text> : null}
              </View>
            </View>

            {/* 设置默认地址 */}
            <View style={styles.formSection}>
              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>设为默认地址</Text>
                <Switch
                  value={isDefault}
                  onValueChange={setIsDefault}
                  trackColor={{ false: "#D9D9D9", true: "#FF6900" }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </View>
        </ScrollView>

        {/* 底部保存按钮 */}
        <View style={styles.footer}>
          <JDButton
            title={isEdit ? "保存修改" : "保存地址"}
            onPress={handleSaveAddress}
            loading={saving}
            disabled={saving}
            customButtonStyle={styles.saveButton}
          />
        </View>
      </KeyboardAvoidingView>

      {/* 选择器模态框 */}
      <Modal
        visible={selectorVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={closeSelector}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectorType === 'province' ? '选择省份' :
                  selectorType === 'city' ? '选择城市' : '选择区县'}
              </Text>
              <TouchableOpacity onPress={closeSelector}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={
                selectorType === 'province' ? PROVINCES :
                  selectorType === 'city' ? availableCities :
                    availableDistricts
              }
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.selectorItem}
                  onPress={() => handleSelect(item)}
                >
                  <Text style={[
                    styles.selectorItemText,
                    (selectorType === 'province' && item === province) ||
                      (selectorType === 'city' && item === city) ||
                      (selectorType === 'district' && item === district)
                      ? styles.selectorItemSelected
                      : null
                  ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
              style={styles.selectorList}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#FF6900',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  formContainer: {
    padding: 16,
  },
  formSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
  },
  selector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
  },
  placeholderText: {
    flex: 1,
    fontSize: 16,
    color: '#999999',
  },
  disabledInput: {
    backgroundColor: '#F0F0F0',
    borderColor: '#CCCCCC',
  },
  inputError: {
    borderColor: '#FF4444',
  },
  errorText: {
    color: '#FF4444',
    fontSize: 12,
    marginTop: 4,
  },
  multilineInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 16,
    color: '#333333',
  },
  footer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  saveButton: {
    backgroundColor: '#FF6900',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end', // 从底部弹出
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    width: '100%',
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  selectorList: {
    maxHeight: 400,
  },
  selectorItem: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  selectorItemText: {
    fontSize: 16,
    color: '#333333',
  },
  selectorItemSelected: {
    fontWeight: 'bold',
    color: '#FF6900',
  },
});

export default AddressEditScreen; 
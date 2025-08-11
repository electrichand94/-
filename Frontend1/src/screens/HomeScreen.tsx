/**
 * 首页组件 - 仿淘宝天猫设计
 * 完全按照提供的UI图片实现
 * 使用优化的性能组件
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  FlatList,
  Alert,
  TextInput,
  StatusBar,
  Modal,
  Animated,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation';
import { theme } from '../theme';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  JDCard,
  JDSearchBar,
  JDSkeleton,
} from '../components';
import SmartImage from '../components/common/SmartImage';
import OptimizedScreen from '../components/common/OptimizedScreen';
import productService from '../services/product.service';
import categoryService, { Category } from '../services/category.service';
import { Product } from '../types';
import { getApiBaseUrl, getImageUrl } from '../utils/config';
import { Analytics } from '../utils/analytics';
import { useBatchImagePreload } from '../hooks/useImageLazyLoad';
import PageViewTracker from '../components/common/PageViewTracker';
import DebugPageViewTracker from '../components/common/DebugPageViewTracker';
import { usePageTracking } from '../hooks/usePageTracking';

const { width, height } = Dimensions.get('window');

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList>;

// 扩展分类接口以包含UI相关属性
interface ExtendedCategory extends Category {
  icon?: string;
  color?: string;
}

// 顶部标签数据
const topTabs = [
  { id: '1', name: '关注', active: false },
  { id: '2', name: '推荐', active: true },
  { id: '3', name: '闪购', active: false },
  { id: '4', name: '国补', active: false },
  { id: '5', name: '新上市', active: false },
  { id: '6', name: '居家', active: false },
  { id: '7', name: '运动', active: false },
];

// 默认分类图标映射
const categoryIconMap: { [key: string]: string } = {
  '手机': 'phone-android',
  '电脑': 'laptop',
  '家电': 'tv',
  '服装': 'checkroom',
  '美妆': 'face',
  '母婴': 'child-care',
  '食品': 'restaurant',
  '图书': 'book',
  '运动': 'fitness-center',
  '户外': 'terrain',
  '数码': 'devices',
  '居家': 'home',
  '护肤': 'spa',
  '穿搭': 'style',
  '上新': 'new-releases',
  '折上折': 'local-offer',
};

// 默认分类颜色映射
const categoryColorMap: { [key: string]: string } = {
  '手机': '#FF6B35',
  '电脑': '#4ECDC4',
  '家电': '#45B7D1',
  '服装': '#96CEB4',
  '美妆': '#FFEAA7',
  '母婴': '#DDA0DD',
  '食品': '#98D8C8',
  '图书': '#F7DC6F',
  '运动': '#FF9F43',
  '户外': '#6C5CE7',
  '数码': '#A29BFE',
  '居家': '#FD79A8',
  '护肤': '#FDCB6E',
  '穿搭': '#E17055',
  '上新': '#00B894',
  '折上折': '#E84393',
};

export const HomeScreen = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();

  // 页面访问跟踪
  usePageTracking({
    pageName: 'HomeScreen',
    properties: {
      source: 'tab_navigation'
    },
    trackTimeOnPage: true
  });

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchValue, setSearchValue] = useState('');
  const [activeTab, setActiveTab] = useState('推荐');
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  // 动画值
  const slideAnim = useRef(new Animated.Value(0)).current;

  // 真实数据状态
  const [categories, setCategories] = useState<ExtendedCategory[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<ExtendedCategory[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [hotProducts, setHotProducts] = useState<Product[]>([]);
  const [bestSellingProducts, setBestSellingProducts] = useState<Product[]>([]);

  // 商品是否为空状态
  const [isEmpty, setIsEmpty] = useState(false);

  // 初始化数据加载
  useEffect(() => {
    loadHomeData();
  }, []);

  // 初始化分析工具
  useEffect(() => {
    try {
      Analytics.init();
      console.log('分析工具初始化成功');
    } catch (error) {
      console.warn('分析工具初始化失败:', error);
    }
  }, []);

  // 获取所有商品图片URL进行预加载
  const getProductImages = useCallback(() => {
    const images: string[] = [];

    // 收集所有商品的图片
    const collectImages = (products: Product[]) => {
      products.forEach(product => {
        if (product.mainImage) {
          images.push(product.mainImage);
        }
        if (product.images && Array.isArray(product.images)) {
          product.images.slice(0, 1).forEach(img => {
            if (img && !images.includes(img)) {
              images.push(img);
            }
          });
        }
      });
    };

    // 从各个商品集合中收集图片
    collectImages(featuredProducts);
    collectImages(newProducts);
    collectImages(hotProducts);
    collectImages(bestSellingProducts);

    return images;
  }, [featuredProducts, newProducts, hotProducts, bestSellingProducts]);

  // 预加载商品图片
  const { loadedCount, totalCount, progress } = useBatchImagePreload(
    getProductImages(),
    { enableCache: true }
  );

  // 加载首页数据
  const loadHomeData = async () => {
    try {
      setLoading(true);
      setIsEmpty(false);
      console.log('开始加载首页数据...');

      // 分步加载数据，避免并发请求导致的性能问题
      let categoriesData: Category[] = [];
      let featuredData: Product[] = [];
      let newData: Product[] = [];
      let hotData: Product[] = [];
      let bestSellingData: Product[] = [];

      // 1. 加载分类数据
      try {
        console.log('正在加载分类数据...');
        categoriesData = await categoryService.getAllCategories(true);
        console.log('分类数据加载成功:', categoriesData?.length || 0, '个分类');

        // 处理分类数据，添加图标和颜色
        const processedCategories: ExtendedCategory[] = categoriesData.slice(0, 8).map((category) => ({
          ...category,
          icon: categoryIconMap[category.name] || 'category',
          color: categoryColorMap[category.name] || '#666'
        }));

        setAllCategories(categoriesData);
        setCategories(processedCategories);
        setSelectedCategories(processedCategories);
      } catch (error) {
        console.error('加载分类数据失败:', error);
      }

      // 2. 加载推荐商品
      try {
        console.log('正在加载推荐商品...');
        featuredData = await productService.getFeaturedProducts(6);
        console.log('推荐商品加载成功:', featuredData?.length || 0, '个商品');
        setFeaturedProducts(featuredData);
      } catch (error) {
        console.error('加载推荐商品失败:', error);
      }

      // 3. 加载新品（延迟加载以避免并发）
      try {
        console.log('正在加载新品...');
        await new Promise(resolve => setTimeout(resolve, 300)); // 延迟300ms
        const newProductsResponse = await productService.getProducts({ sort: '-createdAt', limit: 6 });
        newData = newProductsResponse.products || [];
        console.log('新品加载成功:', newData?.length || 0, '个商品');
        setNewProducts(newData);
      } catch (error) {
        console.error('加载新品失败:', error);
        // 如果新品加载失败，使用推荐商品作为备选
        setNewProducts(featuredData);
      }

      // 4. 加载热门商品（延迟加载）
      try {
        console.log('正在加载热门商品...');
        await new Promise(resolve => setTimeout(resolve, 300)); // 延迟300ms
        const hotProductsResponse = await productService.getProducts({ sort: '-rating', limit: 6 });
        hotData = hotProductsResponse.products || [];
        console.log('热门商品加载成功:', hotData?.length || 0, '个商品');
        setHotProducts(hotData);
      } catch (error) {
        console.error('加载热门商品失败:', error);
        // 如果热门商品加载失败，使用推荐商品作为备选
        setHotProducts(featuredData);
      }

      // 5. 加载畅销商品（延迟加载）
      try {
        console.log('正在加载畅销商品...');
        await new Promise(resolve => setTimeout(resolve, 300)); // 延迟300ms
        bestSellingData = await productService.getBestSellingProducts(6);
        console.log('畅销商品加载成功:', bestSellingData?.length || 0, '个商品');
        setBestSellingProducts(bestSellingData);
      } catch (error) {
        console.error('加载畅销商品失败:', error);
        // 如果畅销商品加载失败，使用推荐商品作为备选
        setBestSellingProducts(featuredData);
      }

      console.log('首页数据加载完成');

      // 检查是否有商品数据
      const hasProducts = featuredData.length > 0 || newData.length > 0 ||
        hotData.length > 0 || bestSellingData.length > 0;

      setIsEmpty(!hasProducts);

    } catch (error) {
      console.error('加载首页数据失败:', error);
      Alert.alert('加载失败', '网络连接异常，请稍后重试');
      setIsEmpty(true);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHomeData();
    setRefreshing(false);
  };

  const handleSearch = () => {
    if (searchValue.trim()) {
      navigation.navigate('SearchResults', { query: searchValue });
    } else {
      navigation.navigate('Search');
    }
  };

  const handleSearchFocus = () => {
    // 当搜索框获取焦点时，直接跳转到搜索页面
    navigation.navigate('Search', { query: searchValue });
  };

  // 处理分类管理
  const handleCategoryManage = () => {
    setShowCategoryModal(true);
  };

  // 处理标签切换
  const handleTabPress = (tabName: string) => {
    setActiveTab(tabName);
  };

  // 顶部搜索栏
  const renderSearchHeader = useCallback(() => (
    <View style={styles.searchHeader}>
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="扩展副屏支架"
            placeholderTextColor="#999"
            value={searchValue}
            onChangeText={setSearchValue}
            onFocus={handleSearchFocus}
          />
        </View>
        <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
          <Text style={styles.searchButtonText}>搜索</Text>
        </TouchableOpacity>
      </View>
    </View>
  ), [searchValue, handleSearchFocus, handleSearch]);

  // 顶部标签栏
  const renderTopTabs = useCallback(() => (
    <View style={styles.topTabsContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topTabsScroll}>
        {topTabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.topTab, tab.name === activeTab && styles.topTabActive]}
            onPress={() => handleTabPress(tab.name)}
          >
            <Text style={[styles.topTabText, tab.name === activeTab && styles.topTabTextActive]}>
              {tab.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  ), [activeTab, handleTabPress]);

  // 分类网格组件
  const renderCategoriesGrid = useCallback(() => (
    <View style={styles.categoriesContainer}>
      <View style={styles.categoriesGrid}>
        {selectedCategories.map((category) => (
          <TouchableOpacity
            key={category.id || category._id}
            style={styles.categoryItem}
            onPress={() => navigation.navigate('Category', { categoryId: category.id || category._id })}
          >
            <View style={[styles.categoryIcon, { backgroundColor: (category.color || '#666') + '20' }]}>
              <MaterialIcons name={category.icon || 'category'} size={24} color={category.color || '#666'} />
            </View>
            <Text style={styles.categoryText}>{category.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={styles.categoryManageButton} onPress={handleCategoryManage}>
        <MaterialIcons name="keyboard-arrow-down" size={20} color="#666" />
      </TouchableOpacity>
    </View>
  ), [selectedCategories, navigation, handleCategoryManage]);

  // 商品卡片组件 - 使用SmartImage进行懒加载
  const renderProductCard = useCallback((product: Product, index: number) => {
    const productId = product.id || product._id;
    const imageUrl = product.mainImage || (product.images && product.images[0]) || '';

    return (
      <TouchableOpacity
        key={productId || index}
        style={styles.productCard}
        onPress={() => {
          if (productId) {
            navigation.navigate('ProductDetail', { id: productId });
          } else {
            console.error('商品ID为空，无法导航');
          }
        }}
      >
        <SmartImage
          source={{ uri: imageUrl }}
          style={styles.productImage}
          placeholder="https://via.placeholder.com/200x200?text=加载中..."
          resizeMode="cover"
          cachePolicy="memory-disk"
        />
        <View style={styles.productInfo}>
          <Text style={styles.productTitle} numberOfLines={2}>
            {product.name || '商品名称'}
          </Text>
          <View style={styles.productPriceContainer}>
            <Text style={styles.productPrice}>
              ¥{typeof product.price === 'number' ? product.price.toFixed(2) : product.price || '0.00'}
            </Text>
            {product.originalPrice && product.originalPrice > product.price && (
              <Text style={styles.productOriginalPrice}>
                ¥{typeof product.originalPrice === 'number' ? product.originalPrice.toFixed(2) : product.originalPrice}
              </Text>
            )}
          </View>
          <Text style={styles.productSales}>
            {product.salesCount ? `已售${product.salesCount}+` : '新品上市'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }, [navigation]);

  // 商品列表组件
  const renderProductsList = useCallback(() => {
    // 智能合并商品数据，避免重复
    const allProducts: Product[] = [];
    const addedIds = new Set<string>();

    // 添加推荐商品
    featuredProducts.slice(0, 2).forEach(product => {
      const id = product.id || product._id;
      if (id && !addedIds.has(id)) {
        allProducts.push(product);
        addedIds.add(id);
      }
    });

    // 添加畅销商品
    bestSellingProducts.slice(0, 2).forEach(product => {
      const id = product.id || product._id;
      if (id && !addedIds.has(id) && allProducts.length < 8) {
        allProducts.push(product);
        addedIds.add(id);
      }
    });

    // 添加新品
    newProducts.slice(0, 2).forEach(product => {
      const id = product.id || product._id;
      if (id && !addedIds.has(id) && allProducts.length < 8) {
        allProducts.push(product);
        addedIds.add(id);
      }
    });

    // 添加热门商品
    hotProducts.slice(0, 2).forEach(product => {
      const id = product.id || product._id;
      if (id && !addedIds.has(id) && allProducts.length < 8) {
        allProducts.push(product);
        addedIds.add(id);
      }
    });

    if (loading) {
      return (
        <View style={styles.productsContainer}>
          <View style={styles.productsGrid}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <View key={item} style={styles.productCard}>
                <JDSkeleton width="100%" height={120} />
                <View style={styles.productInfo}>
                  <JDSkeleton width="80%" height={12} />
                  <JDSkeleton width="60%" height={14} />
                  <JDSkeleton width="40%" height={10} />
                </View>
              </View>
            ))}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.productsContainer}>
        <View style={styles.productsGrid}>
          {allProducts.map((product, index) => renderProductCard(product, index))}
        </View>
      </View>
    );
  }, [featuredProducts, bestSellingProducts, newProducts, hotProducts, loading, renderProductCard]);

  // 分类管理模态框
  const renderCategoryModal = useCallback(() => (
    <Modal
      visible={showCategoryModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowCategoryModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>管理分类</Text>
            <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
              <MaterialIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            <View style={styles.modalCategoriesGrid}>
              {allCategories.map((category) => {
                const categoryIcon = categoryIconMap[category.name] || 'category';
                const categoryColor = categoryColorMap[category.name] || '#666';
                const isSelected = selectedCategories.some(selected =>
                  (selected.id || selected._id) === (category.id || category._id)
                );

                return (
                  <TouchableOpacity
                    key={category.id || category._id}
                    style={[styles.modalCategoryItem, isSelected && styles.modalCategoryItemSelected]}
                    onPress={() => {
                      // 处理分类选择逻辑
                      const categoryId = category.id || category._id;
                      const isCurrentlySelected = selectedCategories.some(selected =>
                        (selected.id || selected._id) === categoryId
                      );

                      if (isCurrentlySelected) {
                        // 取消选择
                        setSelectedCategories(prev => prev.filter(selected =>
                          (selected.id || selected._id) !== categoryId
                        ));
                      } else if (selectedCategories.length < 8) {
                        // 添加选择（最多8个）
                        setSelectedCategories(prev => [...prev, {
                          ...category,
                          icon: categoryIcon,
                          color: categoryColor
                        }]);
                      }
                    }}
                  >
                    <View style={[styles.modalCategoryIcon, { backgroundColor: categoryColor + '20' }]}>
                      <MaterialIcons name={categoryIcon} size={20} color={categoryColor} />
                    </View>
                    <Text style={styles.modalCategoryText}>{category.name}</Text>
                    {isSelected && (
                      <View style={styles.selectedIndicator}>
                        <MaterialIcons name="check" size={16} color="#FF6600" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  ), [showCategoryModal, allCategories, selectedCategories]);

  // 渲染整个主体内容
  const renderContent = useCallback(() => (
    <>
      {/* 顶部搜索栏 */}
      {renderSearchHeader()}

      {/* 顶部标签栏 */}
      {renderTopTabs()}

      {/* 分类网格 */}
      {renderCategoriesGrid()}

      {/* 商品列表 */}
      {renderProductsList()}

      {/* 分类管理模态框 */}
      {renderCategoryModal()}
    </>
  ), [renderSearchHeader, renderTopTabs, renderCategoriesGrid, renderProductsList, renderCategoryModal]);

  return (
    <>
      {/* 页面访问跟踪 - 调试版本 */}
      <DebugPageViewTracker screenName="HomeScreen" />
      <PageViewTracker screenName="HomeScreen" />

      <StatusBar barStyle="light-content" backgroundColor="#FF6600" />
      <OptimizedScreen
        screenName="HomeScreen"
        isLoading={loading}
        isEmpty={isEmpty}
        onRefresh={onRefresh}
        refreshing={refreshing}
        emptyStateMessage="暂无商品数据"
        emptyStateIcon="🛒"
        enableScrollView={true}
        contentContainerStyle={styles.scrollContent}
        showPerformanceStats={__DEV__}
      >
        {renderContent()}
      </OptimizedScreen>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  // 搜索头部样式
  searchHeader: {
    backgroundColor: '#FF6600',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 36,
    marginRight: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    padding: 0,
  },
  searchButton: {
    backgroundColor: '#FF4500',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  // 顶部标签样式
  topTabsContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  topTabsScroll: {
    paddingHorizontal: 16,
  },
  topTab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 8,
  },
  topTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#FF6600',
  },
  topTabText: {
    fontSize: 14,
    color: '#666',
  },
  topTabTextActive: {
    color: '#FF6600',
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  // 分类网格样式
  categoriesContainer: {
    backgroundColor: '#fff',
    marginTop: 8,
    paddingVertical: 16,
    position: 'relative',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
  },
  categoryItem: {
    width: (width - 64) / 4,
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  categoryManageButton: {
    position: 'absolute',
    right: 16,
    top: 16,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // 商品列表样式
  productsContainer: {
    backgroundColor: '#fff',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 16,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  // 商品卡片样式
  productCard: {
    width: (width - 32) / 2,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 12,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    overflow: 'hidden', // 确保圆角生效
  },
  productImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    resizeMode: 'cover',
  },
  productInfo: {
    padding: 8,
  },
  productTitle: {
    fontSize: 12,
    color: '#333',
    marginBottom: 4,
    lineHeight: 16,
  },
  productPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF6600',
    marginRight: 8,
  },
  productOriginalPrice: {
    fontSize: 10,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  productSales: {
    fontSize: 10,
    color: '#999',
  },
  // 模态框样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  modalCategoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  modalCategoryItem: {
    width: (width - 80) / 4,
    alignItems: 'center',
    marginBottom: 20,
  },
  modalCategoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalCategoryText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  modalCategoryItemSelected: {
    backgroundColor: '#FFF5F0',
    borderWidth: 1,
    borderColor: '#FF6600',
    borderRadius: 8,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});

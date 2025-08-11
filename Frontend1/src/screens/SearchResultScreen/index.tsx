/**
 * 搜索结果页面 - 完全按照京东风格设计
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Alert,
  Dimensions,
  TextInput,
  StatusBar,
  Modal,
  Animated,
  SafeAreaView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import productService from '../../services/product.service';
import { Product } from '../../types';
import { getApiServerUrl, getImageUrl } from '../../utils/config';
import SmartImage from '../../components/common/SmartImage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_WIDTH = (SCREEN_WIDTH - 45) / 2;

type SearchResultStackParamList = {
  SearchResults: { query: string };
  ProductDetail: { id: string };
  Search: undefined;
};

interface RouteParams {
  query: string;
}

// 排序类型
type SortType = 'comprehensive' | 'sales' | 'price_asc' | 'price_desc';

// 筛选面板数据
const FILTER_DATA = {
  services: [
    { id: 'jd_logistics', name: '京东物流', selected: false },
    { id: 'time_limit', name: '限时优惠', selected: false },
    { id: 'global_shopping', name: '全球购', selected: false },
    { id: 'gift_support', name: '支持送礼', selected: false },
    { id: 'promotion', name: '促销', selected: false },
    { id: 'installment', name: '货到付款', selected: false },
  ],
  priceRanges: [
    { id: 'range1', name: '¥0-80', min: 0, max: 80, selected: false },
    { id: 'range2', name: '¥80-700', min: 80, max: 700, selected: false },
    { id: 'range3', name: '¥700-6580', min: 700, max: 6580, selected: false },
  ],
  brands: [
    { id: 'xiaomi', name: '小米', selected: false },
    { id: 'victoriat', name: 'VICTORIAT...', selected: false },
    { id: 'anniu', name: '暗牛', selected: false },
    { id: 'bubm', name: 'BUBM', selected: false },
    { id: 'jingdong', name: '京东京造', selected: false },
    { id: 'jichuan', name: '极川', selected: false },
    { id: 'taikesen', name: '泰克森', selected: false },
    { id: 'milooky', name: 'Milooky', selected: false },
    { id: 'lenovo', name: '联想lenovo', selected: false },
  ],
  categories: [
    { id: 'function_bag', name: '功能包', selected: false },
    { id: 'men_bag', name: '男包', selected: false },
    { id: 'computer_bag', name: '电脑整机', selected: false },
  ],
};



export const SearchResultScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<SortType>('comprehensive');
  const [activeCategory, setActiveCategory] = useState('全部');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterData, setFilterData] = useState(FILTER_DATA);
  const slideAnim = useRef(new Animated.Value(300)).current;

  const navigation = useNavigation<StackNavigationProp<SearchResultStackParamList>>();
  const route = useRoute();
  const { query } = (route.params as RouteParams) || { query: '' };

  useEffect(() => {
    if (query) {
      setSearchQuery(query);
      handleSearch(query);
    }
  }, [query]);

  // 筛选面板动画
  const showFilter = () => {
    setShowFilterModal(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const hideFilter = () => {
    Animated.timing(slideAnim, {
      toValue: 300,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowFilterModal(false);
    });
  };

  const handleSearch = async (searchTerm: string = searchQuery) => {
    console.log('🔍 搜索结果页面 - 开始搜索:', searchTerm);

    if (!searchTerm.trim()) {
      Alert.alert('提示', '请输入搜索关键词');
      return;
    }

    try {
      setLoading(true);

      const response = await productService.searchProducts({
        keyword: searchTerm,
        limit: 20,
        sortBy: sortBy === 'comprehensive' ? undefined : sortBy,
      });

      console.log('搜索响应:', response);

      // 直接使用API返回的数据（已经通过mapProducts处理）
      console.log('搜索到的产品数据:', response.products);
      setProducts(response.products);

    } catch (error) {
      console.error('搜索失败:', error);
      Alert.alert('搜索失败', '请稍后重试');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // 渲染商品卡片 - 京东风格
  const renderProduct = ({ item }: { item: Product }) => {
    return (
      <TouchableOpacity
        style={styles.productCard}
        onPress={() => navigation.navigate('ProductDetail', { id: item.id || item._id })}
      >
        <View style={styles.productImageContainer}>
          <SmartImage
            source={item.mainImage || (item.images && item.images[0]) || ''}
            style={styles.productImage}
            containerStyle={styles.productImageContainer}
            resizeMode="cover"
            enableLazyLoad={true}
            enableCache={true}
            fallbackText="商品图片"
            quality="medium"
            width={ITEM_WIDTH}
            height={120}
            onError={(error) => {
              console.log('图片加载失败:', error);
            }}
          />
          {item.isOnSale && (
            <View style={styles.saleBadge}>
              <Text style={styles.saleBadgeText}>清凉季</Text>
            </View>
          )}
        </View>

        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name || '商品名称'}
          </Text>

          <View style={styles.priceContainer}>
            <Text style={styles.currentPrice}>¥{item.price || '0.00'}</Text>
            {item.originalPrice && item.originalPrice > item.price && (
              <Text style={styles.originalPrice}>¥{item.originalPrice.toFixed(2)}</Text>
            )}
          </View>

          <View style={styles.productFooter}>
            <Text style={styles.salesCount}>已售{item.salesCount || Math.floor(Math.random() * 1000) + 100}+</Text>
            <Text style={styles.goodRate}>99%好评</Text>
          </View>

          <Text style={styles.shopName} numberOfLines={1}>
            {item.shopName || 'JINSHIWQ京东自营旗舰店'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleSearchSubmit = () => {
    handleSearch(searchQuery);
  };

  // 分类标签数据
  const categories = ['全部', '新品', '秒送', '店铺', '口碑'];
  const scenarios = ['通用场景', '热销品牌', '电脑包怎么挑'];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* 顶部搜索栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
          <Icon name="chevron-back" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.searchInputContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="电脑包"
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity style={styles.cameraButton}>
          <Icon name="camera-outline" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity onPress={showFilter} style={styles.filterButton}>
          <MaterialIcons name="tune" size={20} color="#666" />
        </TouchableOpacity>
      </View>

      {/* 分类标签栏 */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryTab,
                activeCategory === category && styles.activeCategoryTab
              ]}
              onPress={() => setActiveCategory(category)}
            >
              <Text style={[
                styles.categoryText,
                activeCategory === category && styles.activeCategoryText
              ]}>
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 场景分类 */}
      <View style={styles.scenarioContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {scenarios.map((scenario, index) => (
            <TouchableOpacity key={scenario} style={styles.scenarioItem}>
              <View style={styles.scenarioIcon}>
                <Icon
                  name={index === 0 ? "apps" : index === 1 ? "flame" : "help-circle"}
                  size={16}
                  color="#666"
                />
              </View>
              <Text style={styles.scenarioText}>{scenario}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 排序栏 */}
      <View style={styles.sortContainer}>
        <TouchableOpacity
          style={[styles.sortItem, sortBy === 'comprehensive' && styles.activeSortItem]}
          onPress={() => setSortBy('comprehensive')}
        >
          <Text style={[styles.sortText, sortBy === 'comprehensive' && styles.activeSortText]}>
            综合推荐
          </Text>
          {sortBy === 'comprehensive' && <Icon name="chevron-down" size={12} color="#E02020" />}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sortItem, sortBy === 'sales' && styles.activeSortItem]}
          onPress={() => setSortBy('sales')}
        >
          <Text style={[styles.sortText, sortBy === 'sales' && styles.activeSortText]}>
            销量
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sortItem, (sortBy === 'price_asc' || sortBy === 'price_desc') && styles.activeSortItem]}
          onPress={() => setSortBy(sortBy === 'price_asc' ? 'price_desc' : 'price_asc')}
        >
          <Text style={[styles.sortText, (sortBy === 'price_asc' || sortBy === 'price_desc') && styles.activeSortText]}>
            价格
          </Text>
          <View style={styles.priceArrows}>
            <Icon
              name="chevron-up"
              size={10}
              color={sortBy === 'price_asc' ? '#E02020' : '#999'}
            />
            <Icon
              name="chevron-down"
              size={10}
              color={sortBy === 'price_desc' ? '#E02020' : '#999'}
            />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.sortItem} onPress={showFilter}>
          <Text style={styles.sortText}>筛选</Text>
          <MaterialIcons name="tune" size={14} color="#666" />
        </TouchableOpacity>
      </View>

      {/* 商品列表 */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <View style={styles.skeletonGrid}>
              {[1, 2, 3, 4].map((item) => (
                <View key={item} style={styles.skeletonItem}>
                  <View style={styles.skeletonImage} />
                  <View style={styles.skeletonText} />
                  <View style={styles.skeletonPrice} />
                </View>
              ))}
            </View>
          </View>
        ) : products.length > 0 ? (
          <FlatList
            data={products}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id || item._id}
            numColumns={2}
            columnWrapperStyle={styles.productRow}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.productGrid}
          />
        ) : (
          <View style={styles.emptyResults}>
            <Icon name="search-outline" size={48} color="#CCCCCC" />
            <Text style={styles.emptyResultsTitle}>未找到相关商品</Text>
            <Text style={styles.emptyResultsDesc}>
              换个关键词试试，或者浏览推荐商品
            </Text>
          </View>
        )}
      </View>

      {/* 筛选面板 */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="none"
        onRequestClose={hideFilter}
      >
        <TouchableOpacity style={styles.modalOverlay} onPress={hideFilter}>
          <Animated.View
            style={[
              styles.filterPanel,
              {
                transform: [{ translateX: slideAnim }]
              }
            ]}
          >
            <TouchableOpacity activeOpacity={1}>
              {/* 筛选面板内容将在下一步添加 */}
              <View style={styles.filterHeader}>
                <Text style={styles.filterTitle}>服务/折扣</Text>
                <TouchableOpacity onPress={hideFilter}>
                  <Text style={styles.filterModify}>修改</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.filterContent}>
                {/* 服务选项 */}
                <View style={styles.filterSection}>
                  <View style={styles.filterOptions}>
                    {filterData.services.map((service) => (
                      <TouchableOpacity key={service.id} style={styles.filterOption}>
                        <Text style={styles.filterOptionText}>{service.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* 价格区间 */}
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>价格区间</Text>
                  <View style={styles.priceRanges}>
                    {filterData.priceRanges.map((range) => (
                      <TouchableOpacity key={range.id} style={styles.priceRange}>
                        <Text style={styles.priceRangeText}>{range.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* 品牌 */}
                <View style={styles.filterSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.filterSectionTitle}>品牌</Text>
                    <TouchableOpacity>
                      <Text style={styles.expandText}>展开 ▼</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.brandGrid}>
                    {filterData.brands.slice(0, 6).map((brand) => (
                      <TouchableOpacity key={brand.id} style={styles.brandItem}>
                        <Text style={styles.brandText}>{brand.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* 全部分类 */}
                <View style={styles.filterSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.filterSectionTitle}>全部分类</Text>
                    <Text style={styles.sectionSubtitle}>单选</Text>
                    <TouchableOpacity>
                      <Text style={styles.expandText}>展开 ▼</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.categoryGrid}>
                    {filterData.categories.map((category) => (
                      <TouchableOpacity key={category.id} style={styles.categoryItem}>
                        <Text style={styles.categoryItemText}>{category.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* 发货地 */}
                <View style={styles.filterSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.filterSectionTitle}>发货地</Text>
                    <Text style={styles.sectionSubtitle}>以实际发货为准</Text>
                    <TouchableOpacity>
                      <Text style={styles.expandText}>展开 ▼</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>

              {/* 底部按钮 */}
              <View style={styles.filterFooter}>
                <TouchableOpacity style={styles.resetButton}>
                  <Text style={styles.resetButtonText}>重置</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmButton}>
                  <Text style={styles.confirmButtonText}>确定 (1500+件商品)</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  // 顶部搜索栏
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  searchInputContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 32,
    justifyContent: 'center',
  },
  searchInput: {
    fontSize: 14,
    color: '#333',
    padding: 0,
  },
  cameraButton: {
    marginLeft: 12,
    padding: 4,
  },
  filterButton: {
    marginLeft: 8,
    padding: 4,
  },

  // 分类标签栏
  categoryContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginHorizontal: 4,
  },
  activeCategoryTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#E02020',
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
  },
  activeCategoryText: {
    color: '#E02020',
    fontWeight: '500',
  },

  // 场景分类
  scenarioContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  scenarioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 4,
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
  },
  scenarioIcon: {
    marginRight: 4,
  },
  scenarioText: {
    fontSize: 12,
    color: '#666',
  },

  // 排序栏
  sortContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  sortItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeSortItem: {
    // 激活状态样式
  },
  sortText: {
    fontSize: 14,
    color: '#666',
    marginRight: 4,
  },
  activeSortText: {
    color: '#E02020',
    fontWeight: '500',
  },
  priceArrows: {
    flexDirection: 'column',
    marginLeft: 2,
  },

  // 商品列表
  content: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  productGrid: {
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  productCard: {
    width: (SCREEN_WIDTH - 24) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  productImageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 160,
  },
  saleBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#E02020',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  saleBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '500',
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  currentPrice: {
    fontSize: 16,
    color: '#E02020',
    fontWeight: 'bold',
    marginRight: 8,
  },
  originalPrice: {
    fontSize: 12,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  salesCount: {
    fontSize: 12,
    color: '#999',
  },
  goodRate: {
    fontSize: 12,
    color: '#999',
  },
  shopName: {
    fontSize: 11,
    color: '#999',
  },

  // 加载状态
  loadingContainer: {
    flex: 1,
    padding: 8,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  skeletonItem: {
    width: (SCREEN_WIDTH - 24) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  skeletonImage: {
    width: '100%',
    height: 160,
    backgroundColor: '#F0F0F0',
  },
  skeletonText: {
    height: 16,
    backgroundColor: '#F0F0F0',
    margin: 12,
    marginBottom: 8,
    borderRadius: 4,
  },
  skeletonPrice: {
    height: 14,
    width: '60%',
    backgroundColor: '#F0F0F0',
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 4,
  },

  // 空状态
  emptyResults: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyResultsTitle: {
    fontSize: 16,
    color: '#999999',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyResultsDesc: {
    fontSize: 14,
    color: '#CCCCCC',
    textAlign: 'center',
  },

  // 筛选面板
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterPanel: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: SCREEN_WIDTH * 0.8,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: -2,
      height: 0,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  filterModify: {
    fontSize: 14,
    color: '#E02020',
  },
  filterContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  filterSection: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
    flex: 1,
  },
  expandText: {
    fontSize: 12,
    color: '#666',
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F8F8F8',
    borderRadius: 4,
    marginRight: 8,
    marginBottom: 8,
  },
  filterOptionText: {
    fontSize: 12,
    color: '#666',
  },
  priceRanges: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  priceRange: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#F8F8F8',
    borderRadius: 4,
    marginHorizontal: 4,
  },
  priceRangeText: {
    fontSize: 14,
    color: '#333',
  },
  brandGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  brandItem: {
    width: '33.33%',
    paddingVertical: 12,
    alignItems: 'center',
  },
  brandText: {
    fontSize: 14,
    color: '#333',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F8F8F8',
    borderRadius: 4,
    marginRight: 8,
    marginBottom: 8,
  },
  categoryItemText: {
    fontSize: 14,
    color: '#333',
  },
  filterFooter: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 4,
    marginRight: 8,
  },
  resetButtonText: {
    fontSize: 14,
    color: '#666',
  },
  confirmButton: {
    flex: 2,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#E02020',
    borderRadius: 4,
  },
  confirmButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});

/**
 * 店铺列表页面
 * 显示所有店铺，支持搜索和筛选
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDCard,
  JDLoading,
  JDEmpty,
  JDHeader,
  JDSearchBar,
} from '../../components';
import { Shop } from '../../types';
import shopService, { ShopFilter } from '../../services/shop.service';
import { theme } from '../../theme';

const { width } = Dimensions.get('window');

type ShopStackParamList = {
  ShopList: undefined;
  ShopDetail: { shopId: string };
};

type ShopListScreenNavigationProp = StackNavigationProp<ShopStackParamList>;

export const ShopListScreen = () => {
  const navigation = useNavigation<ShopListScreenNavigationProp>();

  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const shopTypes = [
    { key: '', label: '全部' },
    { key: 'official', label: '官方旗舰店' },
    { key: 'flagship', label: '品牌旗舰店' },
    { key: 'authorized', label: '授权专营店' },
    { key: 'personal', label: '个人店铺' },
  ];

  useEffect(() => {
    loadShops(true);
  }, [searchKeyword, selectedType]);

  const loadShops = async (reset: boolean = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      }

      const filter: ShopFilter = {
        keyword: searchKeyword,
        type: selectedType,
        page: reset ? 1 : page,
        limit: 10,
        sort: '-createdAt'
      };

      const response = await shopService.getShops(filter);

      if (reset) {
        setShops(response.shops);
      } else {
        setShops(prev => [...prev, ...response.shops]);
      }

      setHasMore(response.page < response.pages);
      if (!reset) {
        setPage(prev => prev + 1);
      }
    } catch (error) {
      console.error('加载店铺列表失败:', error);
      Alert.alert('加载失败', '无法加载店铺列表，请稍后重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadShops(true);
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      loadShops(false);
    }
  };

  const handleShopPress = (shop: Shop) => {
    // 使用 _id 字段，因为API返回的是 _id 而不是 id
    const shopId = shop._id || shop.id;
    navigation.navigate('ShopDetail', { shopId });
  };

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword);
  };

  const handleTypeSelect = (type: string) => {
    setSelectedType(type);
  };

  const renderShopTypeFilter = () => (
    <View style={styles.filterContainer}>
      <FlatList
        data={shopTypes}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.filterItem,
              selectedType === item.key && styles.activeFilterItem
            ]}
            onPress={() => handleTypeSelect(item.key)}
          >
            <Text style={[
              styles.filterText,
              selectedType === item.key && styles.activeFilterText
            ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.filterList}
      />
    </View>
  );

  const renderShopItem = ({ item }: { item: Shop }) => (
    <TouchableOpacity onPress={() => handleShopPress(item)}>
      <JDCard customStyle={styles.shopCard}>
        <View style={styles.shopHeader}>
          <Image source={{ uri: item.logo }} style={styles.shopLogo} />
          <View style={styles.shopInfo}>
            <View style={styles.shopNameRow}>
              <Text style={styles.shopName} numberOfLines={1}>
                {item.name}
              </Text>
              {item.certification?.isVerified && (
                <View style={styles.verifiedBadge}>
                  <Icon name="checkmark-circle" size={14} color="#52c41a" />
                </View>
              )}
              <View style={styles.shopTypeBadge}>
                <Text style={styles.shopTypeText}>
                  {item.type === 'official' ? '官方' :
                    item.type === 'flagship' ? '旗舰' :
                      item.type === 'authorized' ? '专营' : '个人'}
                </Text>
              </View>
            </View>
            <Text style={styles.shopDescription} numberOfLines={2}>
              {item.description}
            </Text>
            <View style={styles.shopStats}>
              <View style={styles.statItem}>
                <Icon name="cube-outline" size={14} color="#999" />
                <Text style={styles.statText}>{item.stats?.totalProducts || 0}</Text>
              </View>
              <View style={styles.statItem}>
                <Icon name="heart-outline" size={14} color="#999" />
                <Text style={styles.statText}>{item.stats?.followers || 0}</Text>
              </View>
              <View style={styles.statItem}>
                <Icon name="star" size={14} color="#faad14" />
                <Text style={styles.statText}>{item.rating?.overall?.toFixed(1) || '0.0'}</Text>
              </View>
            </View>
          </View>
        </View>

        {item.announcement && (
          <View style={styles.announcementContainer}>
            <Icon name="megaphone-outline" size={12} color="#faad14" />
            <Text style={styles.announcementText} numberOfLines={1}>
              {item.announcement}
            </Text>
          </View>
        )}
      </JDCard>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!hasMore) {
      return (
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>没有更多店铺了</Text>
        </View>
      );
    }

    if (loading && shops && shops.length > 0) {
      return (
        <View style={styles.footerContainer}>
          <JDLoading size="small" />
        </View>
      );
    }

    return null;
  };

  return (
    <SafeContainer>
      <JDHeader title="店铺" showBack />

      <View style={styles.container}>
        {/* 搜索栏 */}
        <View style={styles.searchContainer}>
          <JDSearchBar
            placeholder="搜索店铺名称"
            onSearch={handleSearch}
            value={searchKeyword}
          />
        </View>

        {/* 类型筛选 */}
        {renderShopTypeFilter()}

        {/* 店铺列表 */}
        {loading && (!shops || shops.length === 0) ? (
          <JDLoading />
        ) : !shops || shops.length === 0 ? (
          <JDEmpty
            icon="storefront-outline"
            title="暂无店铺"
            description="没有找到相关店铺"
          />
        ) : (
          <FlatList
            data={shops || []}
            renderItem={renderShopItem}
            keyExtractor={(item) => item._id || item.id}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.1}
            ListFooterComponent={renderFooter}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  filterList: {
    paddingHorizontal: 16,
  },
  filterItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
  },
  activeFilterItem: {
    backgroundColor: theme.primaryColor,
  },
  filterText: {
    fontSize: 14,
    color: '#666',
  },
  activeFilterText: {
    color: '#fff',
  },
  listContainer: {
    padding: 16,
  },
  shopCard: {
    marginBottom: 12,
  },
  shopHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  shopLogo: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    marginRight: 12,
  },
  shopInfo: {
    flex: 1,
  },
  shopNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  shopName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  verifiedBadge: {
    marginRight: 4,
  },
  shopTypeBadge: {
    backgroundColor: '#e6f7ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  shopTypeText: {
    fontSize: 10,
    color: '#1890ff',
  },
  shopDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  shopStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  statText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 2,
  },
  announcementContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffbe6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginTop: 8,
  },
  announcementText: {
    flex: 1,
    fontSize: 12,
    color: '#faad14',
    marginLeft: 4,
  },
  footerContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#999',
  },
});

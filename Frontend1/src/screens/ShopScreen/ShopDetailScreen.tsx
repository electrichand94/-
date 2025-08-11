/**
 * 店铺详情页面
 * 显示店铺信息、商品列表、评价等
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  Dimensions,
  StatusBar,
  Animated,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {
  SafeContainer,
  JDCard,
  JDButton,
  JDLoading,
  JDEmpty,
  JDHeader,
  ProductCard,
  FavoriteButton,
} from '../../components';
import { Shop, Product } from '../../types';
import shopService from '../../services/shop.service';
import { theme } from '../../theme';
import { getApiServerUrl, getImageUrl } from '../../utils/config';

const { width } = Dimensions.get('window');

type ShopStackParamList = {
  ShopDetail: { shopId: string };
  ProductDetail: { id: string };
};

type ShopDetailScreenRouteProp = RouteProp<ShopStackParamList, 'ShopDetail'>;
type ShopDetailScreenNavigationProp = StackNavigationProp<ShopStackParamList>;

export const ShopDetailScreen = () => {
  const navigation = useNavigation<ShopDetailScreenNavigationProp>();
  const route = useRoute<ShopDetailScreenRouteProp>();
  const { shopId } = route.params;

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'products' | 'info'>('products');

  // 骨架屏动画
  const skeletonOpacity = useState(new Animated.Value(0.3))[0];

  useEffect(() => {
    loadShopData();
    startSkeletonAnimation();
  }, [shopId]);

  // 启动骨架屏动画
  const startSkeletonAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(skeletonOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(skeletonOpacity, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const loadShopData = async () => {
    try {
      setLoading(true);

      // 并行加载店铺信息和商品信息
      const [shopData, productsResponse] = await Promise.all([
        shopService.getShopById(shopId),
        shopService.getShopProducts(shopId, { limit: 20 })
      ]);

      setShop(shopData);
      setFollowersCount(shopData.stats?.followers || 0);
      setProducts(productsResponse?.products || []);

      // TODO: 检查当前用户是否已关注此店铺
    } catch (error) {
      console.error('加载店铺数据失败:', error);
      Alert.alert('加载失败', '无法加载店铺信息，请稍后重试');
    } finally {
      // 添加一个小延迟，确保UI更新完成，减少闪烁
      setTimeout(() => {
        setLoading(false);
      }, 100);
    }
  };

  const loadShopProducts = async () => {
    try {
      setProductsLoading(true);
      const response = await shopService.getShopProducts(shopId, { limit: 20 });
      setProducts(response?.products || []);
    } catch (error) {
      console.error('加载店铺商品失败:', error);
      setProducts([]); // 设置为空数组，避免undefined
    } finally {
      setProductsLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    try {
      const result = await shopService.toggleFollowShop(shopId);
      setIsFollowing(result.isFollowing);
      setFollowersCount(result.followersCount);

      Alert.alert(
        '成功',
        result.isFollowing ? '已关注店铺' : '已取消关注'
      );
    } catch (error) {
      console.error('关注操作失败:', error);
      Alert.alert('操作失败', '请稍后重试');
    }
  };

  const handleProductPress = (product: Product) => {
    // 使用 _id 字段，因为API返回的是 _id 而不是 id
    const productId = product._id || product.id;
    navigation.navigate('ProductDetail', { id: productId });
  };

  const renderShopHeader = () => {
    if (!shop) return null;

    return (
      <View style={styles.headerContainer}>
        {/* 店铺横幅 */}
        <Image source={{ uri: getImageUrl(shop.banner || '') }} style={styles.banner} />

        {/* 店铺基本信息 */}
        <View style={styles.shopInfoContainer}>
          <View style={styles.shopBasicInfo}>
            <Image source={{ uri: getImageUrl(shop.logo || '') }} style={styles.shopLogo} />
            <View style={styles.shopDetails}>
              <View style={styles.shopNameRow}>
                <Text style={styles.shopName}>{shop.name}</Text>
                {shop.certification?.isVerified && (
                  <View style={styles.verifiedBadge}>
                    <Icon name="checkmark-circle" size={16} color="#52c41a" />
                    <Text style={styles.verifiedText}>已认证</Text>
                  </View>
                )}
              </View>
              <Text style={styles.shopDescription} numberOfLines={2}>
                {shop.description}
              </Text>
              <View style={styles.shopStats}>
                <Text style={styles.statText}>商品 {shop.stats?.totalProducts || 0}</Text>
                <Text style={styles.statText}>关注 {followersCount}</Text>
                <View style={styles.ratingContainer}>
                  <Icon name="star" size={14} color="#faad14" />
                  <Text style={styles.ratingText}>{shop.rating?.overall?.toFixed(1) || '0.0'}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* 操作按钮 */}
          <View style={styles.actionButtons}>
            <View style={[styles.actionButton, styles.followButton]}>
              <FavoriteButton
                type="shop"
                targetId={shop._id || shop.id}
                target={shop}
                size={16}
                onToggle={(isFavorited) => {
                  setIsFollowing(isFavorited);
                  // 可以在这里更新关注数量
                }}
              />
              <Text style={[
                styles.actionButtonText,
                isFollowing && styles.followingText
              ]}>
                {isFollowing ? '已关注' : '关注'}
              </Text>
            </View>

            <TouchableOpacity style={[styles.actionButton, styles.contactButton]}>
              <Icon name="chatbubble-outline" size={16} color="#666" />
              <Text style={styles.actionButtonText}>客服</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 店铺公告 */}
        {shop.announcement && (
          <View style={styles.announcementContainer}>
            <Icon name="megaphone-outline" size={16} color="#faad14" />
            <Text style={styles.announcementText} numberOfLines={1}>
              {shop.announcement}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      <TouchableOpacity
        style={[styles.tabItem, activeTab === 'products' && styles.activeTab]}
        onPress={() => setActiveTab('products')}
      >
        <Text style={[styles.tabText, activeTab === 'products' && styles.activeTabText]}>
          商品
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tabItem, activeTab === 'info' && styles.activeTab]}
        onPress={() => setActiveTab('info')}
      >
        <Text style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>
          店铺信息
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderProductItem = ({ item }: { item: Product }) => (
    <ProductCard
      product={item}
      onPress={() => handleProductPress(item)}
      customStyle={styles.productCard}
    />
  );

  const renderShopInfo = () => {
    if (!shop) return null;

    return (
      <ScrollView style={styles.infoContainer}>
        <JDCard customStyle={styles.infoCard}>
          <Text style={styles.infoTitle}>店铺信息</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>店铺类型：</Text>
            <Text style={styles.infoValue}>
              {shop.type === 'official' ? '官方旗舰店' :
                shop.type === 'flagship' ? '品牌旗舰店' :
                  shop.type === 'authorized' ? '授权专营店' : '个人店铺'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>主营类目：</Text>
            <Text style={styles.infoValue}>{shop.categories?.join('、') || '暂无'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>开店时间：</Text>
            <Text style={styles.infoValue}>
              {new Date(shop.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </JDCard>

        <JDCard customStyle={styles.infoCard}>
          <Text style={styles.infoTitle}>服务保障</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>退货政策：</Text>
            <Text style={styles.infoValue}>{shop.afterSales?.returnPolicy || '暂无'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>质保期：</Text>
            <Text style={styles.infoValue}>{shop.afterSales?.warrantyPeriod || 0}天</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>平均发货时间：</Text>
            <Text style={styles.infoValue}>{shop.shipping?.averageDeliveryTime || 0}天</Text>
          </View>
        </JDCard>
      </ScrollView>
    );
  };

  // 骨架屏组件
  const renderSkeleton = () => (
    <SafeContainer>
      <JDHeader title="店铺详情" showBack />
      <ScrollView style={styles.container}>
        {/* 店铺头部骨架屏 */}
        <View style={styles.skeletonShopHeader}>
          <Animated.View style={[styles.skeletonAvatar, { opacity: skeletonOpacity }]} />
          <View style={styles.skeletonInfo}>
            <Animated.View style={[styles.skeletonTitle, { opacity: skeletonOpacity }]} />
            <Animated.View style={[styles.skeletonSubtitle, { opacity: skeletonOpacity }]} />
            <Animated.View style={[styles.skeletonStats, { opacity: skeletonOpacity }]} />
          </View>
        </View>

        {/* 按钮骨架屏 */}
        <View style={styles.skeletonButtons}>
          <Animated.View style={[styles.skeletonButton, { opacity: skeletonOpacity }]} />
          <Animated.View style={[styles.skeletonButton, { opacity: skeletonOpacity }]} />
        </View>

        {/* 商品列表骨架屏 */}
        <View style={styles.skeletonProducts}>
          {[1, 2, 3, 4].map((item) => (
            <View key={item} style={styles.skeletonProduct}>
              <Animated.View style={[styles.skeletonProductImage, { opacity: skeletonOpacity }]} />
              <View style={styles.skeletonProductInfo}>
                <Animated.View style={[styles.skeletonProductTitle, { opacity: skeletonOpacity }]} />
                <Animated.View style={[styles.skeletonProductPrice, { opacity: skeletonOpacity }]} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeContainer>
  );

  if (loading) {
    return renderSkeleton();
  }

  if (!shop) {
    return (
      <SafeContainer>
        <JDHeader title="店铺详情" showBack />
        <JDEmpty
          icon="storefront-outline"
          title="店铺不存在"
          description="该店铺可能已关闭或不存在"
        />
      </SafeContainer>
    );
  }

  return (
    <SafeContainer>
      <StatusBar barStyle="light-content" backgroundColor={theme.primaryColor} />
      <JDHeader title={shop.name} showBack />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {renderShopHeader()}
        {renderTabBar()}

        {activeTab === 'products' ? (
          productsLoading ? (
            <JDLoading />
          ) : !products || products.length === 0 ? (
            <JDEmpty
              icon="cube-outline"
              title="暂无商品"
              description="店铺暂时没有上架商品"
            />
          ) : (
            <FlatList
              data={products || []}
              renderItem={renderProductItem}
              keyExtractor={(item) => item._id || item.id}
              numColumns={2}
              columnWrapperStyle={styles.productRow}
              contentContainerStyle={styles.productList}
              scrollEnabled={false}
            />
          )
        ) : (
          renderShopInfo()
        )}
      </ScrollView>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  headerContainer: {
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  banner: {
    width: '100%',
    height: 120,
    backgroundColor: '#f0f0f0',
  },
  shopInfoContainer: {
    padding: 16,
  },
  shopBasicInfo: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  shopLogo: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    marginRight: 12,
  },
  shopDetails: {
    flex: 1,
  },
  shopNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  shopName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f6ffed',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  verifiedText: {
    fontSize: 12,
    color: '#52c41a',
    marginLeft: 2,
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
  statText: {
    fontSize: 12,
    color: '#999',
    marginRight: 16,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    color: '#faad14',
    marginLeft: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.primaryColor,
  },
  followButton: {
    backgroundColor: 'transparent',
  },
  contactButton: {
    backgroundColor: 'transparent',
    borderColor: '#d9d9d9',
  },
  actionButtonText: {
    fontSize: 14,
    color: theme.primaryColor,
    marginLeft: 4,
  },
  followingText: {
    color: '#fff',
  },
  announcementContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffbe6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  announcementText: {
    flex: 1,
    fontSize: 12,
    color: '#faad14',
    marginLeft: 8,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: theme.primaryColor,
  },
  tabText: {
    fontSize: 14,
    color: '#666',
  },
  activeTabText: {
    color: theme.primaryColor,
    fontWeight: 'bold',
  },
  productList: {
    padding: 8,
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  productCard: {
    width: (width - 32) / 2,
    marginBottom: 8,
  },
  infoContainer: {
    flex: 1,
    padding: 16,
  },
  infoCard: {
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    width: 100,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  // 骨架屏样式
  skeletonShopHeader: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  skeletonAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f0f0f0',
  },
  skeletonInfo: {
    flex: 1,
    marginLeft: 12,
  },
  skeletonTitle: {
    height: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginBottom: 8,
    width: '60%',
  },
  skeletonSubtitle: {
    height: 14,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginBottom: 8,
    width: '80%',
  },
  skeletonStats: {
    height: 14,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    width: '40%',
  },
  skeletonButtons: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    marginTop: 8,
  },
  skeletonButton: {
    flex: 1,
    height: 40,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    marginHorizontal: 8,
  },
  skeletonProducts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    backgroundColor: '#fff',
    marginTop: 8,
  },
  skeletonProduct: {
    width: (width - 32) / 2,
    margin: 4,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
  },
  skeletonProductImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginBottom: 8,
  },
  skeletonProductInfo: {
    flex: 1,
  },
  skeletonProductTitle: {
    height: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginBottom: 8,
    width: '90%',
  },
  skeletonProductPrice: {
    height: 14,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    width: '50%',
  },
});

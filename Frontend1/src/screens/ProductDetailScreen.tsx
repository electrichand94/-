/**
 * 商品详情页面 - 重构版本
 * 使用React Native Elements和新的组件库
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDButton,
  JDCard,
  JDHeader,
  JDBadge,
  JDSkeletonCard,
  JDEmpty,
  FavoriteButton,
} from '../components';
import SmartImage from '../components/common/SmartImage';
import PageViewTracker from '../components/common/PageViewTracker';
import { Shop, Product } from '../types';
import productService from '../services/product.service';
import cartService from '../services/cart.service';
import { useBadge } from '../contexts/BadgeContext';
import { getApiServerUrl, getImageUrl } from '../utils/config';
import CartTestHelper from '../utils/cartTestHelper';
import quickLogin from '../utils/quickLogin';
import { usePageTracking } from '../hooks/usePageTracking';
import { Analytics } from '../utils/analytics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface RouteParams {
  id: string;
}

type ProductDetailScreenNavigationProp = StackNavigationProp<RootStackParamList>;

export const ProductDetailScreen = () => {
  const { refreshCartCount } = useBadge();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedSpecs, setSelectedSpecs] = useState<{ [key: string]: string }>({});


  const route = useRoute();
  const navigation = useNavigation<ProductDetailScreenNavigationProp>();
  const { id } = (route.params as RouteParams) || { id: null };

  // 页面访问跟踪
  usePageTracking({
    pageName: `ProductDetail_${id}`,
    properties: {
      productId: id,
      viewSource: route.params?.source || 'direct'
    },
    trackTimeOnPage: true
  });

  // 如果没有有效的商品ID，显示错误页面
  if (!id) {
    return (
      <SafeContainer>
        <JDHeader
          title="商品详情"
          showBack
          onBackPress={() => navigation.goBack()}
        />
        <JDEmpty
          icon="cube-outline"
          title="商品ID缺失"
          description="无法获取商品信息，请重新选择商品"
          buttonText="返回"
          onButtonPress={() => navigation.goBack()}
        />
      </SafeContainer>
    );
  }

  // 获取商品详情
  useEffect(() => {
    loadProductDetail();
  }, [id]);

  const loadProductDetail = async () => {
    try {
      setLoading(true);
      console.log('正在加载商品详情，ID:', id);

      // 直接从API获取商品数据
      const productData = await productService.getProductById(id);
      setProduct(productData);
      console.log('商品详情加载成功:', productData.name);

    } catch (error) {
      console.error('加载商品详情失败:', error);
      Alert.alert('加载失败', '无法加载商品信息，请稍后重试');
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;

    // 检查是否选择了所有必需的规格
    const requiredSpecs = Object.keys(product.specs || {});
    const missingSpecs = requiredSpecs.filter(spec => !selectedSpecs[spec]);

    if (missingSpecs.length > 0) {
      Alert.alert('提示', `请选择${missingSpecs.join('、')}`);
      return;
    }

    try {
      // 调用购物车服务添加商品
      const productId = product.id || product._id;
      if (!productId) {
        Alert.alert('错误', '商品ID无效');
        return;
      }

      console.log('开始添加到购物车:', {
        productId,
        quantity,
        selectedSpecs,
        productName: product.name
      });

      await cartService.addToCart({
        productId: productId,
        quantity: quantity,
        selectedSpecs: selectedSpecs,
        product: product, // 传递产品信息
      });

      console.log('成功添加到购物车');
      Alert.alert('成功', `${product.name} x${quantity} 已加入购物车`);

      // 刷新购物车角标
      refreshCartCount();

      // 跟踪事件
      Analytics.trackEvent('add_to_cart', {
        productId: productId,
        productName: product.name,
        price: product.price,
        quantity: quantity,
        currency: 'CNY'
      });

    } catch (error) {
      console.error('添加到购物车失败:', error);
      const errorMessage = error instanceof Error ? error.message : '请稍后重试';

      // 如果是认证错误，提供登录选项
      if (errorMessage.includes('登录')) {
        Alert.alert(
          '需要登录',
          '请先登录后再添加商品到购物车',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '去登录',
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
      } else {
        Alert.alert('失败', `添加到购物车失败：${errorMessage}`);
      }
    }
  };

  const handleBuyNow = () => {
    if (!product) return;

    // 检查规格选择
    const requiredSpecs = Object.keys(product.specs || {});
    const missingSpecs = requiredSpecs.filter(spec => !selectedSpecs[spec]);

    if (missingSpecs.length > 0) {
      Alert.alert('提示', `请选择${missingSpecs.join('、')}`);
      return;
    }

    Alert.alert('提示', '立即购买功能开发中...');
  };

  const handleGoToShop = () => {
    console.log('点击店铺按钮，产品信息:', product);
    console.log('店铺信息:', product?.shop);

    if (!product || !product.shop) {
      console.log('店铺信息验证失败');
      Alert.alert('提示', '店铺信息不可用');
      return;
    }

    let shopId: string | undefined;
    if (typeof product.shop === 'string') {
      shopId = product.shop;
    } else if (typeof product.shop === 'object' && product.shop) {
      shopId = product.shop._id || product.shop.id;
    }

    console.log('店铺ID:', shopId);

    if (!shopId) {
      console.log('店铺ID不可用');
      Alert.alert('提示', '店铺ID不可用');
      return;
    }

    console.log('导航到店铺详情页面，shopId:', shopId);
    try {
      navigation.navigate('ShopDetail', { shopId });
    } catch (error) {
      console.error('导航失败:', error);
      Alert.alert('错误', '无法跳转到店铺页面');
    }
  };

  const handleGoToCart = () => {
    navigation.navigate('MainTab', { screen: 'Cart' });
  };

  const renderImageItem = ({ item, index }: { item: string; index: number }) => (
    <TouchableOpacity onPress={() => setSelectedImageIndex(index)}>
      <View
        style={[
          styles.thumbnailImage,
          {
            borderWidth: selectedImageIndex === index ? 2 : 1,
            borderColor: selectedImageIndex === index ? '#e02f2f' : '#d9d9d9',
          },
        ]}
      >
        <SmartImage
          source={item}
          style={styles.thumbnailImageContent}
          enableLazyLoad={true}
          enableCache={true}
          fallbackText=""
          quality="low"
          width={60}
          height={60}
        />
      </View>
    </TouchableOpacity>
  );

  // 渲染可选择的规格（如颜色、容量）
  const renderSpecOption = (specName: string, options: string[]) => (
    <View key={specName} style={styles.specContainer}>
      <Text style={styles.specTitle}>{specName}</Text>
      <View style={styles.specOptions}>
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            onPress={() => setSelectedSpecs({ ...selectedSpecs, [specName]: option })}
            style={[
              styles.specOption,
              {
                borderColor: selectedSpecs[specName] === option ? '#e02f2f' : '#d9d9d9',
                backgroundColor: selectedSpecs[specName] === option ? '#fff0f0' : '#ffffff',
              },
            ]}
          >
            <Text
              style={[
                styles.specOptionText,
                {
                  color: selectedSpecs[specName] === option ? '#e02f2f' : '#666666',
                  fontWeight: selectedSpecs[specName] === option ? 'bold' : 'normal',
                },
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // 渲染商品参数（仅展示）
  const renderSpecificationItem = (specName: string, specValue: string) => (
    <View key={specName} style={styles.specRow}>
      <Text style={styles.specLabel}>{specName}</Text>
      <Text style={styles.specValue}>{specValue}</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeContainer>
        <JDHeader
          title="商品详情"
          showBack
          onBackPress={() => navigation.goBack()}
        />
        <ScrollView style={styles.container}>
          <View style={styles.loadingContainer}>
            <JDSkeletonCard />
            <JDSkeletonCard />
            <JDSkeletonCard />
          </View>
        </ScrollView>
      </SafeContainer>
    );
  }

  if (!product) {
    return (
      <SafeContainer>
        <JDHeader
          title="商品详情"
          showBack
          onBackPress={() => navigation.goBack()}
        />
        <JDEmpty
          icon="cube-outline"
          title="商品不存在"
          description="该商品可能已下架或不存在"
          buttonText="返回"
          onButtonPress={() => navigation.goBack()}
        />
      </SafeContainer>
    );
  }

  const images = product.images || [product.mainImage].filter(Boolean);

  return (
    <SafeContainer>
      {/* 页面访问跟踪 */}
      <PageViewTracker screenName={`ProductDetail_${id}`} />

      <JDHeader
        title="商品详情"
        showBack
        onBackPress={() => navigation.goBack()}
        rightIcon="share-outline"
        onRightPress={() => Alert.alert('提示', '分享功能开发中...')}
      />

      <ScrollView style={styles.container}>
        {/* 商品图片区域 */}
        <JDCard customStyle={styles.imageCard}>
          <View style={styles.mainImageContainer}>
            <SmartImage
              source={images[selectedImageIndex] || ''}
              style={styles.mainImage}
              containerStyle={styles.mainImageContainer}
              resizeMode="cover"
              enableLazyLoad={false}
              enableCache={true}
              fallbackText="商品图片"
              quality="high"
              width={SCREEN_WIDTH}
              height={SCREEN_WIDTH}
            />
          </View>

          {/* 图片缩略图 */}
          {images.length > 1 && (
            <View style={styles.thumbnailContainer}>
              <FlatList
                data={images}
                renderItem={renderImageItem}
                keyExtractor={(item, index) => index.toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbnailList}
              />
            </View>
          )}
        </JDCard>

        {/* 商品基本信息 */}
        <JDCard customStyle={styles.infoCard}>
          <View style={styles.priceContainer}>
            <Text style={styles.currentPrice}>¥{product.price}</Text>
            {product.originalPrice && (
              <Text style={styles.originalPrice}>¥{product.originalPrice}</Text>
            )}
          </View>

          <Text style={styles.productName}>{product.name}</Text>

          {product.tags && product.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {product.tags.map((tag, index) => (
                <JDBadge
                  key={index}
                  value={tag}
                  variant="primary"
                  size="small"
                  customBadgeStyle={styles.tag}
                />
              ))}
            </View>
          )}

          <View style={styles.metaContainer}>
            <Text style={styles.metaText}>销量: {product.salesCount || 0}+</Text>
            <Text style={styles.metaText}>评分: {product.rating || 0}分</Text>
            <Text style={styles.metaText}>评价: {product.numReviews || 0}条</Text>
          </View>
        </JDCard>

        {/* 店铺信息 */}
        {typeof product.shop === 'object' && product.shop && (
          <JDCard customStyle={styles.shopCard}>
            <TouchableOpacity
              style={styles.shopContainer}
              onPress={() => {
                console.log('点击店铺信息卡片');
                console.log('店铺信息:', product.shop);

                let shopId: string | undefined;
                if (typeof product.shop === 'string') {
                  shopId = product.shop;
                } else if (typeof product.shop === 'object' && product.shop) {
                  shopId = product.shop._id || product.shop.id;
                }

                console.log('店铺ID:', shopId);
                if (shopId) {
                  console.log('导航到店铺详情页面');
                  navigation.navigate('ShopDetail', { shopId });
                } else {
                  console.log('店铺ID不存在');
                  Alert.alert('提示', '店铺信息不可用');
                }
              }}
            >
              <SmartImage
                source={product.shop?.logo || ''}
                style={styles.shopLogo}
                enableLazyLoad={true}
                enableCache={true}
                fallbackText="店铺"
                quality="medium"
                width={40}
                height={40}
              />
              <View style={styles.shopInfo}>
                <View style={styles.shopNameRow}>
                  <Text style={styles.shopName}>{product.shop.name}</Text>
                  {product.shop.certification?.isVerified && (
                    <View style={styles.verifiedBadge}>
                      <Icon name="checkmark-circle" size={14} color="#52c41a" />
                    </View>
                  )}
                </View>
                <View style={styles.shopStats}>
                  <Text style={styles.shopStatText}>商品 {product.shop.stats?.totalProducts || 0}</Text>
                  <Text style={styles.shopStatText}>关注 {product.shop.stats?.followers || 0}</Text>
                  <View style={styles.shopRating}>
                    <Icon name="star" size={12} color="#faad14" />
                    <Text style={styles.shopRatingText}>{product.shop.rating?.overall?.toFixed(1) || '0.0'}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.shopActions}>
                <TouchableOpacity style={styles.shopActionButton}>
                  <Icon name="heart-outline" size={16} color="#666" />
                  <Text style={styles.shopActionText}>关注</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.shopActionButton}>
                  <Icon name="chatbubble-outline" size={16} color="#666" />
                  <Text style={styles.shopActionText}>客服</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </JDCard>
        )}

        {/* 规格选择 */}
        {product.specs && Object.keys(product.specs).length > 0 && (
          <JDCard customStyle={styles.specsCard}>
            <Text style={styles.sectionTitle}>选择规格</Text>
            {Object.entries(product.specs).map(([specName, options]) =>
              renderSpecOption(specName, options)
            )}
          </JDCard>
        )}

        {/* 商品参数 */}
        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <JDCard customStyle={styles.specsCard}>
            <Text style={styles.sectionTitle}>商品参数</Text>
            {Object.entries(product.specifications).map(([specName, specValue]) =>
              renderSpecificationItem(specName, specValue)
            )}
          </JDCard>
        )}

        {/* 数量选择 */}
        <JDCard customStyle={styles.quantityCard}>
          <Text style={styles.sectionTitle}>购买数量</Text>
          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
            >
              <Icon name="remove" size={20} color={quantity <= 1 ? '#d9d9d9' : '#666666'} />
            </TouchableOpacity>

            <Text style={styles.quantityText}>{quantity}</Text>

            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => setQuantity(quantity + 1)}
            >
              <Icon name="add" size={20} color="#666666" />
            </TouchableOpacity>
          </View>
        </JDCard>

        {/* 商品详情 */}
        <JDCard customStyle={styles.detailCard}>
          <Text style={styles.sectionTitle}>商品详情</Text>
          <Text style={styles.detailText}>{product.description}</Text>

          {product.features && product.features.length > 0 && (
            <View style={styles.featuresContainer}>
              <Text style={styles.featuresTitle}>商品特色</Text>
              {product.features.map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <Icon name="checkmark-circle" size={16} color="#52c41a" />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          )}
        </JDCard>
      </ScrollView>

      {/* 底部操作栏 */}
      <View style={styles.bottomBar}>
        <View style={styles.favoriteButton}>
          <FavoriteButton
            type="product"
            targetId={product.id || product._id || ''}
            target={product}
            size={24}
          />
          <Text style={styles.favoriteText}>收藏</Text>
        </View>

        <TouchableOpacity style={styles.shopButton} onPress={handleGoToShop}>
          <Icon name="storefront-outline" size={24} color="#666666" />
          <Text style={styles.shopText}>店铺</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cartButton} onPress={handleGoToCart}>
          <Icon name="cart-outline" size={24} color="#666666" />
          <Text style={styles.cartText}>购物车</Text>
        </TouchableOpacity>

        <JDButton
          title="加入购物车"
          onPress={handleAddToCart}
          variant="outline"
          customButtonStyle={styles.addToCartButton}
          customTitleStyle={styles.addToCartText}
        />

        <JDButton
          title="立即购买"
          onPress={handleBuyNow}
          variant="primary"
          customButtonStyle={styles.buyNowButton}
        />


      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    padding: 16,
  },
  imageCard: {
    margin: 16,
    padding: 0,
    overflow: 'hidden',
  },
  mainImageContainer: {
    width: '100%',
    height: SCREEN_WIDTH,
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  thumbnailList: {
    paddingHorizontal: 4,
  },
  thumbnailImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 8,
    overflow: 'hidden',
  },
  thumbnailImageContent: {
    width: '100%',
    height: '100%',
  },
  infoCard: {
    margin: 16,
    marginTop: 0,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  currentPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#e02f2f',
    marginRight: 12,
  },
  originalPrice: {
    fontSize: 16,
    color: '#999999',
    textDecorationLine: 'line-through',
  },
  productName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    lineHeight: 24,
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  tag: {
    marginRight: 8,
    marginBottom: 4,
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 14,
    color: '#666666',
  },
  // 店铺信息样式
  shopCard: {
    marginBottom: 8,
  },
  shopContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  shopLogo: {
    width: 40,
    height: 40,
    borderRadius: 6,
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
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 6,
  },
  verifiedBadge: {
    marginLeft: 4,
  },
  shopStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopStatText: {
    fontSize: 11,
    color: '#999',
    marginRight: 12,
  },
  shopRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopRatingText: {
    fontSize: 11,
    color: '#faad14',
    marginLeft: 2,
  },
  shopActions: {
    flexDirection: 'row',
  },
  shopActionButton: {
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  shopActionText: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  specsCard: {
    margin: 16,
    marginTop: 0,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  specLabel: {
    fontSize: 14,
    color: '#666666',
    flex: 1,
  },
  specValue: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  // 规格选择样式
  specContainer: {
    marginBottom: 16,
  },
  specTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  specOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 4,
    marginRight: 8,
    marginBottom: 8,
  },
  specOptionText: {
    fontSize: 14,
  },
  specContainer: {
    marginBottom: 16,
  },
  specTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  specOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  specOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  specOptionText: {
    fontSize: 14,
  },
  quantityCard: {
    margin: 16,
    marginTop: 0,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginHorizontal: 20,
    minWidth: 40,
    textAlign: 'center',
  },
  detailCard: {
    margin: 16,
    marginTop: 0,
    marginBottom: 100, // 为底部操作栏留空间
  },
  detailText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 16,
  },
  featuresContainer: {
    marginTop: 16,
  },
  featuresTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#666666',
    marginLeft: 8,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  favoriteButton: {
    alignItems: 'center',
    marginRight: 16,
  },
  favoriteText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  shopButton: {
    alignItems: 'center',
    marginRight: 16,
  },
  shopText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  cartButton: {
    alignItems: 'center',
    marginRight: 16,
  },
  cartText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  addToCartButton: {
    flex: 1,
    marginRight: 8,
  },
  addToCartText: {
    color: '#e02f2f',
  },
  buyNowButton: {
    flex: 1,
  },

});

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ImageStyle
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { theme } from '../../theme';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ImagePlaceholder } from '../../utils/placeholders';
import SmartImage from '../../components/common/SmartImage';
import PageViewTracker from '../../components/common/PageViewTracker';
import cartService, { CartItem } from '../../services/cart.service';
import { useBadge } from '../../contexts/BadgeContext';

// 导航类型定义
type RootStackParamList = {
  ShopDetail: { shopId: string };
  Checkout: { selectedItems: CartItem[] };
};

type CartScreenNavigationProp = StackNavigationProp<RootStackParamList>;

export const CartScreen = () => {
  const navigation = useNavigation<CartScreenNavigationProp>();
  const { refreshCartCount } = useBadge();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  // 加载购物车数据
  useEffect(() => {
    loadCartItems();
  }, []);

  const loadCartItems = async () => {
    try {
      setLoading(true);
      const items = await cartService.getCartItems();
      setCartItems(items);
    } catch (error) {
      console.error('加载购物车失败:', error);
      Alert.alert('错误', '加载购物车失败');
    } finally {
      setLoading(false);
    }
  };

  // 计算选中商品总价
  const calculateTotal = () => {
    return cartItems
      .filter(item => item.selected)
      .reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
  };

  // 计算选中商品数量
  const calculateSelectedCount = () => {
    return cartItems
      .filter(item => item.selected)
      .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  };

  // 全选/取消全选
  const toggleSelectAll = () => {
    const allSelected = cartItems.every(item => item.selected);
    setCartItems(cartItems.map(item => ({ ...item, selected: !allSelected })));
  };

  // 单项选择
  const toggleSelectItem = async (id: string) => {
    try {
      const updatedItems = cartItems.map(item =>
        item.id === id ? { ...item, selected: !item.selected } : item
      );
      setCartItems(updatedItems);

      // 更新服务器
      const item = updatedItems.find(item => item.id === id);
      if (item) {
        await cartService.updateCartItem({
          cartItemId: id,
          selected: item.selected,
        });
      }
    } catch (error) {
      console.error('更新选择状态失败:', error);
    }
  };

  // 修改商品数量
  const updateQuantity = async (id: string, delta: number) => {
    try {
      const updatedItems = cartItems.map(item => {
        if (item.id === id) {
          const newQuantity = Math.max(1, item.quantity + delta);
          return { ...item, quantity: newQuantity };
        }
        return item;
      });
      setCartItems(updatedItems);

      // 更新服务器
      const item = updatedItems.find(item => item.id === id);
      if (item) {
        await cartService.updateCartItem({
          cartItemId: id,
          quantity: item.quantity,
        });
      }

      // 刷新购物车角标
      refreshCartCount();
    } catch (error) {
      console.error('更新数量失败:', error);
    }
  };

  // 删除商品
  const removeItem = (id: string) => {
    Alert.alert(
      "删除商品",
      "确认将该商品从购物车中删除吗？",
      [
        {
          text: "取消",
          style: "cancel"
        },
        {
          text: "确认",
          onPress: async () => {
            try {
              await cartService.removeFromCart(id);
              setCartItems(cartItems.filter(item => item.id !== id));
              // 刷新购物车角标
              refreshCartCount();
            } catch (error) {
              console.error('删除商品失败:', error);
              Alert.alert('错误', '删除商品失败');
            }
          }
        }
      ]
    );
  };

  // 跳转到店铺详情页面
  const handleGoToShop = (shopInfo: any) => {
    console.log('点击店铺跳转，店铺信息:', shopInfo);

    let shopId: string | undefined;

    if (typeof shopInfo === 'string') {
      // 如果shopInfo是字符串，可能是店铺名称，暂时无法跳转
      console.log('店铺信息为字符串，无法获取店铺ID');
      Alert.alert('提示', '店铺信息不完整，无法跳转');
      return;
    } else if (typeof shopInfo === 'object' && shopInfo) {
      shopId = shopInfo._id || shopInfo.id;
    }

    if (shopId) {
      console.log('导航到店铺详情页面，shopId:', shopId);
      navigation.navigate('ShopDetail', { shopId });
    } else {
      console.log('店铺ID不存在');
      Alert.alert('提示', '店铺信息不可用');
    }
  };

  // 处理结算
  const handleCheckout = () => {
    const selectedItems = cartItems.filter(item => item.selected);

    if (selectedItems.length === 0) {
      Alert.alert('提示', '请选择要结算的商品');
      return;
    }

    console.log('跳转到结算页面，选中商品:', selectedItems);
    navigation.navigate('Checkout', { selectedItems });
  };

  // 渲染购物车商品
  const renderCartItem = (item: CartItem) => (
    <View key={item.id} style={styles.cartItem}>
      <TouchableOpacity
        style={styles.checkbox}
        onPress={() => toggleSelectItem(item.id)}
      >
        <Ionicons
          name={item.selected ? "checkmark-circle" : "ellipse-outline"}
          size={22}
          color={item.selected ? theme.primaryColor : theme.colors.gray4}
        />
      </TouchableOpacity>

      <View style={styles.productImageContainer}>
        <SmartImage
          source={item.product.mainImage || item.product.images?.[0] || ''}
          style={styles.productImage}
          containerStyle={styles.productImageContainer}
          enableLazyLoad={true}
          enableCache={true}
          fallbackText="商品"
          quality="medium"
          width={80}
          height={80}
          errorPlaceholder={<ImagePlaceholder height={80} width={80} color={theme.colors.gray3} />}
        />
        {item.price === 0 && (
          <View style={styles.giftTag}>
            <Text style={styles.giftTagText}>赠品</Text>
          </View>
        )}
      </View>

      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.product.name}
        </Text>

        {item.price > 0 && (
          <View style={styles.priceContainer}>
            <Text style={styles.priceSymbol}>¥</Text>
            <Text style={styles.priceText}>{item.price.toFixed(2)}</Text>
            {item.originalPrice > item.price && (
              <Text style={styles.originalPrice}>¥{item.originalPrice.toFixed(2)}</Text>
            )}
          </View>
        )}

        {item.price === 0 ? (
          <Text style={styles.giftText}>赠品</Text>
        ) : (
          <View style={styles.quantityControl}>
            <TouchableOpacity
              style={[
                styles.quantityButton,
                item.quantity <= 1 && styles.quantityButtonDisabled
              ]}
              onPress={() => updateQuantity(item.id, -1)}
              disabled={item.quantity <= 1}
            >
              <Ionicons
                name="remove"
                size={16}
                color={item.quantity <= 1 ? theme.colors.gray5 : theme.colors.gray7}
              />
            </TouchableOpacity>

            <Text style={styles.quantityText}>{item.quantity}</Text>

            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => updateQuantity(item.id, 1)}
            >
              <Ionicons name="add" size={16} color={theme.colors.gray7} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => removeItem(item.id)}
      >
        <Ionicons name="trash-outline" size={20} color={theme.colors.gray6} />
      </TouchableOpacity>
    </View>
  );

  // 渲染店铺分组
  const renderShopGroup = () => {
    // 按店铺分组，同时保存店铺信息
    const shopGroups: Record<string, { items: typeof cartItems; shopInfo: any }> = {};

    cartItems.forEach(item => {
      const shopInfo = typeof item.product.shop === 'object' && item.product.shop
        ? item.product.shop
        : null;
      const shopName = shopInfo ? shopInfo.name : '未知店铺';

      if (!shopGroups[shopName]) {
        shopGroups[shopName] = {
          items: [],
          shopInfo: shopInfo
        };
      }
      shopGroups[shopName].items.push(item);
    });

    return Object.entries(shopGroups).map(([shopName, groupData]) => (
      <View key={shopName} style={styles.shopGroup}>
        <View style={styles.shopHeader}>
          <TouchableOpacity
            style={styles.shopInfo}
            onPress={() => handleGoToShop(groupData.shopInfo)}
          >
            <Ionicons name="storefront" size={20} color={theme.colors.gray7} />
            <Text style={styles.shopName}>{shopName}</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.colors.gray5} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.couponButton}>
            <Text style={styles.couponText}>领券</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.colors.gray5} />
          </TouchableOpacity>
        </View>

        {groupData.items.map(renderCartItem)}
      </View>
    ));
  };

  return (
    <View style={styles.container}>
      {/* 页面访问跟踪 */}
      <PageViewTracker screenName="Cart" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>购物车</Text>
        <TouchableOpacity style={styles.editButton}>
          <Text style={styles.editText}>编辑</Text>
        </TouchableOpacity>
      </View>

      {cartItems && cartItems.length > 0 ? (
        <>
          <ScrollView style={styles.scrollView}>
            {renderShopGroup()}

            <View style={styles.recommendSection}>
              <Text style={styles.recommendTitle}>为您推荐</Text>
              <Text style={styles.recommendSubtitle}>更多商品等你发现</Text>
            </View>
          </ScrollView>

          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={styles.selectAllContainer}
              onPress={toggleSelectAll}
            >
              <Ionicons
                name={cartItems.every(item => item.selected) ? "checkmark-circle" : "ellipse-outline"}
                size={22}
                color={cartItems.every(item => item.selected) ? theme.primaryColor : theme.colors.gray4}
              />
              <Text style={styles.selectAllText}>全选</Text>
            </TouchableOpacity>

            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>合计:</Text>
              <View style={styles.totalPriceContainer}>
                <Text style={styles.totalPriceSymbol}>¥</Text>
                <Text style={styles.totalPrice}>{calculateTotal().toFixed(2)}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.checkoutButton,
                calculateSelectedCount() === 0 && styles.checkoutButtonDisabled
              ]}
              disabled={calculateSelectedCount() === 0}
              onPress={handleCheckout}
            >
              <Text style={styles.checkoutText}>
                结算({calculateSelectedCount()})
              </Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart" size={80} color={theme.colors.gray4} />
          <Text style={styles.emptyText}>购物车空空如也</Text>
          <TouchableOpacity style={styles.browseButton}>
            <Text style={styles.browseText}>去逛逛</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.gray1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.white,
  },
  headerTitle: {
    fontSize: theme.fontSizes.h3,
    fontWeight: theme.fontWeights.bold,
    color: theme.colors.gray8,
  },
  editButton: {
    padding: 8,
  },
  editText: {
    fontSize: theme.fontSizes.body,
    color: theme.colors.gray7,
  },
  scrollView: {
    flex: 1,
  },
  shopGroup: {
    marginTop: 10,
    backgroundColor: theme.colors.white,
  },
  shopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray2,
  },
  shopInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopName: {
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
    color: theme.colors.gray8,
    marginHorizontal: 8,
  },
  couponButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: theme.colors.gray4,
    borderRadius: 12,
  },
  couponText: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray7,
    marginRight: 2,
  },
  cartItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray2,
  },
  checkbox: {
    alignSelf: 'center',
    marginRight: 8,
  },
  productImageContainer: {
    position: 'relative',
    marginRight: 10,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 4,
  } as ImageStyle,
  giftTag: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: theme.primaryColor,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderTopLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  giftTagText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: theme.fontWeights.medium,
  },
  productInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: theme.fontSizes.body,
    color: theme.colors.gray8,
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceSymbol: {
    fontSize: theme.fontSizes.small,
    fontWeight: theme.fontWeights.medium,
    color: theme.primaryColor,
    marginRight: 1,
  },
  priceText: {
    fontSize: theme.fontSizes.h4,
    fontWeight: theme.fontWeights.bold,
    color: theme.primaryColor,
  },
  originalPrice: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray6,
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  giftText: {
    fontSize: theme.fontSizes.body,
    color: theme.primaryColor,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginRight: 16,
  },
  quantityButton: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderColor: theme.colors.gray4,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonDisabled: {
    borderColor: theme.colors.gray3,
  },
  quantityText: {
    minWidth: 30,
    textAlign: 'center',
    fontSize: theme.fontSizes.body,
  },
  deleteButton: {
    alignSelf: 'center',
    padding: 8,
  },
  recommendSection: {
    padding: 20,
    alignItems: 'center',
  },
  recommendTitle: {
    fontSize: theme.fontSizes.h4,
    fontWeight: theme.fontWeights.bold,
    color: theme.colors.gray8,
    marginBottom: 4,
  },
  recommendSubtitle: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray6,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: theme.colors.white,
    borderTopWidth: 1,
    borderTopColor: theme.colors.gray3,
  },
  selectAllContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  selectAllText: {
    fontSize: theme.fontSizes.body,
    color: theme.colors.gray8,
    marginLeft: 4,
  },
  totalContainer: {
    flex: 1,
  },
  totalLabel: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray7,
    marginBottom: 2,
  },
  totalPriceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  totalPriceSymbol: {
    fontSize: theme.fontSizes.small,
    fontWeight: theme.fontWeights.medium,
    color: theme.primaryColor,
    marginRight: 1,
  },
  totalPrice: {
    fontSize: theme.fontSizes.h3,
    fontWeight: theme.fontWeights.bold,
    color: theme.primaryColor,
  },
  checkoutButton: {
    backgroundColor: theme.primaryColor,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  checkoutButtonDisabled: {
    backgroundColor: theme.colors.gray5,
  },
  checkoutText: {
    color: theme.colors.white,
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: theme.fontSizes.h4,
    color: theme.colors.gray6,
    marginTop: 16,
    marginBottom: 20,
  },
  browseButton: {
    backgroundColor: theme.primaryColor,
    paddingHorizontal: 36,
    paddingVertical: 12,
    borderRadius: 24,
  },
  browseText: {
    color: theme.colors.white,
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
  },
}); 
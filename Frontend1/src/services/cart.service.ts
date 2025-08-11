import api from '../utils/api';
import storage from '../utils/storage';
import { Product } from '../types';

// 购物车商品接口
export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  selectedSpecs?: { [key: string]: string };
  price: number; // 当前价格（可能有优惠）
  originalPrice: number; // 原价
  selected: boolean; // 是否选中
  addedAt: string;
}

// 购物车统计信息
export interface CartSummary {
  totalItems: number;
  selectedItems: number;
  totalPrice: number;
  totalOriginalPrice: number;
  totalDiscount: number;
}

// 添加到购物车的参数
export interface AddToCartParams {
  productId: string;
  quantity: number;
  selectedSpecs?: { [key: string]: string };
  product?: Product; // 可选的产品信息，用于本地存储备用
}

// 更新购物车商品的参数
export interface UpdateCartItemParams {
  cartItemId: string;
  quantity?: number;
  selected?: boolean;
}

// 购物车服务
const cartService = {
  /**
   * 获取购物车列表
   */
  getCartItems: async (): Promise<CartItem[]> => {
    try {
      console.log('购物车服务：获取购物车商品');

      // 检查用户是否已登录
      const token = await storage.user.getToken();
      if (!token) {
        console.log('用户未登录，使用本地购物车');
        const localCart = await storage.cart.getCartItems();
        return localCart || [];
      }

      try {
        // 优先从服务器获取购物车数据
        console.log('从服务器获取购物车数据...');
        const response = await api.get('/cart');
        const serverCart = response.data;

        // 转换服务器数据格式为前端格式
        const cartItems: CartItem[] = serverCart.items?.map((item: any) => ({
          id: item._id,
          productId: item.product._id || item.product,
          product: item.product,
          quantity: item.quantity,
          selectedSpecs: item.selectedSpecs ? Object.fromEntries(item.selectedSpecs) : {},
          price: item.priceAtAdd || item.product?.price || 0,
          originalPrice: item.product?.originalPrice || item.product?.price || 0,
          selected: true,
          addedAt: item.addedAt || new Date().toISOString(),
        })) || [];

        console.log('服务器购物车数据:', cartItems);
        return cartItems;
      } catch (apiError) {
        if (__DEV__) {
          console.log('购物车服务：API失败，使用本地数据', {
            message: apiError.message || '未知错误'
          });
        }
        const localCart = await storage.cart.getCartItems();
        return localCart || [];
      }
    } catch (error) {
      console.error('购物车服务：获取购物车失败', error);
      return [];
    }
  },

  /**
   * 添加商品到购物车
   */
  addToCart: async (params: AddToCartParams): Promise<CartItem> => {
    console.log('购物车服务：开始添加商品', params);

    try {
      // 检查用户是否已登录
      const token = await storage.user.getToken();
      const user = await storage.user.getUserInfo();

      console.log('用户认证状态检查:', {
        hasToken: !!token,
        hasUser: !!user,
        tokenLength: token?.length || 0,
        userId: user?.id || user?._id
      });

      if (!token) {
        console.log('用户未登录，使用本地存储');
        return await cartService.addToCartLocal(params);
      }

      try {
        // 优先使用服务器API
        console.log('调用服务器API添加到购物车...');
        const response = await api.post('/cart', {
          productId: params.productId,
          quantity: params.quantity,
          selectedSpecs: params.selectedSpecs || {}
        });

        console.log('服务器添加成功:', response.data);

        // 从响应中获取添加的商品信息
        const cart = response.data.cart;
        const addedItem = cart.items?.find((item: any) =>
          item.product._id === params.productId || item.product === params.productId
        );

        if (addedItem) {
          const cartItem: CartItem = {
            id: addedItem._id,
            productId: addedItem.product._id || addedItem.product,
            product: addedItem.product,
            quantity: addedItem.quantity,
            selectedSpecs: addedItem.selectedSpecs ? Object.fromEntries(addedItem.selectedSpecs) : {},
            price: addedItem.priceAtAdd || addedItem.product?.price || 0,
            originalPrice: addedItem.product?.originalPrice || addedItem.product?.price || 0,
            selected: true,
            addedAt: addedItem.addedAt || new Date().toISOString(),
          };

          // 同步到本地存储作为备份
          await cartService.syncToLocal([cartItem]);
          return cartItem;
        }

        throw new Error('添加的商品信息不完整');
      } catch (apiError: any) {
        // 使用更友好的错误日志格式
        if (__DEV__) {
          console.log('购物车API调用失败，使用本地备份方案', {
            url: '/cart',
            message: apiError.message || '未知错误',
            status: apiError.status || (apiError.response?.status || '未知状态码')
          });
        }

        // 如果是认证错误，提示用户登录
        if (apiError.status === 401 || apiError.message?.includes('认证') || apiError.message?.includes('token')) {
          throw new Error('请先登录后再添加商品到购物车');
        }

        // 优化错误处理，避免过多的错误日志
        console.log('使用本地存储作为备用方案');
        return await cartService.addToCartLocal(params);
      }
    } catch (error) {
      console.error('购物车服务：添加失败', error);
      throw error;
    }
  },

  /**
   * 本地添加商品到购物车（备用方案）
   */
  addToCartLocal: async (params: AddToCartParams): Promise<CartItem> => {
    const currentCart = await storage.cart.getCartItems() || [];
    console.log('购物车服务：当前本地购物车', currentCart);

    const existingItemIndex = currentCart.findIndex(
      item => item.productId === params.productId &&
        JSON.stringify(item.selectedSpecs) === JSON.stringify(params.selectedSpecs)
    );

    let cartItem: CartItem;

    if (existingItemIndex >= 0) {
      // 如果商品已存在，更新数量
      console.log('购物车服务：商品已存在，更新数量');
      currentCart[existingItemIndex].quantity += params.quantity;
      cartItem = currentCart[existingItemIndex];
    } else {
      // 创建新的购物车项目
      console.log('购物车服务：创建新的购物车项目');
      const productInfo = params.product || {} as Product;
      cartItem = {
        id: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        productId: params.productId,
        product: productInfo,
        quantity: params.quantity,
        selectedSpecs: params.selectedSpecs,
        price: productInfo.price || 0,
        originalPrice: productInfo.originalPrice || productInfo.price || 0,
        selected: true,
        addedAt: new Date().toISOString(),
      };
      currentCart.push(cartItem);
    }

    console.log('购物车服务：保存到本地存储', cartItem);
    await storage.cart.setCartItems(currentCart);
    console.log('购物车服务：添加成功');
    return cartItem;
  },

  /**
   * 同步购物车数据到本地存储
   */
  syncToLocal: async (cartItems: CartItem[]): Promise<void> => {
    try {
      await storage.cart.setCartItems(cartItems);
      console.log('购物车数据已同步到本地');
    } catch (error) {
      console.error('同步购物车到本地失败:', error);
    }
  },

  /**
   * 更新购物车商品
   */
  updateCartItem: async (params: UpdateCartItemParams): Promise<CartItem> => {
    try {
      console.log('购物车服务：更新商品', params);

      // 检查用户是否已登录
      const token = await storage.user.getToken();
      if (!token) {
        console.log('用户未登录，使用本地存储');
        return await cartService.updateCartItemLocal(params);
      }

      try {
        // 优先使用服务器API
        if (params.quantity !== undefined) {
          console.log('调用服务器API更新商品数量...');
          const response = await api.put(`/cart/items/${params.cartItemId}`, {
            quantity: params.quantity
          });

          console.log('服务器更新成功:', response.data);

          // 重新获取购物车数据
          const cartItems = await cartService.getCartItems();
          const updatedItem = cartItems.find(item => item.id === params.cartItemId);

          if (updatedItem) {
            return updatedItem;
          }
        }

        // 如果只是更新选中状态，使用本地存储
        return await cartService.updateCartItemLocal(params);
      } catch (apiError) {
        if (__DEV__) {
          console.log('购物车服务：更新失败，使用本地存储', {
            message: apiError.message || '未知错误'
          });
        }
        return await cartService.updateCartItemLocal(params);
      }
    } catch (error) {
      console.error('购物车服务：更新失败', error);
      throw error;
    }
  },

  /**
   * 本地更新购物车商品（备用方案）
   */
  updateCartItemLocal: async (params: UpdateCartItemParams): Promise<CartItem> => {
    const currentCart = await storage.cart.getCartItems() || [];
    const itemIndex = currentCart.findIndex(item => item.id === params.cartItemId);

    if (itemIndex >= 0) {
      // 更新本地数据
      if (params.quantity !== undefined) {
        currentCart[itemIndex].quantity = params.quantity;
      }
      if (params.selected !== undefined) {
        currentCart[itemIndex].selected = params.selected;
      }

      await storage.cart.setCartItems(currentCart);
      console.log('购物车服务：本地更新成功', currentCart[itemIndex]);
      return currentCart[itemIndex];
    } else {
      throw new Error('购物车商品不存在');
    }
  },

  /**
   * 删除购物车商品
   */
  removeFromCart: async (cartItemId: string): Promise<void> => {
    try {
      console.log('购物车服务：删除商品', cartItemId);

      // 检查用户是否已登录
      const token = await storage.user.getToken();
      if (!token) {
        console.log('用户未登录，使用本地存储');
        await cartService.removeFromCartLocal(cartItemId);
        return;
      }

      try {
        // 优先使用服务器API
        console.log('调用服务器API删除商品...');
        await api.delete(`/cart/items/${cartItemId}`);
        console.log('服务器删除成功');

        // 同时删除本地存储
        await cartService.removeFromCartLocal(cartItemId);
      } catch (apiError) {
        if (__DEV__) {
          console.log('购物车服务：删除失败，使用本地删除', {
            message: apiError.message || '未知错误'
          });
        }
        await cartService.removeFromCartLocal(cartItemId);
      }
    } catch (error) {
      console.error('购物车服务：删除失败', error);
      throw error;
    }
  },

  /**
   * 本地删除购物车商品（备用方案）
   */
  removeFromCartLocal: async (cartItemId: string): Promise<void> => {
    const currentCart = await storage.cart.getCartItems() || [];
    const updatedCart = currentCart.filter(item => item.id !== cartItemId);
    await storage.cart.setCartItems(updatedCart);
    console.log('购物车服务：本地删除成功');
  },

  /**
   * 批量删除购物车商品
   */
  removeMultipleFromCart: async (cartItemIds: string[]): Promise<void> => {
    try {
      console.log('购物车服务：批量删除商品', cartItemIds);

      // 直接从本地存储删除，不调用服务器API
      const currentCart = await storage.cart.getCartItems() || [];
      const updatedCart = currentCart.filter(item => !cartItemIds.includes(item.id));
      await storage.cart.setCartItems(updatedCart);

      console.log('购物车服务：批量删除成功');
    } catch (error) {
      console.error('购物车服务：批量删除失败', error);
      throw error;
    }
  },

  /**
   * 清空购物车
   */
  clearCart: async (): Promise<void> => {
    try {
      console.log('购物车服务：清空购物车');

      // 检查用户认证状态
      const token = await storage.user.getToken();
      console.log('当前用户token:', token ? '存在' : '不存在');

      if (!token) {
        console.log('用户未登录，只清空本地购物车');
        await storage.cart.setCartItems([]);
        return;
      }

      try {
        // 调用后端API清空购物车
        console.log('调用服务器API清空购物车...');
        const response = await api.delete('/cart');
        console.log('服务器购物车清空成功:', response.data);
      } catch (apiError) {
        if (__DEV__) {
          console.log('购物车服务：清空API失败，但继续清空本地购物车', {
            message: apiError.message || '未知错误'
          });
        }
      }

      // 清空本地存储
      await storage.cart.setCartItems([]);
      console.log('本地购物车已清空');
    } catch (error) {
      console.error('清空购物车失败:', error);
      throw error;
    }
  },

  /**
   * 仅清空本地购物车（用于模拟支付）
   */
  clearCartLocal: async (): Promise<void> => {
    try {
      await storage.cart.setCartItems([]);
      console.log('本地购物车已清空');
    } catch (error) {
      console.error('清空本地购物车失败:', error);
      throw error;
    }
  },

  /**
   * 全选/取消全选
   */
  selectAll: async (selected: boolean): Promise<CartItem[]> => {
    try {
      const response = await api.put<CartItem[]>('/cart/select-all', { selected });

      // 更新本地存储
      await storage.cart.setCartItems(response);
      return response;
    } catch (error) {
      console.error('全选操作失败:', error);
      throw error;
    }
  },

  /**
   * 计算购物车统计信息
   */
  getCartSummary: async (): Promise<CartSummary> => {
    try {
      const cartItems = await cartService.getCartItems();
      const selectedItems = cartItems.filter(item => item.selected);

      const summary: CartSummary = {
        totalItems: cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
        selectedItems: selectedItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
        totalPrice: selectedItems.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 0)), 0),
        totalOriginalPrice: selectedItems.reduce((sum, item) => sum + ((Number(item.originalPrice) || 0) * (Number(item.quantity) || 0)), 0),
        totalDiscount: 0,
      };

      summary.totalDiscount = summary.totalOriginalPrice - summary.totalPrice;

      return summary;
    } catch (error) {
      console.error('计算购物车统计失败:', error);
      throw error;
    }
  },

  /**
   * 获取购物车商品数量（用于显示角标）
   */
  getCartItemCount: async (): Promise<number> => {
    try {
      // 检查用户是否已登录
      const token = await storage.user.getToken();
      if (!token) {
        console.log('用户未登录，使用本地购物车数量');
        const localCart = await storage.cart.getCartItems();
        return localCart?.reduce((total, item) => total + (Number(item.quantity) || 0), 0) || 0;
      }

      try {
        // 优先从服务器获取
        console.log('从服务器获取购物车数量...');
        const response = await api.get('/cart/count');
        const count = response.data.count || 0;
        console.log('服务器购物车数量:', count);
        return count;
      } catch (apiError) {
        console.log('服务器API失败，使用本地购物车数量:', apiError);
        const localCart = await storage.cart.getCartItems();
        return localCart?.reduce((total, item) => total + (Number(item.quantity) || 0), 0) || 0;
      }
    } catch (error) {
      console.error('获取购物车数量失败:', error);
      return 0;
    }
  },

  /**
   * 检查商品是否在购物车中
   */
  isInCart: async (productId: string, selectedSpecs?: { [key: string]: string }): Promise<boolean> => {
    try {
      const cartItems = await cartService.getCartItems();
      return cartItems.some(
        item => item.productId === productId &&
          JSON.stringify(item.selectedSpecs) === JSON.stringify(selectedSpecs)
      );
    } catch (error) {
      console.error('检查购物车状态失败:', error);
      return false;
    }
  },
};

export default cartService;

/**
 * 收藏页面
 * 显示用户收藏的商品和店铺
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDHeader,
  JDLoading,
  JDEmpty,
  ProductCard,
} from '../../components';
import favoriteService from '../../services/favorite.service';
import { FavoriteItem } from '../../types';
import { theme } from '../../theme';

type RootStackParamList = {
  ProductDetail: { id: string };
  ShopDetail: { shopId: string };
};

type FavoriteScreenNavigationProp = StackNavigationProp<RootStackParamList>;

export const FavoriteScreen = () => {
  const navigation = useNavigation<FavoriteScreenNavigationProp>();
  const [activeTab, setActiveTab] = useState<'product' | 'shop'>('product');
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadFavorites();
  }, [activeTab]);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const response = await favoriteService.getFavoriteList(activeTab, 1, 50);
      console.log('收藏列表数据:', response.favorites);
      // 调试：打印每个收藏项的详细信息
      response.favorites.forEach((item, index) => {
        console.log(`收藏项 ${index}:`, {
          id: item.id,
          type: item.type,
          targetId: item.targetId,
          target: item.target
        });
      });
      setFavorites(response.favorites);
    } catch (error) {
      console.error('加载收藏列表失败:', error);
      Alert.alert('加载失败', '无法加载收藏列表，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFavorites();
    setRefreshing(false);
  };

  const handleRemoveFavorite = async (item: FavoriteItem) => {
    Alert.alert(
      '确认删除',
      `确定要删除这个${activeTab === 'product' ? '商品' : '店铺'}收藏吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await favoriteService.removeFavorite({
                type: item.type,
                targetId: item.targetId
              });
              setFavorites(favorites.filter(fav => fav.id !== item.id));
            } catch (error) {
              console.error('删除收藏失败:', error);
              Alert.alert('删除失败', '请稍后重试');
            }
          }
        }
      ]
    );
  };

  const handleItemPress = (item: FavoriteItem) => {
    if (item.type === 'product') {
      navigation.navigate('ProductDetail', { id: item.targetId });
    } else if (item.type === 'shop') {
      navigation.navigate('ShopDetail', { shopId: item.targetId });
    }
  };

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      <TouchableOpacity
        style={[styles.tabItem, activeTab === 'product' && styles.activeTab]}
        onPress={() => setActiveTab('product')}
      >
        <Icon
          name="heart"
          size={20}
          color={activeTab === 'product' ? theme.primaryColor : theme.colors.gray6}
        />
        <Text style={[
          styles.tabText,
          activeTab === 'product' && styles.activeTabText
        ]}>
          商品收藏
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.tabItem, activeTab === 'shop' && styles.activeTab]}
        onPress={() => setActiveTab('shop')}
      >
        <Icon
          name="star"
          size={20}
          color={activeTab === 'shop' ? theme.primaryColor : theme.colors.gray6}
        />
        <Text style={[
          styles.tabText,
          activeTab === 'shop' && styles.activeTabText
        ]}>
          店铺关注
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderProductItem = (item: FavoriteItem) => (
    <View key={item.id} style={styles.productItem}>
      <TouchableOpacity
        style={styles.productContent}
        onPress={() => handleItemPress(item)}
      >
        {item.target && (
          <ProductCard
            product={item.target as any}
            onPress={() => handleItemPress(item)}
            style={styles.productCard}
          />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => handleRemoveFavorite(item)}
      >
        <Icon name="trash-outline" size={20} color={theme.colors.gray6} />
      </TouchableOpacity>
    </View>
  );

  const renderShopItem = (item: FavoriteItem) => (
    <TouchableOpacity
      key={item.id}
      style={styles.shopItem}
      onPress={() => handleItemPress(item)}
    >
      <View style={styles.shopInfo}>
        <Icon name="storefront" size={24} color={theme.colors.gray7} />
        <View style={styles.shopDetails}>
          <Text style={styles.shopName}>
            {item.target?.name || '未知店铺'}
          </Text>
          <Text style={styles.shopDesc}>
            {item.target?.description || '暂无描述'}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => handleRemoveFavorite(item)}
      >
        <Icon name="trash-outline" size={20} color={theme.colors.gray6} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderContent = () => {
    if (loading) {
      return <JDLoading />;
    }

    if (favorites.length === 0) {
      return (
        <JDEmpty
          icon={activeTab === 'product' ? 'heart-outline' : 'star-outline'}
          title={`暂无${activeTab === 'product' ? '商品' : '店铺'}收藏`}
          description={`快去${activeTab === 'product' ? '收藏喜欢的商品' : '关注感兴趣的店铺'}吧`}
        />
      );
    }

    return (
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {activeTab === 'product'
          ? favorites.map(renderProductItem)
          : favorites.map(renderShopItem)
        }
      </ScrollView>
    );
  };

  return (
    <SafeContainer>
      <JDHeader title="我的收藏" showBack />
      {renderTabBar()}
      {renderContent()}
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: theme.primaryColor,
  },
  tabText: {
    fontSize: 14,
    color: theme.colors.gray6,
    marginLeft: 6,
  },
  activeTabText: {
    color: theme.primaryColor,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  productItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginVertical: 6,
    borderRadius: 8,
    overflow: 'hidden',
  },
  productContent: {
    flex: 1,
  },
  productCard: {
    margin: 0,
    borderRadius: 0,
  },
  removeButton: {
    width: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
  },
  shopItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginVertical: 6,
    padding: 16,
    borderRadius: 8,
  },
  shopInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopDetails: {
    flex: 1,
    marginLeft: 12,
  },
  shopName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.gray8,
    marginBottom: 4,
  },
  shopDesc: {
    fontSize: 12,
    color: theme.colors.gray6,
  },
});

export default FavoriteScreen;

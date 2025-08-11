/**
 * 产品卡片组件
 * 用于显示产品信息的可复用组件
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Product } from '../../types';
import JDCard from './JDCard';
import JDBadge from './JDBadge';
import { FavoriteButton } from '../FavoriteButton';
import SmartImage from './SmartImage';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  customStyle?: ViewStyle;
  showFavorite?: boolean;
  style?: ViewStyle; // 添加style属性支持
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onPress,
  customStyle,
  showFavorite = true,
  style,
}) => {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.container, customStyle, style]}>
      <JDCard customStyle={styles.cardInner}>
        {/* 产品徽章 */}
        {product.isFeatured && (
          <View style={styles.badgeContainer}>
            <JDBadge
              value="自营"
              variant="primary"
              size="small"
              customBadgeStyle={styles.featuredBadge}
            />
          </View>
        )}

        {/* 产品图片 */}
        <View style={styles.imageContainer}>
          <SmartImage
            source={product.mainImage || product.images?.[0] || ''}
            style={styles.productImage}
            containerStyle={styles.imageContainer}
            resizeMode="cover"
            enableLazyLoad={true}
            enableCache={true}
            fallbackText="商品图片"
            quality="medium"
            width={undefined}
            height={120}
          />

          {/* 收藏按钮 */}
          {showFavorite && (
            <View style={styles.favoriteContainer}>
              <FavoriteButton
                type="product"
                targetId={product.id || product._id || ''}
                target={product}
                size={20}
                style={styles.favoriteButton}
              />
            </View>
          )}
        </View>

        {/* 产品信息 */}
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>

          {/* 价格区域 */}
          <View style={styles.priceContainer}>
            <Text style={styles.priceSymbol}>¥</Text>
            <Text style={styles.currentPrice}>
              {product.price ? product.price.toFixed(2) : '0.00'}
            </Text>
            {product.originalPrice && (
              <Text style={styles.originalPrice}>
                ¥{typeof product.originalPrice === 'number' ? product.originalPrice.toFixed(2) : '0.00'}
              </Text>
            )}
          </View>

          {/* 销量 */}
          <Text style={styles.salesCount}>
            已售{product.salesCount || 0}+
          </Text>

          {/* 产品标签 */}
          {product.tags && product.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {product.tags.slice(0, 1).map((tag, index) => (
                <JDBadge
                  key={index}
                  value={tag}
                  variant="warning"
                  size="small"
                  customBadgeStyle={styles.productTag}
                />
              ))}
            </View>
          )}
        </View>
      </JDCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  cardInner: {
    margin: 4,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  badgeContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 1,
  },
  featuredBadge: {
    backgroundColor: '#ff4d4f',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  imageContainer: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 8,
    lineHeight: 20,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  priceSymbol: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ff4d4f',
  },
  currentPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ff4d4f',
    marginLeft: 2,
  },
  originalPrice: {
    fontSize: 12,
    color: '#999999',
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  salesCount: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 8,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  productTag: {
    backgroundColor: '#fff7e6',
    borderColor: '#ffd666',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  favoriteContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 2,
  },
  favoriteButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 4,
  },
});

export default ProductCard;

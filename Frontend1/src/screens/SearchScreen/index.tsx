/**
 * 搜索页面 - 京东风格
 * 完全按照提供的UI图片设计
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
  TextInput,
  StatusBar,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import productService from '../../services/product.service';
import { Product } from '../../types';
import {
  SafeContainer,
  JDHeader,
  JDSearchBar,
  JDCard,
  JDBadge,
  JDSkeleton,
  JDEmpty,
  JDEmptySearch,
  ProductCard,
} from '../../components';
import EmptyState from '../../components/common/EmptyState';
import { usePageTracking } from '../../hooks/usePageTracking';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_WIDTH = (SCREEN_WIDTH - 45) / 2;

type SearchStackParamList = {
  Search: { query?: string };
  SearchResults: { query: string };
  ProductDetail: { id: string };
};

interface RouteParams {
  query?: string;
}



export const SearchScreen = () => {
  // 页面访问跟踪
  usePageTracking({
    pageName: 'SearchScreen',
    properties: {
      source: 'direct_navigation'
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>([
    '鲜花',
    '电脑包',
    '稿纸',
    '酸辣粉',
    '披萨',
    '书包',
    '京东便利店',
    '小米手环9',
  ]);
  const [hotSearches] = useState<string[]>([
    'iPhone 15',
    '华为手机',
    '小米电视',
    '戴森吸尘器',
    '苹果手表',
    '机械键盘',
    '游戏鼠标',
    '无线充电器',
  ]);
  const [searchSuggestions] = useState<string[]>([
    '蜜雪冰城',
    '电脑包双肩包',
    '新疆炒米粉',
    '瑞幸咖啡',
  ]);
  const [hotRankings] = useState([
    { rank: 1, title: '至高补20%国家政策...', tag: '国补惠民', heat: '690.6万' },
    { rank: 2, title: '招摇撞骗，轻松出街', heat: '619.7万' },
    { rank: 3, title: '三体养生黄金三十天', heat: '586.3万' },
    { rank: 4, title: '告别"抱冬温"降暑必备', tag: '高温预警', heat: '清凉一夏' },
    { rank: 5, title: '变频空调 畅享恒温舒适', heat: '578.5万' },
    { rank: 6, title: '论置天使我还得等这款女包', heat: '576.5万' },
    { rank: 7, title: '晴雨双盾 一伞搞定', heat: '563.3万' },
    { rank: 8, title: '型男防晒，夏日帽王', heat: '550.1万' },
    { rank: 9, title: '"看"苏超"，竞猜赢大奖！', heat: '540.5万' },
  ]);


  const navigation = useNavigation<StackNavigationProp<SearchStackParamList>>();
  const route = useRoute();
  const { query } = (route.params as RouteParams) || {};

  useEffect(() => {
    if (query) {
      setSearchQuery(query);
      handleSearch(query);
    }
  }, [query]);

  const handleSearch = (query: string = searchQuery) => {
    console.log('🔍 handleSearch 被调用，查询词:', query);

    if (!query.trim()) {
      console.log('❌ 搜索词为空');
      Alert.alert('提示', '请输入搜索关键词');
      return;
    }

    // 添加到搜索历史
    if (!searchHistory.includes(query)) {
      setSearchHistory(prev => [query, ...prev.slice(0, 4)]);
    }

    // 跳转到搜索结果页面
    console.log('🚀 跳转到搜索结果页面，查询词:', query);
    navigation.navigate('SearchResults', { query });
  };

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
    handleSearch(query);
  };



  const clearSearchHistory = () => {
    setSearchHistory([]);
    Alert.alert('提示', '搜索历史已清空');
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* 顶部搜索栏 - 固定为搜索结果页面样式 */}
      <View style={styles.searchContainer} pointerEvents="box-none">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="chevron-back" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.searchInputContainer}>
          <Icon
            name="search"
            size={20}
            color="#999"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="搜索"
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => handleSearch()}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity
          onPress={() => {
            console.log('🔘 搜索按钮被点击');
            console.log('🔘 当前搜索词:', searchQuery);
            handleSearch();
          }}
          style={[styles.searchButtonResult, { zIndex: 999 }]}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.searchButtonResultText}>搜索</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 搜索历史 */}
        {searchHistory.length > 0 && (
          <View style={styles.historyCard}>
            <View style={styles.historyHeader}>
              <Text style={styles.sectionTitle}>搜索历史</Text>
              <TouchableOpacity onPress={clearSearchHistory}>
                <Icon name="trash-outline" size={18} color="#999999" />
              </TouchableOpacity>
            </View>
            <View style={styles.compactTagsContainer}>
              {searchHistory.slice(0, 5).map((item, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleQuickSearch(item)}
                  style={styles.compactHistoryTag}
                >
                  <Text style={styles.compactHistoryTagText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* 搜索发现 */}
        <View style={styles.discoveryCard}>
          <View style={styles.discoveryHeader}>
            <Text style={styles.sectionTitle}>搜索发现</Text>
            <Icon name="eye-outline" size={18} color="#999999" />
          </View>
          <View style={styles.discoveryGrid}>
            {searchSuggestions.map((item, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => handleQuickSearch(item)}
                style={styles.discoveryItem}
              >
                <Text style={styles.discoveryItemText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 今日热搜 */}
        <View style={styles.hotRankingCard}>
          <View style={styles.hotRankingHeader}>
            <View style={styles.hotRankingTabs}>
              <Text style={[styles.hotRankingTab, styles.hotRankingTabActive]}>今日热搜</Text>
              <Text style={styles.hotRankingTab}>时事穿搭</Text>
              <Text style={styles.hotRankingTab}>清凉一夏</Text>
              <Text style={styles.hotRankingTab}>毕业季</Text>
              <Text style={styles.hotRankingTab}>图</Text>
            </View>
          </View>

          <View style={styles.hotRankingList}>
            {hotRankings.map((item, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => handleQuickSearch(item.title)}
                style={styles.hotRankingItem}
              >
                <View style={[
                  styles.rankNumber,
                  index < 3 ? styles.rankNumberTop : styles.rankNumberNormal
                ]}>
                  <Text style={[
                    styles.rankNumberText,
                    index < 3 ? styles.rankNumberTextTop : styles.rankNumberTextNormal
                  ]}>
                    {item.rank}
                  </Text>
                </View>

                <View style={styles.hotRankingContent}>
                  <Text style={styles.hotRankingTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.tag && (
                    <View style={[
                      styles.hotRankingTag,
                      item.tag === '国补惠民' ? styles.hotRankingTagGreen : styles.hotRankingTagOrange
                    ]}>
                      <Text style={[
                        styles.hotRankingTagText,
                        item.tag === '国补惠民' ? styles.hotRankingTagTextGreen : styles.hotRankingTagTextOrange
                      ]}>
                        {item.tag}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.hotRankingHeat}>{item.heat}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>


      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  // 搜索栏样式
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 44, // 状态栏高度
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    marginRight: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  searchButtonResult: {
    backgroundColor: '#E02020',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
    marginLeft: 12,
  },
  searchButtonResultText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  // 卡片样式
  historyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
  },
  discoveryCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
  },
  hotRankingCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  compactTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  compactHistoryTag: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 6,
  },
  compactHistoryTagText: {
    fontSize: 13,
    color: '#666666',
  },

  // 搜索发现样式
  discoveryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  discoveryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  discoveryItem: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 8,
  },
  discoveryItemText: {
    fontSize: 14,
    color: '#666666',
  },
  // 热搜榜单样式
  hotRankingHeader: {
    marginBottom: 16,
  },
  hotRankingTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  hotRankingTab: {
    fontSize: 14,
    color: '#999999',
    paddingVertical: 4,
  },
  hotRankingTabActive: {
    color: '#E02020',
    fontWeight: 'bold',
    borderBottomWidth: 2,
    borderBottomColor: '#E02020',
  },
  hotRankingList: {
    gap: 12,
  },
  hotRankingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rankNumber: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankNumberTop: {
    backgroundColor: '#FF4444',
  },
  rankNumberNormal: {
    backgroundColor: '#F5F5F5',
  },
  rankNumberText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  rankNumberTextTop: {
    color: '#FFFFFF',
  },
  rankNumberTextNormal: {
    color: '#999999',
  },
  hotRankingContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hotRankingTitle: {
    fontSize: 14,
    color: '#333333',
    flex: 1,
  },
  hotRankingTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  hotRankingTagGreen: {
    backgroundColor: '#E8F5E8',
  },
  hotRankingTagOrange: {
    backgroundColor: '#FFF2E8',
  },
  hotRankingTagText: {
    fontSize: 10,
    fontWeight: '500',
  },
  hotRankingTagTextGreen: {
    color: '#52C41A',
  },
  hotRankingTagTextOrange: {
    color: '#FF6900',
  },
  hotRankingHeat: {
    fontSize: 12,
    color: '#999999',
    marginLeft: 8,
  },

});

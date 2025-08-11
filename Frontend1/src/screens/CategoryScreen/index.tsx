import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Dimensions,
  StatusBar,
  Platform,
  FlatList
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';
import Ionicons from 'react-native-vector-icons/Ionicons';
import PageViewTracker from '../../components/common/PageViewTracker';
import { theme } from '../../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

export const CategoryScreen = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const [activeTab, setActiveTab] = useState('排行榜');
  const [activeCategory, setActiveCategory] = useState('排行榜');

  // 创建引用以便控制滚动
  const rightScrollViewRef = useRef<FlatList>(null);
  const leftScrollViewRef = useRef<ScrollView>(null);

  // 左侧分类数据 - 将排行榜和其他分类合并为一个数组
  const allCategories = [
    '排行榜', '箱包', '文具', '二手', '内衣配饰', '个护清洁', '京造', '男装', '电脑办公',
    '汽摩生活', '生鲜', '图书文娱', '保险', '拍卖'
  ];

  // 顶部标签数据
  const tabs = ['排行榜', '精选榜单', '3C数码榜', '家电家居榜'];

  // 当切换分类时，滚动左侧菜单到相应位置
  useEffect(() => {
    // 找到当前分类在数组中的索引
    const index = allCategories.findIndex(item => item === activeCategory);
    if (index > 0) {
      // 计算需要滚动的位置
      leftScrollViewRef.current?.scrollTo({
        y: index * 45, // 每个项的高度
        animated: true
      });
    }
  }, [activeCategory]);

  // 处理分类变化
  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    // 找到对应的索引
    const index = allCategories.findIndex(item => item === category);
    if (index >= 0) {
      // 滚动到对应的右侧内容
      rightScrollViewRef.current?.scrollToIndex({
        index,
        animated: true
      });
    }
  };

  // 处理右侧滑动结束事件，添加类型声明
  const handleViewableItemsChanged = ({ viewableItems }: { viewableItems: Array<{ item: string; isViewable: boolean; key: string; index: number }> }) => {
    if (viewableItems.length > 0) {
      const viewableItem = viewableItems[0];
      if (viewableItem.item !== activeCategory) {
        setActiveCategory(viewableItem.item);
      }
    }
  };

  // 每个分类对应的渲染内容
  const renderCategoryContent = ({ item }: { item: string }) => {
    const category = item;

    if (category === '排行榜') {
      return (
        <View style={styles.rightContentContainer}>
          <View style={styles.rightHeader}>
            <Text style={styles.sectionTitle}>排行榜</Text>
          </View>

          <View style={styles.contentBlock}>
            <Text style={styles.blockTitle}>箱包</Text>
          </View>

          <View style={styles.section}>
            <View style={styles.gridRow}>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#f0f8ff' }]}>
                <Text style={styles.gridText}>电脑办公</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#f0f0ff' }]}>
                <Text style={styles.gridText}>数码</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#fff0f8' }]}>
                <Text style={styles.gridText}>手机</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.gridRow}>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#f0fff0', flex: 1 }]}>
                <Text style={styles.gridText}>图书</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#f0ffff', flex: 1 }]}>
                <Text style={styles.gridText}>文具</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>家电家居榜</Text>
            <View style={styles.gridRow}>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#fff0f0', flex: 1 }]}>
                <Text style={styles.gridText}>家电</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#fff8f0', flex: 1 }]}>
                <Text style={styles.gridText}>家居家装</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>超市榜</Text>
            <View style={styles.gridRow}>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#fffff0', flex: 1 }]}>
                <Text style={styles.gridText}>食品饮料</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.gridItem, { backgroundColor: '#f0fff0', flex: 1 }]}>
                <Text style={styles.gridText}>个护家清</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.extraSpace} />
        </View>
      );
    } else if (category === '箱包') {
      return (
        <View style={styles.rightContentContainer}>
          <Text style={styles.categoryTitle}>箱包分类</Text>
          <View style={styles.categoryGrid}>
            {['双肩包', '旅行箱', '手提包', '钱包', '胸包', '腰包', '单肩包', '公文包'].map((item) => (
              <TouchableOpacity key={item} style={styles.categoryGridItem}>
                <View style={styles.categoryIcon} />
                <Text style={styles.categoryLabel}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.extraSpace} />
        </View>
      );
    } else {
      // 其他分类的默认显示
      return (
        <View style={styles.rightContentContainer}>
          <Text style={styles.categoryTitle}>{category}分类</Text>
          <View style={styles.categoryGrid}>
            {['分类1', '分类2', '分类3', '分类4', '分类5', '分类6'].map((item) => (
              <TouchableOpacity key={item} style={styles.categoryGridItem}>
                <View style={styles.categoryIcon} />
                <Text style={styles.categoryLabel}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.extraSpace} />
        </View>
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 页面访问跟踪 */}
      <PageViewTracker screenName="Category" />

      <StatusBar backgroundColor="white" barStyle="dark-content" />

      {/* 头部导航 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>分类</Text>
        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* 顶部标签栏 */}
      <View style={styles.tabBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
              onPress={() => {
                setActiveTab(tab);
                if (tab === '排行榜') {
                  handleCategoryChange('排行榜');
                }
              }}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.tab}>
            <Ionicons name="chevron-down" size={16} color="#666" />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* 主内容区 */}
      <View style={styles.content}>
        {/* 左侧分类菜单 */}
        <View style={styles.leftColumn}>
          <ScrollView
            ref={leftScrollViewRef}
            showsVerticalScrollIndicator={false}
          >
            {allCategories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryItem,
                  activeCategory === category && styles.activeCategoryItem
                ]}
                onPress={() => handleCategoryChange(category)}
              >
                <Text style={[
                  styles.categoryText,
                  activeCategory === category && styles.activeText,
                  category === '排行榜' && activeCategory === '排行榜' && styles.redText
                ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 右侧内容区 */}
        <View style={styles.rightColumn}>
          <FlatList
            ref={rightScrollViewRef}
            data={allCategories}
            renderItem={renderCategoryContent}
            keyExtractor={(item) => item}
            showsVerticalScrollIndicator={false}
            pagingEnabled
            snapToAlignment="start"
            snapToInterval={SCREEN_HEIGHT - 150} // 近似屏幕高度，减去头部和底部区域
            decelerationRate="fast"
            onViewableItemsChanged={handleViewableItemsChanged}
            viewabilityConfig={{
              itemVisiblePercentThreshold: 50
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    height: 48,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '500',
  },
  searchButton: {
    padding: 5,
  },
  tabBar: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#e0e0e0',
  },
  tabsContainer: {
    paddingHorizontal: 10,
    height: 44,
    alignItems: 'center',
  },
  tab: {
    paddingHorizontal: 12,
    height: 44,
    justifyContent: 'center',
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
    fontWeight: '500',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
  leftColumn: {
    width: '30%',
    backgroundColor: '#f5f5f5',
  },
  rightColumn: {
    width: '70%',
    backgroundColor: '#fff',
  },
  categoryItem: {
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  activeCategoryItem: {
    backgroundColor: '#fff',
    borderLeftWidth: 3,
    borderLeftColor: theme.primaryColor,
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  activeText: {
    color: '#333',
    fontWeight: '500',
  },
  redText: {
    fontSize: 14,
    color: theme.primaryColor,
    fontWeight: '500',
  },
  rightHeader: {
    padding: 15,
    paddingBottom: 10,
  },
  contentBlock: {
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    marginHorizontal: 15,
    marginBottom: 15,
    borderRadius: 8,
  },
  blockTitle: {
    fontSize: 16,
    color: '#333',
  },
  section: {
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  gridItem: {
    height: 80,
    flex: 1,
    marginHorizontal: 5,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridText: {
    fontSize: 14,
    color: '#333',
  },
  rightScrollContent: {
    flexGrow: 1,
    paddingBottom: 50,
  },
  rightContentContainer: {
    padding: 15,
    minHeight: Dimensions.get('window').height - 150, // 近似一屏高度
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
  },
  categoryDesc: {
    fontSize: 14,
    color: '#666',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
  },
  categoryGridItem: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 20,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    marginBottom: 8,
  },
  categoryLabel: {
    fontSize: 14,
    color: '#333',
  },
  extraSpace: {
    height: 20,
  },
  demoItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
  },
  demoItem: {
    width: '45%',
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  demoItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    marginBottom: 8,
  },
  demoItemText: {
    fontSize: 14,
    color: '#333',
  },
});


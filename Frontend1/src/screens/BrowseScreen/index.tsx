import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList
} from 'react-native';
import { theme } from '../../theme';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ImagePlaceholder } from '../../utils/placeholders';

export const BrowseScreen = () => {
  // 模拟数据
  const categories = [
    { id: 1, title: '推荐', active: true },
    { id: 2, title: '直播', active: false },
    { id: 3, title: '附近', active: false },
    { id: 4, title: '女装', active: false },
    { id: 5, title: '美食', active: false },
    { id: 6, title: '手机', active: false },
    { id: 7, title: '男装', active: false },
    { id: 8, title: '美妆', active: false },
  ];

  const posts = [
    {
      id: 1,
      title: '这款笔记本电脑太好用了，轻薄续航还不错',
      image: null,
      likes: 458,
      user: '科技达人',
      tags: ['电脑', '好物推荐']
    },
    {
      id: 2,
      title: '入秋穿搭指南，这几款卫衣超级百搭',
      image: null,
      likes: 1243,
      user: '时尚博主',
      tags: ['穿搭', '卫衣']
    },
    {
      id: 3,
      title: '这家日料性价比超高，人均只要98',
      image: null,
      likes: 785,
      user: '美食探店',
      tags: ['美食', '日料']
    },
    {
      id: 4,
      title: '百元内化妆品推荐，学生党必备',
      image: null,
      likes: 2134,
      user: '美妆达人',
      tags: ['化妆品', '平价好物']
    },
  ];

  const renderCategory = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[
        styles.categoryItem,
        item.active && styles.activeCategoryItem
      ]}
    >
      <Text
        style={[
          styles.categoryText,
          item.active && styles.activeCategoryText
        ]}
      >
        {item.title}
      </Text>
    </TouchableOpacity>
  );

  const renderPostItem = ({ item }: { item: any }) => (
    <View style={styles.postItem}>
      <ImagePlaceholder
        height={180}
        width="100%"
        color={theme.primaryColor}
      />
      <View style={styles.postContent}>
        <Text style={styles.postTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.postMeta}>
          <Text style={styles.postUser}>{item.user}</Text>
          <View style={styles.likesContainer}>
            <Ionicons name="heart-outline" size={14} color={theme.colors.gray6} />
            <Text style={styles.likesText}>{item.likes}</Text>
          </View>
        </View>
        <View style={styles.tagsContainer}>
          {item.tags.map((tag: string, index: number) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>发现好物</Text>
        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search" size={20} color={theme.colors.gray7} />
        </TouchableOpacity>
      </View>

      <View style={styles.categories}>
        <FlatList
          data={categories}
          renderItem={renderCategory}
          keyExtractor={item => item.id.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
        />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.postsContainer}>
          {posts.map(post => (
            <View key={post.id} style={styles.postWrapper}>
              {renderPostItem({ item: post })}
            </View>
          ))}
        </View>
      </ScrollView>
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
  searchButton: {
    padding: 8,
  },
  categories: {
    backgroundColor: theme.colors.white,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray3,
  },
  categoryItem: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginHorizontal: 4,
    borderRadius: 16,
    backgroundColor: theme.colors.gray2,
  },
  activeCategoryItem: {
    backgroundColor: theme.primaryColor + '20', // 20% opacity
  },
  categoryText: {
    fontSize: theme.fontSizes.body,
    color: theme.colors.gray7,
  },
  activeCategoryText: {
    color: theme.primaryColor,
    fontWeight: theme.fontWeights.medium,
  },
  content: {
    flex: 1,
  },
  postsContainer: {
    padding: 12,
  },
  postWrapper: {
    marginBottom: 12,
  },
  postItem: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    ...theme.shadow.small,
  },
  postContent: {
    padding: 12,
  },
  postTitle: {
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
    color: theme.colors.gray8,
    marginBottom: 8,
  },
  postMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  postUser: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray7,
  },
  likesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likesText: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray6,
    marginLeft: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: theme.colors.gray2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 4,
  },
  tagText: {
    fontSize: theme.fontSizes.xs,
    color: theme.colors.gray7,
  },
}); 
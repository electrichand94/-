import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ImageStyle
} from 'react-native';
import { theme } from '../../theme';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ImagePlaceholder } from '../../utils/placeholders';

export const MessageScreen = () => {
  // 模拟数据
  const messages = [
    {
      id: 1,
      sender: '京东客服',
      avatar: null,
      lastMessage: '您好，有什么可以帮助您的吗？',
      time: '10:30',
      unread: 2,
      isOfficial: true
    },
    {
      id: 2,
      sender: '物流通知',
      avatar: null,
      lastMessage: '您的订单已发货，预计明天送达',
      time: '昨天',
      unread: 0,
      isOfficial: true
    },
    {
      id: 3,
      sender: '促销活动',
      avatar: null,
      lastMessage: '618大促即将开始，提前购买享优惠！',
      time: '06-10',
      unread: 1,
      isOfficial: true
    },
    {
      id: 4,
      sender: '手机数码专营店',
      avatar: null,
      lastMessage: '亲，收到货了吗？满意的话请给个五星好评哦~',
      time: '06-08',
      unread: 0,
      isOfficial: false
    },
    {
      id: 5,
      sender: '评价有礼',
      avatar: null,
      lastMessage: '您有3个订单待评价，评价即可获得京豆奖励',
      time: '06-05',
      unread: 0,
      isOfficial: true
    },
  ];

  const renderMessageItem = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.messageItem}>
      <View style={styles.avatarContainer}>
        {item.avatar ? (
          <Image source={{ uri: item.avatar }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            {item.isOfficial ? (
              <Ionicons name="storefront" size={24} color={theme.primaryColor} />
            ) : (
              <Text style={styles.avatarText}>{item.sender.charAt(0)}</Text>
            )}
          </View>
        )}
        {item.unread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>
              {item.unread > 99 ? '99+' : item.unread}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.messageContent}>
        <View style={styles.messageHeader}>
          <Text style={styles.senderName}>{item.sender}</Text>
          <Text style={styles.messageTime}>{item.time}</Text>
        </View>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastMessage}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View>
      <View style={styles.notificationBar}>
        <View style={styles.notificationItem}>
          <Ionicons name="cart" size={24} color={theme.primaryColor} />
          <Text style={styles.notificationText}>订单物流</Text>
        </View>
        <View style={styles.notificationItem}>
          <Ionicons name="wallet" size={24} color="#ff9500" />
          <Text style={styles.notificationText}>退款/售后</Text>
        </View>
        <View style={styles.notificationItem}>
          <Ionicons name="gift" size={24} color="#52c41a" />
          <Text style={styles.notificationText}>活动通知</Text>
        </View>
        <View style={styles.notificationItem}>
          <Ionicons name="chatbubble" size={24} color="#1890ff" />
          <Text style={styles.notificationText}>客服消息</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>消息列表</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>消息中心</Text>
        <TouchableOpacity style={styles.settingsButton}>
          <Ionicons name="settings-outline" size={24} color={theme.colors.gray7} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={messages}
        renderItem={renderMessageItem}
        keyExtractor={item => item.id.toString()}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
      />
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
  settingsButton: {
    padding: 8,
  },
  listContent: {
    paddingBottom: 20,
  },
  notificationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: theme.colors.white,
  },
  notificationItem: {
    alignItems: 'center',
  },
  notificationText: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray7,
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.gray1,
  },
  sectionTitle: {
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
    color: theme.colors.gray8,
  },
  messageItem: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: theme.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray2,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  } as ImageStyle,
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: theme.colors.gray3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: theme.fontSizes.h3,
    fontWeight: theme.fontWeights.bold,
    color: theme.colors.white,
  },
  unreadBadge: {
    position: 'absolute',
    top: 0,
    right: -4,
    backgroundColor: theme.primaryColor,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadText: {
    color: theme.colors.white,
    fontSize: theme.fontSizes.xs,
    fontWeight: theme.fontWeights.bold,
  },
  messageContent: {
    flex: 1,
    justifyContent: 'center',
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  senderName: {
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
    color: theme.colors.gray8,
  },
  messageTime: {
    fontSize: theme.fontSizes.xs,
    color: theme.colors.gray6,
  },
  lastMessage: {
    fontSize: theme.fontSizes.small,
    color: theme.colors.gray7,
  },
}); 
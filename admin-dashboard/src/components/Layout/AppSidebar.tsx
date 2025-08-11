import React from 'react';
import { Layout, Menu, Typography } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  UserOutlined,
  ShopOutlined,
  ShoppingOutlined,
  FileTextOutlined,
  GiftOutlined,
  PictureOutlined,
  BarChartOutlined,
  MessageOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useAppSelector } from '../../store';
import { selectUser, selectPermissionManager } from '../../store/slices/authSlice';
import { selectTheme } from '../../store/slices/uiSlice';
import { PERMISSIONS } from '../../utils/permissions';

const { Sider } = Layout;
const { Title } = Typography;

interface AppSidebarProps {
  collapsed: boolean;
  width: number;
  collapsedWidth: number;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, width, collapsedWidth }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const user = useAppSelector(selectUser);
  const permissionManager = useAppSelector(selectPermissionManager);
  const currentTheme = useAppSelector(selectTheme);

  // 菜单项配置
  const menuItems: MenuProps['items'] = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
      children: [
        {
          key: '/dashboard',
          label: '数据概览',
        },
        {
          key: '/dashboard/realtime',
          label: '实时访问统计',
          permission: PERMISSIONS.VIEW_REALTIME_STATS
        }
      ],
    },
    {
      key: 'users',
      icon: <UserOutlined />,
      label: '用户管理',
      children: [
        {
          key: '/users',
          label: '用户列表',
        },
      ],
    },
    {
      key: 'shops',
      icon: <ShopOutlined />,
      label: '店铺管理',
      children: [
        {
          key: '/shops',
          label: '店铺列表',
        },
        {
          key: '/shops/approval',
          label: '店铺审核',
        },
      ],
    },
    {
      key: 'products',
      icon: <ShoppingOutlined />,
      label: '商品管理',
      children: [
        {
          key: '/products',
          label: '商品列表',
        },
        {
          key: '/products/create',
          label: '添加商品',
        },
        {
          key: '/products/categories',
          label: '分类管理',
        },
      ],
    },
    {
      key: 'orders',
      icon: <FileTextOutlined />,
      label: '订单管理',
      children: [
        {
          key: '/orders',
          label: '订单列表',
        },
        {
          key: '/orders/statistics',
          label: '订单统计',
        },
      ],
    },
    {
      key: 'coupons',
      icon: <GiftOutlined />,
      label: '优惠券管理',
      children: [
        {
          key: '/coupons',
          label: '优惠券列表',
        },
        {
          key: '/coupons/create',
          label: '创建优惠券',
        },
      ],
    },
    {
      key: 'banners',
      icon: <PictureOutlined />,
      label: '轮播图管理',
      children: [
        {
          key: '/banners',
          label: '轮播图列表',
        },
        {
          key: '/banners/create',
          label: '添加轮播图',
        },
      ],
    },
    {
      key: 'sales',
      icon: <BarChartOutlined />,
      label: '销售数据',
      children: [
        {
          key: '/sales',
          label: '销售概览',
        },
        {
          key: '/sales/analytics',
          label: '数据分析',
        },
      ],
    },
    {
      key: 'chat',
      icon: <MessageOutlined />,
      label: '客服管理',
      children: [
        {
          key: '/chat',
          label: '客服会话',
        },
      ],
    },
    {
      key: 'system',
      icon: <SettingOutlined />,
      label: '系统管理',
      children: [
        {
          key: '/system/settings',
          label: '系统设置',
        },
        {
          key: '/system/profile',
          label: '个人资料',
        },
      ],
    },
  ];

  // 过滤菜单项（根据权限）
  const filterMenuItems = (items: MenuProps['items']): MenuProps['items'] => {
    if (!permissionManager || !items) return items;

    return items.filter((item: any) => {
      // 根据路径判断权限
      const path = item.key;
      let hasPermission = true;

      // 根据路径判断所需权限
      if (path?.includes('/users')) {
        hasPermission = permissionManager.hasPermission(PERMISSIONS.USER_VIEW);
      } else if (path?.includes('/shops')) {
        if (path.includes('/approval')) {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.SHOP_APPROVE);
        } else {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.SHOP_VIEW);
        }
      } else if (path?.includes('/products')) {
        if (path.includes('/create')) {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.PRODUCT_CREATE);
        } else {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.PRODUCT_VIEW);
        }
      } else if (path?.includes('/orders')) {
        hasPermission = permissionManager.hasPermission(PERMISSIONS.ORDER_VIEW);
      } else if (path?.includes('/coupons')) {
        if (path.includes('/create')) {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.COUPON_CREATE);
        } else {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.COUPON_VIEW);
        }
      } else if (path?.includes('/banners')) {
        if (path.includes('/create')) {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.BANNER_CREATE);
        } else {
          hasPermission = permissionManager.hasPermission(PERMISSIONS.BANNER_VIEW);
        }
      } else if (path?.includes('/sales')) {
        hasPermission = permissionManager.hasPermission(PERMISSIONS.SALES_VIEW);
      } else if (path?.includes('/chat')) {
        hasPermission = permissionManager.hasPermission(PERMISSIONS.CHAT_VIEW);
      } else if (path?.includes('/system/settings')) {
        hasPermission = permissionManager.hasPermission(PERMISSIONS.SYSTEM_CONFIG);
      }

      // 如果有子菜单，递归过滤
      if (item.children) {
        item.children = filterMenuItems(item.children);
        // 如果所有子菜单都被过滤掉了，则隐藏父菜单
        hasPermission = hasPermission && item.children.length > 0;
      }

      return hasPermission;
    });
  };

  const filteredMenuItems = filterMenuItems(menuItems);

  // 处理菜单点击
  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };

  // 获取当前选中的菜单项
  const getSelectedKeys = () => {
    const pathname = location.pathname;
    return [pathname];
  };

  // 获取当前展开的菜单项
  const getOpenKeys = () => {
    const pathname = location.pathname;
    const openKeys: string[] = [];

    if (pathname.startsWith('/users')) openKeys.push('users');
    if (pathname.startsWith('/shops')) openKeys.push('shops');
    if (pathname.startsWith('/products')) openKeys.push('products');
    if (pathname.startsWith('/orders')) openKeys.push('orders');
    if (pathname.startsWith('/coupons')) openKeys.push('coupons');
    if (pathname.startsWith('/banners')) openKeys.push('banners');
    if (pathname.startsWith('/sales')) openKeys.push('sales');
    if (pathname.startsWith('/chat')) openKeys.push('chat');
    if (pathname.startsWith('/system')) openKeys.push('system');

    return openKeys;
  };

  return (
    <Sider
      width={width}
      collapsedWidth={collapsedWidth}
      collapsed={collapsed}
      style={{
        height: '100vh',
        background: currentTheme === 'dark' ? '#001529' : '#fff',
        overflow: 'auto',
      }}
    >
      {/* Logo区域 */}
      <div
        style={{
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: `1px solid ${currentTheme === 'dark' ? '#303030' : '#f0f0f0'}`,
        }}
      >
        {!collapsed ? (
          <Title level={4} style={{
            margin: 0,
            color: currentTheme === 'dark' ? '#fff' : '#1890ff',
            fontWeight: 'bold',
            fontSize: '18px'
          }}>
            TROVE-ADMIN
          </Title>
        ) : (
          <Title level={4} style={{
            margin: 0,
            color: currentTheme === 'dark' ? '#fff' : '#1890ff',
            fontWeight: 'bold',
            fontSize: '16px'
          }}>
            TA
          </Title>
        )}
      </div>

      {/* 菜单 */}
      <Menu
        mode="inline"
        theme={currentTheme === 'dark' ? 'dark' : 'light'}
        selectedKeys={getSelectedKeys()}
        defaultOpenKeys={getOpenKeys()}
        items={filteredMenuItems}
        onClick={handleMenuClick}
        style={{
          height: 'calc(100vh - 64px)',
          borderRight: 0,
          overflowY: 'auto',
        }}
      />
    </Sider>
  );
};

export default AppSidebar;

import React from 'react';
import { Layout, Button, Space, Dropdown, Avatar, Badge, Input, Tooltip } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  BellOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useAppSelector, useAppDispatch } from '../../store';
import {
  selectSidebar,
  selectTheme,
  selectNotifications,
  toggleSidebar,
  setTheme,
  showGlobalSearch,
  showSettingsPanel
} from '../../store/slices/uiSlice';
import { selectUser } from '../../store/slices/authSlice';
import { logout } from '../../store/slices/authSlice';

const { Header } = Layout;
const { Search } = Input;

const AppHeader: React.FC = () => {
  const dispatch = useAppDispatch();

  const sidebar = useAppSelector(selectSidebar);
  const currentTheme = useAppSelector(selectTheme);
  const notifications = useAppSelector(selectNotifications);
  const user = useAppSelector(selectUser);

  // 处理侧边栏折叠
  const handleToggleSidebar = () => {
    dispatch(toggleSidebar());
  };

  // 处理主题切换
  const handleThemeToggle = () => {
    dispatch(setTheme(currentTheme === 'light' ? 'dark' : 'light'));
  };

  // 处理全局搜索
  const handleGlobalSearch = () => {
    dispatch(showGlobalSearch());
  };

  // 处理设置
  const handleSettings = () => {
    dispatch(showSettingsPanel());
  };

  // 处理登出
  const handleLogout = () => {
    dispatch(logout());
  };

  // 用户下拉菜单
  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '账户设置',
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  // 通知下拉菜单
  const notificationMenuItems: MenuProps['items'] = notifications.slice(0, 5).map((notification) => ({
    key: notification.id,
    label: (
      <div style={{ width: '300px' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
          {notification.title}
        </div>
        <div style={{ fontSize: '12px', color: '#666' }}>
          {notification.message}
        </div>
        <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>
          {new Date(notification.timestamp).toLocaleString()}
        </div>
      </div>
    ),
  }));

  return (
    <Header
      style={{
        padding: '0 24px',
        background: currentTheme === 'dark' ? '#001529' : '#ffffff',
        borderBottom: `1px solid ${currentTheme === 'dark' ? '#303030' : '#f0f0f0'}`,
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '64px',
        lineHeight: '64px',
      }}
    >
      {/* 左侧 */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Button
          type="text"
          icon={sidebar.collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={handleToggleSidebar}
          style={{
            fontSize: '16px',
            width: 40,
            height: 40,
          }}
        />

        <Search
          placeholder="全局搜索..."
          allowClear
          style={{ width: 300, marginLeft: 16 }}
          onSearch={handleGlobalSearch}
          onFocus={handleGlobalSearch}
        />
      </div>

      {/* 右侧 */}
      <Space size="middle">
        {/* 主题切换 */}
        <Tooltip title={currentTheme === 'light' ? '切换到暗色主题' : '切换到亮色主题'}>
          <Button
            type="text"
            icon={currentTheme === 'light' ? <MoonOutlined /> : <SunOutlined />}
            onClick={handleThemeToggle}
            style={{ fontSize: '16px' }}
          />
        </Tooltip>

        {/* 通知 */}
        <Dropdown
          menu={{ items: notificationMenuItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <Badge count={notifications.length} size="small">
            <Button
              type="text"
              icon={<BellOutlined />}
              style={{ fontSize: '16px' }}
            />
          </Badge>
        </Dropdown>

        {/* 设置 */}
        <Tooltip title="系统设置">
          <Button
            type="text"
            icon={<SettingOutlined />}
            onClick={handleSettings}
            style={{ fontSize: '16px' }}
          />
        </Tooltip>

        {/* 用户信息 */}
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: '6px',
            transition: 'background-color 0.2s',
          }}>
            <Avatar
              size="small"
              src={user?.avatar}
              icon={<UserOutlined />}
              style={{ marginRight: '8px' }}
            />
            <span style={{
              color: currentTheme === 'dark' ? '#fff' : '#000',
              fontSize: '14px',
            }}>
              {user?.username || '管理员'}
            </span>
          </div>
        </Dropdown>
      </Space>
    </Header>
  );
};

export default AppHeader;

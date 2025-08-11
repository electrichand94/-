import React from 'react';
import { Breadcrumb } from 'antd';
import { Link } from 'react-router-dom';
import { HomeOutlined } from '@ant-design/icons';
import { useAppSelector } from '../../store';
import { selectBreadcrumbs, selectSidebar, selectTheme } from '../../store/slices/uiSlice';

const AppBreadcrumb: React.FC = () => {
  const breadcrumbs = useAppSelector(selectBreadcrumbs);
  const sidebar = useAppSelector(selectSidebar);
  const currentTheme = useAppSelector(selectTheme);

  if (breadcrumbs.length === 0) {
    return null;
  }

  const items = [
    {
      title: (
        <Link to="/dashboard">
          <HomeOutlined style={{ marginRight: '4px' }} />
          首页
        </Link>
      ),
    },
    ...breadcrumbs.map((breadcrumb, index) => ({
      title: breadcrumb.path && index < breadcrumbs.length - 1 ? (
        <Link to={breadcrumb.path}>{breadcrumb.title}</Link>
      ) : (
        breadcrumb.title
      ),
    })),
  ];

  return (
    <div
      style={{
        padding: '12px 24px',
        background: currentTheme === 'dark' ? '#141414' : '#fafafa',
        borderBottom: `1px solid ${currentTheme === 'dark' ? '#303030' : '#f0f0f0'}`,
        height: '48px',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <Breadcrumb items={items} />
    </div>
  );
};

export default AppBreadcrumb;

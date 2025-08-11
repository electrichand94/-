import React from 'react';
import { Layout, Typography } from 'antd';
import { useAppSelector } from '../../store';
import { selectTheme } from '../../store/slices/uiSlice';

const { Footer } = Layout;
const { Text } = Typography;

const AppFooter: React.FC = () => {
  const currentTheme = useAppSelector(selectTheme);

  return (
    <Footer
      style={{
        textAlign: 'center',
        background: currentTheme === 'dark' ? '#001529' : '#fff',
        borderTop: `1px solid ${currentTheme === 'dark' ? '#303030' : '#f0f0f0'}`,
        padding: '16px 24px',
      }}
    >
      <Text type="secondary" style={{ fontSize: '12px' }}>
        © 2024 Trove 管理平台. All rights reserved.
      </Text>
    </Footer>
  );
};

export default AppFooter;

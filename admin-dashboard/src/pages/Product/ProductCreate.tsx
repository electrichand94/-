import React, { useEffect } from 'react';
import { Card, Typography } from 'antd';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';

const { Title } = Typography;

const ProductCreate: React.FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '商品管理', path: '/products' },
      { title: '商品列表', path: '/products' },
      { title: '添加商品' },
    ]));
  }, [dispatch]);

  return (
    <div>
      <Title level={2}>添加商品</Title>
      <Card>
        <p>添加商品功能正在开发中...</p>
      </Card>
    </div>
  );
};

export default ProductCreate;

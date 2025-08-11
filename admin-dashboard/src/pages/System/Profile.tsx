import React, { useEffect } from 'react';
import { Card, Typography } from 'antd';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';

const { Title } = Typography;

const Profile: React.FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '系统管理' },
      { title: '个人资料' },
    ]));
  }, [dispatch]);

  return (
    <div>
      <Title level={2}>个人资料</Title>
      <Card>
        <p>个人资料功能正在开发中...</p>
        <p>这里将显示用户个人信息编辑功能。</p>
      </Card>
    </div>
  );
};

export default Profile;

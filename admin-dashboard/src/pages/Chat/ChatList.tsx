import React, { useEffect } from 'react';
import { Card, Typography } from 'antd';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';

const { Title } = Typography;

const ChatList: React.FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '客服管理' },
      { title: '客服会话' },
    ]));
  }, [dispatch]);

  return (
    <div>
      <Title level={2}>客服会话</Title>
      <Card>
        <p>客服管理功能正在开发中...</p>
        <p>这里将显示客服会话列表、实时聊天等功能。</p>
      </Card>
    </div>
  );
};

export default ChatList;

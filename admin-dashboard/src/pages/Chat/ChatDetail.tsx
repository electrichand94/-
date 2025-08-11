import React, { useEffect } from 'react';
import { Card, Typography } from 'antd';
import { useParams } from 'react-router-dom';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';

const { Title } = Typography;

const ChatDetail: React.FC = () => {
  const { id } = useParams();
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '客服管理', path: '/chat' },
      { title: '客服会话', path: '/chat' },
      { title: `会话详情 (${id})` },
    ]));
  }, [dispatch, id]);

  return (
    <div>
      <Title level={2}>会话详情</Title>
      <Card>
        <p>会话ID: {id}</p>
        <p>客服聊天详情功能正在开发中...</p>
      </Card>
    </div>
  );
};

export default ChatDetail;

import React, { useEffect } from 'react';
import { Row, Col, Card, Statistic, Progress, List, Avatar, Typography, Space } from 'antd';
import {
  UserOutlined,
  MessageOutlined,
  ShareAltOutlined,
  LikeOutlined,
  EyeOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setContents } from '../store/slices/contentSlice';
import { setAccounts } from '../store/slices/socialSlice';

const { Title, Text } = Typography;

const Dashboard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { contents } = useSelector((state: RootState) => state.content);
  const { accounts } = useSelector((state: RootState) => state.social);
  const { personalities } = useSelector((state: RootState) => state.ai);

  useEffect(() => {
    // 模拟加载数据
    const mockContents = [
      {
        id: '1',
        title: 'AI技术发展趋势分析',
        content: '随着人工智能技术的快速发展...',
        type: 'text' as const,
        status: 'published' as const,
        platforms: ['twitter', 'weibo'],
        createdAt: '2025-09-19T10:00:00Z',
        updatedAt: '2025-09-19T10:00:00Z',
        publishedAt: '2025-09-19T10:00:00Z',
        metrics: {
          views: 1250,
          likes: 89,
          shares: 23,
          comments: 15,
        },
      },
      {
        id: '2',
        title: '社交媒体营销策略分享',
        content: '在数字化时代，社交媒体营销...',
        type: 'text' as const,
        status: 'scheduled' as const,
        platforms: ['xiaohongshu', 'weibo'],
        scheduledTime: '2025-09-20T14:00:00Z',
        createdAt: '2025-09-19T11:00:00Z',
        updatedAt: '2025-09-19T11:00:00Z',
      },
    ];

    const mockAccounts = [
      {
        id: '1',
        platform: 'twitter' as const,
        username: 'ai_agent_user',
        displayName: 'AI智能体',
        isConnected: true,
        isActive: true,
        followers: 1250,
        following: 890,
        posts: 156,
      },
      {
        id: '2',
        platform: 'weibo' as const,
        username: 'ai_agent_weibo',
        displayName: 'AI智能体微博',
        isConnected: true,
        isActive: true,
        followers: 3200,
        following: 1200,
        posts: 89,
      },
    ];

    dispatch(setContents(mockContents));
    dispatch(setAccounts(mockAccounts));
  }, [dispatch]);

  const totalViews = contents.reduce((sum, content) => sum + (content.metrics?.views || 0), 0);
  const totalLikes = contents.reduce((sum, content) => sum + (content.metrics?.likes || 0), 0);
  const totalShares = contents.reduce((sum, content) => sum + (content.metrics?.shares || 0), 0);
  const totalFollowers = accounts.reduce((sum, account) => sum + (account.followers || 0), 0);

  const recentContents = contents.slice(0, 5);

  return (
    <div>
      <Title level={2}>仪表盘</Title>
      
      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总浏览量"
              value={totalViews}
              prefix={<EyeOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总点赞数"
              value={totalLikes}
              prefix={<LikeOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总分享数"
              value={totalShares}
              prefix={<ShareAltOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总粉丝数"
              value={totalFollowers}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* 最近内容 */}
        <Col xs={24} lg={16}>
          <Card title="最近内容" extra={<a href="/content">查看全部</a>}>
            <List
              itemLayout="horizontal"
              dataSource={recentContents}
              renderItem={(item) => (
                <List.Item
                  actions={[
                    <Text key="views">{item.metrics?.views || 0} 浏览</Text>,
                    <Text key="likes">{item.metrics?.likes || 0} 点赞</Text>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={<Avatar icon={<MessageOutlined />} />}
                    title={item.title}
                    description={
                      <Space direction="vertical" size="small">
                        <Text type="secondary">{item.content.substring(0, 100)}...</Text>
                        <Space>
                          <Text type="secondary">状态: {item.status}</Text>
                          <Text type="secondary">平台: {item.platforms.join(', ')}</Text>
                        </Space>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* 社交账户状态 */}
        <Col xs={24} lg={8}>
          <Card title="社交账户状态">
            <List
              dataSource={accounts}
              renderItem={(account) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar icon={<UserOutlined />} />}
                    title={account.displayName}
                    description={
                      <Space direction="vertical" size="small">
                        <Text type="secondary">@{account.username}</Text>
                        <Space>
                          <Text type="secondary">{account.followers} 粉丝</Text>
                          <Text type="secondary">{account.posts} 帖子</Text>
                        </Space>
                        <Progress
                          percent={account.isActive ? 100 : 0}
                          size="small"
                          status={account.isActive ? 'active' : 'exception'}
                          format={() => account.isActive ? '已连接' : '未连接'}
                        />
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {/* AI人格状态 */}
        <Col xs={24} lg={12}>
          <Card title="AI人格配置">
            <List
              dataSource={personalities}
              renderItem={(personality) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar icon={<RobotOutlined />} />}
                    title={personality.name}
                    description={
                      <Space direction="vertical" size="small">
                        <Text type="secondary">{personality.description}</Text>
                        <Text type="secondary">
                          语调: {personality.traits.tone} | 风格: {personality.traits.style}
                        </Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
            {personalities.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Text type="secondary">暂无AI人格配置</Text>
                <br />
                <a href="/personality">创建AI人格</a>
              </div>
            )}
          </Card>
        </Col>

        {/* 系统状态 */}
        <Col xs={24} lg={12}>
          <Card title="系统状态">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <div>
                <Text strong>数据库连接</Text>
                <Progress percent={100} size="small" status="active" />
              </div>
              <div>
                <Text strong>AI服务状态</Text>
                <Progress percent={85} size="small" status="active" />
              </div>
              <div>
                <Text strong>社交媒体API</Text>
                <Progress percent={92} size="small" status="active" />
              </div>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;

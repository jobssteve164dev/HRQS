import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Progress, List, Avatar, Typography, Space, Spin, message } from 'antd';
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
import { setPersonalities } from '../store/slices/aiSlice';
import { analyticsApi } from '../services/analyticsApi';
import { contentApi } from '../services/contentApi';
import { socialApi } from '../services/socialApi';
import { aiApi } from '../services/aiApi';

const { Title, Text } = Typography;

const Dashboard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { contents } = useSelector((state: RootState) => state.content);
  const { accounts } = useSelector((state: RootState) => state.social);
  const { personalities } = useSelector((state: RootState) => state.ai);
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState({
    totalViews: 0,
    totalLikes: 0,
    totalShares: 0,
    totalFollowers: 0,
  });

  useEffect(() => {
    // 数据来源: 后端Express服务 (http://localhost:5000/api)
    // 数据流: Dashboard -> API服务 -> 后端API -> MongoDB
    const loadDashboardData = async () => {
      try {
        setLoading(true);

        // 并发加载所有数据
        const [
          statsData,
          contentsData,
          accountsData,
          personalitiesData,
        ] = await Promise.allSettled([
          analyticsApi.getDashboardStats(),
          contentApi.getContents({ limit: 5 }),
          socialApi.getAccounts(),
          aiApi.getPersonalities(),
        ]);

        // 处理仪表盘统计数据
        if (statsData.status === 'fulfilled') {
          setDashboardStats({
            totalViews: statsData.value.totalViews,
            totalLikes: statsData.value.totalLikes,
            totalShares: statsData.value.totalShares,
            totalFollowers: statsData.value.totalFollowers,
          });
        }

        // 处理内容数据
        if (contentsData.status === 'fulfilled') {
          dispatch(setContents(contentsData.value.contents));
        } else {
          console.error('加载内容数据失败:', contentsData.reason);
        }

        // 处理账户数据
        if (accountsData.status === 'fulfilled') {
          dispatch(setAccounts(accountsData.value));
        } else {
          console.error('加载账户数据失败:', accountsData.reason);
        }

        // 处理AI人格数据
        if (personalitiesData.status === 'fulfilled') {
          dispatch(setPersonalities(personalitiesData.value));
        } else {
          console.error('加载AI人格数据失败:', personalitiesData.reason);
        }

      } catch (error) {
        console.error('加载仪表盘数据失败:', error);
        message.error('加载数据失败，请检查后端服务是否正常运行');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [dispatch]);

  const recentContents = contents.slice(0, 5);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>仪表盘</Title>
      
      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总浏览量"
              value={dashboardStats.totalViews}
              prefix={<EyeOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总点赞数"
              value={dashboardStats.totalLikes}
              prefix={<LikeOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总分享数"
              value={dashboardStats.totalShares}
              prefix={<ShareAltOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总粉丝数"
              value={dashboardStats.totalFollowers}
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

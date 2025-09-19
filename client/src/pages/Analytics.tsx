import React, { useState } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Typography,
  Select,
  DatePicker,
  Space,
  Table,
  Progress,
  Tag,
} from 'antd';
import {
  EyeOutlined,
  LikeOutlined,
  ShareAltOutlined,
  MessageOutlined,
  UserOutlined,
  TrendingUpOutlined,
} from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../store';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const Analytics: React.FC = () => {
  const { contents } = useSelector((state: RootState) => state.content);
  const { accounts } = useSelector((state: RootState) => state.social);
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [dateRange, setDateRange] = useState<any>(null);

  // 模拟数据
  const mockAnalytics = {
    totalViews: 15680,
    totalLikes: 1240,
    totalShares: 320,
    totalComments: 180,
    engagementRate: 8.5,
    followerGrowth: 12.3,
    topContent: [
      {
        id: '1',
        title: 'AI技术发展趋势分析',
        platform: 'twitter',
        views: 3250,
        likes: 245,
        shares: 67,
        comments: 23,
        engagementRate: 10.2,
      },
      {
        id: '2',
        title: '社交媒体营销策略分享',
        platform: 'weibo',
        views: 2890,
        likes: 189,
        shares: 45,
        comments: 18,
        engagementRate: 8.7,
      },
      {
        id: '3',
        title: '数字化转型思考',
        platform: 'xiaohongshu',
        views: 2150,
        likes: 156,
        shares: 32,
        comments: 12,
        engagementRate: 9.3,
      },
    ],
    platformStats: [
      { platform: 'twitter', name: 'X (Twitter)', followers: 1250, posts: 45, engagement: 8.2 },
      { platform: 'weibo', name: '微博', followers: 3200, posts: 23, engagement: 7.8 },
      { platform: 'xiaohongshu', name: '小红书', followers: 890, posts: 12, engagement: 9.1 },
    ],
  };

  const columns = [
    {
      title: '内容标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '平台',
      dataIndex: 'platform',
      key: 'platform',
      render: (platform: string) => {
        const platformNames: { [key: string]: string } = {
          twitter: 'X (Twitter)',
          weibo: '微博',
          xiaohongshu: '小红书',
        };
        return <Tag>{platformNames[platform] || platform}</Tag>;
      },
    },
    {
      title: '浏览量',
      dataIndex: 'views',
      key: 'views',
      render: (views: number) => views.toLocaleString(),
    },
    {
      title: '点赞数',
      dataIndex: 'likes',
      key: 'likes',
      render: (likes: number) => likes.toLocaleString(),
    },
    {
      title: '分享数',
      dataIndex: 'shares',
      key: 'shares',
      render: (shares: number) => shares.toLocaleString(),
    },
    {
      title: '评论数',
      dataIndex: 'comments',
      key: 'comments',
      render: (comments: number) => comments.toLocaleString(),
    },
    {
      title: '互动率',
      dataIndex: 'engagementRate',
      key: 'engagementRate',
      render: (rate: number) => (
        <Progress
          percent={rate * 10}
          size="small"
          format={() => `${rate}%`}
          strokeColor={rate > 8 ? '#52c41a' : rate > 5 ? '#faad14' : '#ff4d4f'}
        />
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>数据分析</Title>
      
      {/* 筛选器 */}
      <Card style={{ marginBottom: 24 }}>
        <Space>
          <Text strong>筛选条件：</Text>
          <Select
            value={selectedPlatform}
            onChange={setSelectedPlatform}
            style={{ width: 150 }}
          >
            <Option value="all">所有平台</Option>
            <Option value="twitter">X (Twitter)</Option>
            <Option value="weibo">微博</Option>
            <Option value="xiaohongshu">小红书</Option>
          </Select>
          <RangePicker
            value={dateRange}
            onChange={setDateRange}
            placeholder={['开始日期', '结束日期']}
          />
        </Space>
      </Card>

      {/* 总体统计 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总浏览量"
              value={mockAnalytics.totalViews}
              prefix={<EyeOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总点赞数"
              value={mockAnalytics.totalLikes}
              prefix={<LikeOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总分享数"
              value={mockAnalytics.totalShares}
              prefix={<ShareAltOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总评论数"
              value={mockAnalytics.totalComments}
              prefix={<MessageOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 关键指标 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="平均互动率"
              value={mockAnalytics.engagementRate}
              suffix="%"
              prefix={<TrendingUpOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="粉丝增长率"
              value={mockAnalytics.followerGrowth}
              suffix="%"
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="活跃账户数"
              value={accounts.filter(account => account.isActive).length}
              suffix={`/ ${accounts.length}`}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* 热门内容 */}
        <Col xs={24} lg={16}>
          <Card title="热门内容排行">
            <Table
              columns={columns}
              dataSource={mockAnalytics.topContent}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        {/* 平台统计 */}
        <Col xs={24} lg={8}>
          <Card title="平台表现">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              {mockAnalytics.platformStats.map((stat) => (
                <div key={stat.platform}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text strong>{stat.name}</Text>
                    <Text type="secondary">{stat.followers} 粉丝</Text>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text type="secondary">帖子数: {stat.posts}</Text>
                    <Text type="secondary">互动率: {stat.engagement}%</Text>
                  </div>
                  <Progress
                    percent={stat.engagement * 10}
                    size="small"
                    strokeColor={stat.engagement > 8 ? '#52c41a' : stat.engagement > 6 ? '#faad14' : '#ff4d4f'}
                  />
                </div>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Analytics;

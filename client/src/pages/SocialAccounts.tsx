import React, { useState, useEffect } from 'react';
import {
  Card,
  List,
  Button,
  Avatar,
  Typography,
  Space,
  Tag,
  Switch,
  Modal,
  Form,
  Input,
  Select,
  message,
  Row,
  Col,
  Statistic,
  Spin,
} from 'antd';
import {
  PlusOutlined,
  LinkOutlined,
  DisconnectOutlined,
  UserOutlined,
  SettingOutlined,
  SyncOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setAccounts, toggleAccountActive, removeAccount } from '../store/slices/socialSlice';
import { socialApi } from '../services/socialApi';

const { Title, Text } = Typography;
const { Option } = Select;

const SocialAccounts: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { accounts } = useSelector((state: RootState) => state.social);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [syncingAccounts, setSyncingAccounts] = useState<Set<string>>(new Set());

  const platforms = [
    { value: 'twitter', label: 'X (Twitter)', color: '#1DA1F2' },
    { value: 'weibo', label: '微博', color: '#E6162D' },
    { value: 'xiaohongshu', label: '小红书', color: '#FF2442' },
    { value: 'facebook', label: 'Facebook', color: '#1877F2' },
    { value: 'wechat', label: '微信朋友圈', color: '#07C160' },
    { value: 'tieba', label: '百度贴吧', color: '#3385FF' },
  ];

  useEffect(() => {
    // 数据来源: GET /api/social-media/accounts (后端社交媒体服务)
    // 数据流: SocialAccounts -> socialApi.getAccounts -> /api/social-media/accounts -> SocialMediaController -> MongoDB
    const loadAccounts = async () => {
      try {
        setLoading(true);
        const accountsData = await socialApi.getAccounts();
        dispatch(setAccounts(accountsData));
      } catch (error: any) {
        console.error('加载社交账户失败:', error);
        message.error(error.message || '加载账户列表失败');
      } finally {
        setLoading(false);
      }
    };

    loadAccounts();
  }, [dispatch]);

  const handleToggleActive = async (accountId: string) => {
    // 数据来源: PATCH /api/social-media/accounts/:id (后端社交媒体服务)
    const account = accounts.find(a => a.id === accountId);
    if (!account) return;

    try {
      await socialApi.toggleAccountActive(accountId, !account.isActive);
      dispatch(toggleAccountActive(accountId));
      message.success(`账户已${!account.isActive ? '启用' : '禁用'}`);
    } catch (error: any) {
      console.error('更新账户状态失败:', error);
      message.error(error.message || '更新失败');
    }
  };

  const handleRemoveAccount = (accountId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个社交账户吗？此操作不可撤销。',
      onOk: async () => {
        try {
          await socialApi.deleteAccount(accountId);
          dispatch(removeAccount(accountId));
          message.success('账户已删除');
        } catch (error: any) {
          console.error('删除账户失败:', error);
          message.error(error.message || '删除失败');
        }
      },
    });
  };

  const handleSyncAccount = async (accountId: string) => {
    // 数据来源: POST /api/social-media/accounts/:id/sync (后端社交媒体服务)
    try {
      setSyncingAccounts(prev => new Set(prev).add(accountId));
      const updatedAccount = await socialApi.syncAccount(accountId);
      
      // 更新Redux中的账户数据
      const updatedAccounts = accounts.map(acc => 
        acc.id === accountId ? updatedAccount : acc
      );
      dispatch(setAccounts(updatedAccounts));
      
      message.success('账户数据同步成功');
    } catch (error: any) {
      console.error('同步账户失败:', error);
      message.error(error.message || '同步失败');
    } finally {
      setSyncingAccounts(prev => {
        const newSet = new Set(prev);
        newSet.delete(accountId);
        return newSet;
      });
    }
  };

  const handleAddAccount = async (values: any) => {
    // 数据来源: POST /api/social-media/accounts/connect (后端社交媒体服务)
    // 数据流: SocialAccounts -> socialApi.connectAccount -> /api/social-media/accounts/connect -> SocialMediaController -> MongoDB
    setIsConnecting(true);
    try {
      const newAccount = await socialApi.connectAccount({
        platform: values.platform,
        username: values.username,
        displayName: values.displayName,
        accessToken: values.accessToken,
      });

      // 更新Redux中的账户列表
      dispatch(setAccounts([...accounts, newAccount]));
      
      message.success('账户连接成功');
      setIsModalVisible(false);
      form.resetFields();
    } catch (error: any) {
      console.error('连接账户失败:', error);
      message.error(error.message || '连接账户失败，请检查API令牌是否正确');
    } finally {
      setIsConnecting(false);
    }
  };

  const connectedAccounts = accounts.filter(account => account.isConnected);
  const activeAccounts = accounts.filter(account => account.isActive);
  const totalFollowers = accounts.reduce((sum, account) => sum + (account.followers || 0), 0);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>社交账户管理</Title>
      
      {/* 统计信息 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="已连接账户"
              value={connectedAccounts.length}
              suffix={`/ ${platforms.length}`}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="活跃账户"
              value={activeAccounts.length}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="总粉丝数"
              value={totalFollowers}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="账户列表"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsModalVisible(true)}
          >
            添加账户
          </Button>
        }
      >
        <List
          itemLayout="horizontal"
          dataSource={accounts}
          renderItem={(account) => {
            const platform = platforms.find(p => p.value === account.platform);
            return (
              <List.Item
                actions={[
                  <Button
                    key="sync"
                    icon={<SyncOutlined />}
                    size="small"
                    loading={syncingAccounts.has(account.id)}
                    onClick={() => handleSyncAccount(account.id)}
                    title="同步账户数据"
                  >
                    同步
                  </Button>,
                  <Switch
                    key="active"
                    checked={account.isActive}
                    onChange={() => handleToggleActive(account.id)}
                    checkedChildren="启用"
                    unCheckedChildren="禁用"
                  />,
                  <Button
                    key="disconnect"
                    icon={<DisconnectOutlined />}
                    size="small"
                    danger
                    onClick={() => handleRemoveAccount(account.id)}
                  >
                    删除
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar
                      style={{ backgroundColor: platform?.color }}
                      icon={<UserOutlined />}
                    />
                  }
                  title={
                    <Space>
                      <Text strong>{account.displayName}</Text>
                      <Tag color={platform?.color}>{platform?.label}</Tag>
                      {account.isConnected ? (
                        <Tag color="green">已连接</Tag>
                      ) : (
                        <Tag color="red">未连接</Tag>
                      )}
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size="small">
                      <Text type="secondary">@{account.username}</Text>
                      <Space>
                        <Text type="secondary">
                          <UserOutlined /> {account.followers || 0} 粉丝
                        </Text>
                        <Text type="secondary">
                          关注 {account.following || 0}
                        </Text>
                        <Text type="secondary">
                          帖子 {account.posts || 0}
                        </Text>
                      </Space>
                      {account.lastSyncAt && (
                        <Text type="secondary">
                          最后同步: {new Date(account.lastSyncAt).toLocaleString()}
                        </Text>
                      )}
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
        
        {accounts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Text type="secondary">暂无社交账户</Text>
            <br />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setIsModalVisible(true)}
              style={{ marginTop: 16 }}
            >
              添加第一个账户
            </Button>
          </div>
        )}
      </Card>

      {/* 添加账户模态框 */}
      <Modal
        title="添加社交账户"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddAccount}
        >
          <Form.Item
            name="platform"
            label="选择平台"
            rules={[{ required: true, message: '请选择社交平台' }]}
          >
            <Select placeholder="选择要连接的社交平台">
              {platforms.map(platform => (
                <Option key={platform.value} value={platform.value}>
                  <Space>
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        backgroundColor: platform.color,
                        borderRadius: '50%',
                      }}
                    />
                    {platform.label}
                  </Space>
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="输入您的用户名" />
          </Form.Item>

          <Form.Item
            name="displayName"
            label="显示名称"
            rules={[{ required: true, message: '请输入显示名称' }]}
          >
            <Input placeholder="输入显示名称" />
          </Form.Item>

          <Form.Item
            name="accessToken"
            label="访问令牌"
            rules={[{ required: true, message: '请输入访问令牌' }]}
          >
            <Input.Password placeholder="输入API访问令牌" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button 
                type="primary" 
                htmlType="submit" 
                icon={<LinkOutlined />}
                loading={isConnecting}
              >
                {isConnecting ? '连接中...' : '连接账户'}
              </Button>
              <Button onClick={() => setIsModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>

          <div style={{ marginTop: 16, padding: 12, background: '#f0f2f5', borderRadius: 6 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              <CheckCircleOutlined /> 提示: 请确保API令牌具有必要的权限，并且后端社交媒体服务已正确配置。
            </Text>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default SocialAccounts;

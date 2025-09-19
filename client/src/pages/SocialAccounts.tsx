import React, { useState } from 'react';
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
} from 'antd';
import {
  PlusOutlined,
  LinkOutlined,
  DisconnectOutlined,
  UserOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { toggleAccountActive, removeAccount } from '../store/slices/socialSlice';

const { Title, Text } = Typography;
const { Option } = Select;

const SocialAccounts: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { accounts } = useSelector((state: RootState) => state.social);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();

  const platforms = [
    { value: 'twitter', label: 'X (Twitter)', color: '#1DA1F2' },
    { value: 'weibo', label: '微博', color: '#E6162D' },
    { value: 'xiaohongshu', label: '小红书', color: '#FF2442' },
    { value: 'facebook', label: 'Facebook', color: '#1877F2' },
    { value: 'wechat', label: '微信朋友圈', color: '#07C160' },
    { value: 'tieba', label: '百度贴吧', color: '#3385FF' },
  ];

  const handleToggleActive = (accountId: string) => {
    dispatch(toggleAccountActive(accountId));
  };

  const handleRemoveAccount = (accountId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个社交账户吗？此操作不可撤销。',
      onOk: () => {
        dispatch(removeAccount(accountId));
        message.success('账户已删除');
      },
    });
  };

  const handleAddAccount = async (values: any) => {
    try {
      // 模拟添加账户
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('账户添加成功');
      setIsModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error('账户添加失败');
    }
  };

  const connectedAccounts = accounts.filter(account => account.isConnected);
  const activeAccounts = accounts.filter(account => account.isActive);
  const totalFollowers = accounts.reduce((sum, account) => sum + (account.followers || 0), 0);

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
                  <Switch
                    key="active"
                    checked={account.isActive}
                    onChange={() => handleToggleActive(account.id)}
                    checkedChildren="启用"
                    unCheckedChildren="禁用"
                  />,
                  <Button
                    key="settings"
                    icon={<SettingOutlined />}
                    size="small"
                  >
                    设置
                  </Button>,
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
              <Button type="primary" htmlType="submit" icon={<LinkOutlined />}>
                连接账户
              </Button>
              <Button onClick={() => setIsModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SocialAccounts;

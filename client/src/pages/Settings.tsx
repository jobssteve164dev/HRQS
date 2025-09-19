import React, { useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  Switch,
  Typography,
  Space,
  Divider,
  Row,
  Col,
  message,
  Tabs,
} from 'antd';
import {
  SettingOutlined,
  SecurityScanOutlined,
  ApiOutlined,
  NotificationOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setTheme } from '../store/slices/appSlice';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const Settings: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useSelector((state: RootState) => state.app);
  const [form] = Form.useForm();
  const [aiForm] = Form.useForm();
  const [notificationForm] = Form.useForm();

  const handleGeneralSettings = async (values: any) => {
    try {
      // 模拟保存设置
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('通用设置已保存');
    } catch (error) {
      message.error('保存失败，请重试');
    }
  };

  const handleAISettings = async (values: any) => {
    try {
      // 模拟保存AI设置
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('AI设置已保存');
    } catch (error) {
      message.error('保存失败，请重试');
    }
  };

  const handleNotificationSettings = async (values: any) => {
    try {
      // 模拟保存通知设置
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('通知设置已保存');
    } catch (error) {
      message.error('保存失败，请重试');
    }
  };

  const tabItems = [
    {
      key: 'general',
      label: '通用设置',
      icon: <SettingOutlined />,
      children: (
        <Card>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleGeneralSettings}
            initialValues={{
              theme: theme,
              language: 'zh-CN',
              timezone: 'Asia/Shanghai',
              autoSave: true,
              autoSync: true,
            }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="theme"
                  label="主题模式"
                >
                  <Select>
                    <Option value="light">浅色模式</Option>
                    <Option value="dark">深色模式</Option>
                    <Option value="auto">跟随系统</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="language"
                  label="界面语言"
                >
                  <Select>
                    <Option value="zh-CN">简体中文</Option>
                    <Option value="en-US">English</Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="timezone"
                  label="时区设置"
                >
                  <Select>
                    <Option value="Asia/Shanghai">北京时间 (UTC+8)</Option>
                    <Option value="America/New_York">纽约时间 (UTC-5)</Option>
                    <Option value="Europe/London">伦敦时间 (UTC+0)</Option>
                    <Option value="Asia/Tokyo">东京时间 (UTC+9)</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="autoSave"
                  label="自动保存"
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              name="autoSync"
              label="自动同步"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                保存设置
              </Button>
            </Form.Item>
          </Form>
        </Card>
      ),
    },
    {
      key: 'ai',
      label: 'AI配置',
      icon: <ApiOutlined />,
      children: (
        <Card>
          <Form
            form={aiForm}
            layout="vertical"
            onFinish={handleAISettings}
            initialValues={{
              defaultProvider: 'deepseek',
              maxTokens: 1000,
              temperature: 0.7,
              topP: 1.0,
              frequencyPenalty: 0.0,
              presencePenalty: 0.0,
            }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="defaultProvider"
                  label="默认AI提供商"
                >
                  <Select>
                    <Option value="deepseek">DeepSeek</Option>
                    <Option value="openai">OpenAI</Option>
                    <Option value="ollama">Ollama</Option>
                    <Option value="openrouter">OpenRouter</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="maxTokens"
                  label="最大令牌数"
                >
                  <Input type="number" min={100} max={4000} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="temperature"
                  label="温度 (0.0-2.0)"
                >
                  <Input type="number" min={0} max={2} step={0.1} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="topP"
                  label="Top P (0.0-1.0)"
                >
                  <Input type="number" min={0} max={1} step={0.1} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="frequencyPenalty"
                  label="频率惩罚 (-2.0-2.0)"
                >
                  <Input type="number" min={-2} max={2} step={0.1} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="presencePenalty"
                  label="存在惩罚 (-2.0-2.0)"
                >
                  <Input type="number" min={-2} max={2} step={0.1} />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                保存AI设置
              </Button>
            </Form.Item>
          </Form>
        </Card>
      ),
    },
    {
      key: 'security',
      label: '安全设置',
      icon: <SecurityScanOutlined />,
      children: (
        <Card>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <div>
              <Title level={4}>API密钥管理</Title>
              <Text type="secondary">
                管理您的社交媒体和AI服务API密钥
              </Text>
              <div style={{ marginTop: 16 }}>
                <Button type="primary" icon={<ApiOutlined />}>
                  管理API密钥
                </Button>
              </div>
            </div>

            <Divider />

            <div>
              <Title level={4}>数据安全</Title>
              <Space direction="vertical" size="middle">
                <div>
                  <Text strong>数据加密</Text>
                  <br />
                  <Text type="secondary">所有敏感数据都经过加密存储</Text>
                  <br />
                  <Switch defaultChecked disabled />
                </div>
                <div>
                  <Text strong>自动备份</Text>
                  <br />
                  <Text type="secondary">定期自动备份您的配置和数据</Text>
                  <br />
                  <Switch defaultChecked />
                </div>
                <div>
                  <Text strong>安全日志</Text>
                  <br />
                  <Text type="secondary">记录所有安全相关操作</Text>
                  <br />
                  <Switch defaultChecked />
                </div>
              </Space>
            </div>

            <Divider />

            <div>
              <Title level={4}>隐私设置</Title>
              <Space direction="vertical" size="middle">
                <div>
                  <Text strong>匿名化数据</Text>
                  <br />
                  <Text type="secondary">在分析中使用匿名化数据</Text>
                  <br />
                  <Switch defaultChecked />
                </div>
                <div>
                  <Text strong>数据共享</Text>
                  <br />
                  <Text type="secondary">允许与第三方服务共享匿名数据</Text>
                  <br />
                  <Switch />
                </div>
              </Space>
            </div>
          </Space>
        </Card>
      ),
    },
    {
      key: 'notifications',
      label: '通知设置',
      icon: <NotificationOutlined />,
      children: (
        <Card>
          <Form
            form={notificationForm}
            layout="vertical"
            onFinish={handleNotificationSettings}
            initialValues={{
              emailNotifications: true,
              pushNotifications: true,
              contentPublished: true,
              accountConnected: true,
              errorAlerts: true,
            }}
          >
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <div>
                <Title level={4}>通知方式</Title>
                <Form.Item
                  name="emailNotifications"
                  label="邮件通知"
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
                <Form.Item
                  name="pushNotifications"
                  label="推送通知"
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
              </div>

              <Divider />

              <div>
                <Title level={4}>通知类型</Title>
                <Form.Item
                  name="contentPublished"
                  label="内容发布成功"
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
                <Form.Item
                  name="accountConnected"
                  label="账户连接状态"
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
                <Form.Item
                  name="errorAlerts"
                  label="错误警报"
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
              </div>

              <Form.Item>
                <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                  保存通知设置
                </Button>
              </Form.Item>
            </Space>
          </Form>
        </Card>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>系统设置</Title>
      <Tabs defaultActiveKey="general" items={tabItems} />
    </div>
  );
};

export default Settings;

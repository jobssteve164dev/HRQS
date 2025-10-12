import React, { useState } from 'react';
import {
  Card,
  List,
  Button,
  Avatar,
  Typography,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  message,
  Row,
  Col,
  Divider,
} from 'antd';
import {
  PlusOutlined,
  RobotOutlined,
  EditOutlined,
  DeleteOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setCurrentPersonality } from '../store/slices/aiSlice';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const AIPersonality: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { personalities, currentPersonality } = useSelector((state: RootState) => state.ai);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingPersonality, setEditingPersonality] = useState<any>(null);
  const [form] = Form.useForm();

  const tones = [
    { value: 'formal', label: '正式', description: '专业、严谨的表达方式' },
    { value: 'casual', label: '随意', description: '轻松、自然的交流风格' },
    { value: 'humorous', label: '幽默', description: '风趣、有趣的表达方式' },
    { value: 'professional', label: '专业', description: '权威、专业的行业语调' },
    { value: 'friendly', label: '友好', description: '温暖、亲切的交流风格' },
  ];

  const styles = [
    { value: 'concise', label: '简洁', description: '言简意赅，直击要点' },
    { value: 'detailed', label: '详细', description: '深入分析，详细阐述' },
    { value: 'creative', label: '创意', description: '富有想象力，新颖独特' },
    { value: 'analytical', label: '分析性', description: '逻辑清晰，数据驱动' },
  ];

  const handleCreatePersonality = async (values: any) => {
    try {
      // 模拟创建AI人格
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('AI人格创建成功');
      setIsModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error('AI人格创建失败');
    }
  };

  const handleEditPersonality = (personality: any) => {
    setEditingPersonality(personality);
    form.setFieldsValue(personality);
    setIsModalVisible(true);
  };

  const handleDeletePersonality = (personalityId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个AI人格吗？此操作不可撤销。',
      onOk: () => {
        message.success('AI人格已删除');
      },
    });
  };

  const handleSetActive = (personality: any) => {
    dispatch(setCurrentPersonality(personality));
    message.success(`已激活AI人格: ${personality.name}`);
  };

  return (
    <div>
      <Title level={2}>AI人格管理</Title>
      
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Card
            title="AI人格列表"
            extra={
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditingPersonality(null);
                  form.resetFields();
                  setIsModalVisible(true);
                }}
              >
                创建AI人格
              </Button>
            }
          >
            <List
              itemLayout="horizontal"
              dataSource={personalities}
              renderItem={(personality) => (
                <List.Item
                  actions={[
                    <Button
                      key="edit"
                      icon={<EditOutlined />}
                      size="small"
                      onClick={() => handleEditPersonality(personality)}
                    >
                      编辑
                    </Button>,
                    <Button
                      key="delete"
                      icon={<DeleteOutlined />}
                      size="small"
                      danger
                      onClick={() => handleDeletePersonality(personality.id)}
                    >
                      删除
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        style={{
                          backgroundColor: personality.isActive ? '#52c41a' : '#1890ff',
                        }}
                        icon={<RobotOutlined />}
                      />
                    }
                    title={
                      <Space>
                        <Text strong>{personality.name}</Text>
                        {personality.isActive && <Tag color="green">当前激活</Tag>}
                        {currentPersonality?.id === personality.id && (
                          <Tag color="blue">正在使用</Tag>
                        )}
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size="small">
                        <Text type="secondary">{personality.description}</Text>
                        <Space>
                          <Tag color="purple">语调: {personality.traits.tone}</Tag>
                          <Tag color="cyan">风格: {personality.traits.style}</Tag>
                        </Space>
                        <Space wrap>
                          {personality.traits.interests?.map((interest: string) => (
                            <Tag key={interest}>{interest}</Tag>
                          ))}
                        </Space>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
            
            {personalities.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <RobotOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
                <br />
                <Text type="secondary" style={{ fontSize: 16 }}>
                  暂无AI人格配置
                </Text>
                <br />
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => setIsModalVisible(true)}
                  style={{ marginTop: 16 }}
                >
                  创建第一个AI人格
                </Button>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="当前激活的AI人格">
            {currentPersonality ? (
              <div>
                <Space direction="vertical" size="large" style={{ width: '100%' }}>
                  <div>
                    <Avatar
                      size={64}
                      style={{ backgroundColor: '#52c41a' }}
                      icon={<RobotOutlined />}
                    />
                    <div style={{ marginTop: 16 }}>
                      <Title level={4}>{currentPersonality.name}</Title>
                      <Text type="secondary">{currentPersonality.description}</Text>
                    </div>
                  </div>
                  
                  <Divider />
                  
                  <div>
                    <Text strong>人格特征</Text>
                    <div style={{ marginTop: 8 }}>
                      <Tag color="purple">语调: {currentPersonality.traits.tone}</Tag>
                      <Tag color="cyan">风格: {currentPersonality.traits.style}</Tag>
                    </div>
                  </div>
                  
                  {currentPersonality.traits.interests && currentPersonality.traits.interests.length > 0 && (
                    <div>
                      <Text strong>兴趣领域</Text>
                      <div style={{ marginTop: 8 }}>
                        {currentPersonality.traits.interests.map((interest: string) => (
                          <Tag key={interest}>{interest}</Tag>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {currentPersonality.traits.expertise && currentPersonality.traits.expertise.length > 0 && (
                    <div>
                      <Text strong>专业领域</Text>
                      <div style={{ marginTop: 8 }}>
                        {currentPersonality.traits.expertise.map((expertise: string) => (
                          <Tag key={expertise} color="blue">{expertise}</Tag>
                        ))}
                      </div>
                    </div>
                  )}
                </Space>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Text type="secondary">请选择一个AI人格并激活</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* 创建/编辑AI人格模态框 */}
      <Modal
        title={editingPersonality ? '编辑AI人格' : '创建AI人格'}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={800}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreatePersonality}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="人格名称"
                rules={[{ required: true, message: '请输入人格名称' }]}
              >
                <Input placeholder="例如: 专业分析师" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="tone"
                label="语调风格"
                rules={[{ required: true, message: '请选择语调风格' }]}
              >
                <Select placeholder="选择语调风格">
                  {tones.map(tone => (
                    <Option key={tone.value} value={tone.value}>
                      {tone.label} - {tone.description}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="description"
            label="人格描述"
            rules={[{ required: true, message: '请输入人格描述' }]}
          >
            <TextArea
              rows={3}
              placeholder="描述这个AI人格的特点和用途..."
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="style"
                label="内容风格"
                rules={[{ required: true, message: '请选择内容风格' }]}
              >
                <Select placeholder="选择内容风格">
                  {styles.map(style => (
                    <Option key={style.value} value={style.value}>
                      {style.label} - {style.description}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="interests"
                label="兴趣领域"
              >
                <Select
                  mode="tags"
                  placeholder="输入兴趣领域，按回车添加"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="expertise"
            label="专业领域"
          >
            <Select
              mode="tags"
              placeholder="输入专业领域，按回车添加"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<RobotOutlined />}>
                {editingPersonality ? '更新人格' : '创建人格'}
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

export default AIPersonality;

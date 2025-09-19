import React, { useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  Space,
  Typography,
  Row,
  Col,
  Tag,
  Divider,
  message,
} from 'antd';
import {
  SendOutlined,
  RobotOutlined,
  EditOutlined,
  CopyOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const ContentGenerator: React.FC = () => {
  const [form] = Form.useForm();
  const [generatedContent, setGeneratedContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const platforms = [
    { value: 'twitter', label: 'X (Twitter)', maxLength: 280 },
    { value: 'weibo', label: '微博', maxLength: 140 },
    { value: 'xiaohongshu', label: '小红书', maxLength: 1000 },
    { value: 'facebook', label: 'Facebook', maxLength: 2000 },
  ];

  const handleGenerate = async (values: any) => {
    setIsGenerating(true);
    try {
      // 模拟AI内容生成
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockContent = `基于您的要求"${values.topic}"，我为您生成以下内容：

${values.platform === 'twitter' ? 
  '🚀 今天想和大家分享一些关于' + values.topic + '的思考。在这个快速变化的时代，我们需要保持学习和适应的能力。' :
  values.platform === 'weibo' ?
  '今天想和大家聊聊' + values.topic + '这个话题。在这个信息爆炸的时代，我们需要学会筛选和思考。' :
  '关于' + values.topic + '这个话题，我想分享一些个人的见解。在这个充满挑战的时代，我们需要保持积极的心态和持续学习的能力。'
}

#${values.topic.replace(/\s+/g, '')} #思考 #分享`;

      setGeneratedContent(mockContent);
      message.success('内容生成成功！');
    } catch (error) {
      message.error('内容生成失败，请重试');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyContent = () => {
    navigator.clipboard.writeText(generatedContent);
    message.success('内容已复制到剪贴板');
  };

  const selectedPlatform = Form.useWatch('platform', form);
  const maxLength = platforms.find(p => p.value === selectedPlatform)?.maxLength || 1000;

  return (
    <div>
      <Title level={2}>内容生成</Title>
      
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card title="生成设置" extra={<RobotOutlined />}>
            <Form
              form={form}
              layout="vertical"
              onFinish={handleGenerate}
              initialValues={{
                platform: 'twitter',
                tone: 'casual',
                style: 'concise',
              }}
            >
              <Form.Item
                name="platform"
                label="目标平台"
                rules={[{ required: true, message: '请选择目标平台' }]}
              >
                <Select placeholder="选择发布平台">
                  {platforms.map(platform => (
                    <Option key={platform.value} value={platform.value}>
                      {platform.label} (最多{platform.maxLength}字符)
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="topic"
                label="内容主题"
                rules={[{ required: true, message: '请输入内容主题' }]}
              >
                <Input placeholder="请输入您想要生成的内容主题" />
              </Form.Item>

              <Form.Item
                name="keywords"
                label="关键词"
              >
                <Select
                  mode="tags"
                  placeholder="输入关键词，按回车添加"
                  style={{ width: '100%' }}
                />
              </Form.Item>

              <Form.Item
                name="tone"
                label="语调风格"
              >
                <Select>
                  <Option value="formal">正式</Option>
                  <Option value="casual">随意</Option>
                  <Option value="humorous">幽默</Option>
                  <Option value="professional">专业</Option>
                  <Option value="friendly">友好</Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="style"
                label="内容风格"
              >
                <Select>
                  <Option value="concise">简洁</Option>
                  <Option value="detailed">详细</Option>
                  <Option value="creative">创意</Option>
                  <Option value="analytical">分析性</Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="additionalInfo"
                label="补充信息"
              >
                <TextArea
                  rows={3}
                  placeholder="提供更多背景信息或特殊要求..."
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SendOutlined />}
                  loading={isGenerating}
                  block
                >
                  {isGenerating ? '生成中...' : '生成内容'}
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title="生成结果"
            extra={
              <Space>
                <Text type="secondary">
                  {generatedContent.length}/{maxLength} 字符
                </Text>
                {generatedContent && (
                  <Button
                    icon={<CopyOutlined />}
                    onClick={handleCopyContent}
                    size="small"
                  >
                    复制
                  </Button>
                )}
              </Space>
            }
          >
            {generatedContent ? (
              <div>
                <div
                  style={{
                    minHeight: 200,
                    padding: 16,
                    border: '1px solid #d9d9d9',
                    borderRadius: 6,
                    backgroundColor: '#fafafa',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {generatedContent}
                </div>
                
                <Divider />
                
                <Space wrap>
                  <Tag color="blue">字数: {generatedContent.length}</Tag>
                  <Tag color="green">平台: {platforms.find(p => p.value === selectedPlatform)?.label}</Tag>
                  <Tag color="orange">状态: 已生成</Tag>
                </Space>
                
                <div style={{ marginTop: 16 }}>
                  <Space>
                    <Button type="primary" icon={<EditOutlined />}>
                      编辑内容
                    </Button>
                    <Button>
                      保存草稿
                    </Button>
                    <Button type="primary" ghost>
                      立即发布
                    </Button>
                  </Space>
                </div>
              </div>
            ) : (
              <div
                style={{
                  minHeight: 200,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#999',
                  fontSize: 16,
                }}
              >
                请填写左侧表单并点击"生成内容"按钮
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ContentGenerator;

import React, { useState, useEffect } from 'react';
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
  Spin,
} from 'antd';
import {
  SendOutlined,
  RobotOutlined,
  EditOutlined,
  CopyOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { contentApi, GenerateContentResponse } from '../services/contentApi';
import { aiApi } from '../services/aiApi';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const ContentGenerator: React.FC = () => {
  const [form] = Form.useForm();
  const [generatedContent, setGeneratedContent] = useState('');
  const [generatedMetadata, setGeneratedMetadata] = useState<GenerateContentResponse['metadata'] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { personalities } = useSelector((state: RootState) => state.ai);

  const platforms = [
    { value: 'twitter', label: 'X (Twitter)', maxLength: 280 },
    { value: 'weibo', label: '微博', maxLength: 140 },
    { value: 'xiaohongshu', label: '小红书', maxLength: 1000 },
    { value: 'facebook', label: 'Facebook', maxLength: 2000 },
  ];

  useEffect(() => {
    // 加载AI人格列表
    const loadPersonalities = async () => {
      try {
        await aiApi.getPersonalities();
      } catch (error) {
        console.error('加载AI人格列表失败:', error);
      }
    };
    loadPersonalities();
  }, []);

  const handleGenerate = async (values: any) => {
    // 数据来源: POST /api/content/generate (后端AI服务)
    // 数据流: ContentGenerator -> contentApi.generateContent -> /api/content/generate -> LLMService -> AI模型
    setIsGenerating(true);
    try {
      const response = await contentApi.generateContent({
        topic: values.topic,
        platform: values.platform,
        tone: values.tone,
        style: values.style,
        keywords: values.keywords || [],
        additionalInfo: values.additionalInfo,
        aiPersonalityId: values.aiPersonalityId,
      });

      setGeneratedContent(response.content);
      setGeneratedMetadata(response.metadata);
      message.success('内容生成成功！');
    } catch (error: any) {
      console.error('内容生成失败:', error);
      message.error(error.message || '内容生成失败，请检查后端AI服务是否正常运行');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    // 数据来源: POST /api/content (后端内容服务)
    // 数据流: ContentGenerator -> contentApi.createContent -> /api/content -> ContentController -> MongoDB
    if (!generatedContent) {
      message.warning('请先生成内容');
      return;
    }

    setIsSaving(true);
    try {
      const values = form.getFieldsValue();
      await contentApi.createContent({
        title: `${values.topic} - ${values.platform}`,
        content: generatedContent,
        type: 'text',
        status: 'draft',
        platforms: [values.platform],
        tags: values.keywords || [],
      });
      message.success('内容已保存为草稿');
    } catch (error: any) {
      console.error('保存草稿失败:', error);
      message.error(error.message || '保存失败');
    } finally {
      setIsSaving(false);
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
                name="aiPersonalityId"
                label="AI人格"
                tooltip="选择用于生成内容的AI人格特征"
              >
                <Select placeholder="选择AI人格（可选）" allowClear>
                  {personalities.map(personality => (
                    <Option key={personality.id} value={personality.id}>
                      {personality.name} - {personality.description}
                    </Option>
                  ))}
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
                  size="large"
                >
                  {isGenerating ? '正在调用AI生成...' : '生成内容'}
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
                {generatedContent && (
                  <>
                    <Text type="secondary">
                      {generatedContent.length}/{maxLength} 字符
                    </Text>
                    <Button
                      icon={<CopyOutlined />}
                      onClick={handleCopyContent}
                      size="small"
                    >
                      复制
                    </Button>
                  </>
                )}
              </Space>
            }
          >
            {isGenerating ? (
              <div style={{ textAlign: 'center', padding: '100px 0' }}>
                <Spin size="large" tip="AI正在生成内容，请稍候..." />
              </div>
            ) : generatedContent ? (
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
                  {generatedMetadata && (
                    <>
                      <Tag color="purple">语调: {generatedMetadata.tone}</Tag>
                      <Tag color="orange">风格: {generatedMetadata.style}</Tag>
                    </>
                  )}
                </Space>
                
                <div style={{ marginTop: 16 }}>
                  <Space>
                    <Button 
                      icon={<SaveOutlined />}
                      onClick={handleSaveDraft}
                      loading={isSaving}
                    >
                      保存草稿
                    </Button>
                    <Button type="primary" ghost disabled>
                      立即发布 (开发中)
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
                <Space direction="vertical" align="center">
                  <RobotOutlined style={{ fontSize: 48 }} />
                  <Text type="secondary">请填写左侧表单并点击"生成内容"按钮</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    确保后端AI服务已启动并配置了LLM提供商
                  </Text>
                </Space>
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ContentGenerator;

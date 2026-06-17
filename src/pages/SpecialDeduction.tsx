import { Card, Typography, Tag, Space } from 'antd';

const { Title, Paragraph } = Typography;

export default function SpecialDeduction() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">专项扣除管理</Title>
          <Paragraph type="secondary" className="!mb-0">
            员工个税专项附加扣除申报管理，包含子女教育、住房租金、赡养老人等6项扣除
          </Paragraph>
        </div>
        <Space>
          <Tag color="blue">待审核 8</Tag>
          <Tag color="green">已通过 156</Tag>
          <Tag color="red">已拒绝 3</Tag>
        </Space>
      </div>
      <Card className="!rounded-xl !shadow-card">
        <div className="h-96 flex items-center justify-center text-neutral-400">
          <div className="text-center">
            <div className="text-6xl mb-3">📝</div>
            <div className="text-lg font-medium">专项扣除申报列表</div>
            <div className="text-sm mt-1">待实现：申报表单、审核流程、附件上传</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

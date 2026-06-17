import { Card, Typography, Tag, Space } from 'antd';

const { Title, Paragraph } = Typography;

export default function PayrollList() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">薪酬核算</Title>
          <Paragraph type="secondary" className="!mb-0">
            创建薪酬核算批次，一键计算员工工资，包含考勤、社保、个税等复杂计算逻辑
          </Paragraph>
        </div>
        <Space>
          <Tag color="default">草稿 1</Tag>
          <Tag color="blue">计算中 0</Tag>
          <Tag color="orange">待复核 1</Tag>
          <Tag color="green">已发放 12</Tag>
        </Space>
      </div>
      <Card className="!rounded-xl !shadow-card">
        <div className="h-96 flex items-center justify-center text-neutral-400">
          <div className="text-center">
            <div className="text-6xl mb-3">🧮</div>
            <div className="text-lg font-medium">薪酬核算批次列表</div>
            <div className="text-sm mt-1">待实现：创建批次、执行计算、查看明细</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

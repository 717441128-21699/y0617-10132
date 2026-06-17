import { Card, Typography, Tag, Space } from 'antd';

const { Title, Paragraph } = Typography;

export default function PayrollReview() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">工资复核</Title>
          <Paragraph type="secondary" className="!mb-0">
            对已计算的薪酬批次进行复核审批，确保数据准确后锁定发放
          </Paragraph>
        </div>
        <Space>
          <Tag color="orange">待复核 1 批次</Tag>
          <Tag color="green">本月已复核 1</Tag>
        </Space>
      </div>
      <Card className="!rounded-xl !shadow-card">
        <div className="h-96 flex items-center justify-center text-neutral-400">
          <div className="text-center">
            <div className="text-6xl mb-3">✅</div>
            <div className="text-lg font-medium">薪酬复核工作台</div>
            <div className="text-sm mt-1">待实现：逐条核对、批量通过、差异高亮</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

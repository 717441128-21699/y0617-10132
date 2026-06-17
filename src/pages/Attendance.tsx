import { Card, Typography, Tag, Space } from 'antd';

const { Title, Paragraph } = Typography;

export default function Attendance() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">考勤管理</Title>
          <Paragraph type="secondary" className="!mb-0">
            管理员工出勤记录，支持导入Excel、异常处理与考勤汇总
          </Paragraph>
        </div>
        <Space>
          <Tag color="success">全勤 212</Tag>
          <Tag color="warning">异常 18</Tag>
          <Tag color="default">待处理 12</Tag>
        </Space>
      </div>
      <Card className="!rounded-xl !shadow-card">
        <div className="h-96 flex items-center justify-center text-neutral-400">
          <div className="text-center">
            <div className="text-6xl mb-3">📅</div>
            <div className="text-lg font-medium">考勤记录列表</div>
            <div className="text-sm mt-1">待实现：导入、导出、异常标记、审批流</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

import { Card, Typography, Tag, Space } from 'antd';

const { Title, Paragraph } = Typography;

export default function EmployeeList() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">员工档案管理</Title>
          <Paragraph type="secondary" className="!mb-0">
            维护企业员工基础信息、薪资档案与岗位信息
          </Paragraph>
        </div>
        <Space>
          <Tag color="blue">在职 245</Tag>
          <Tag color="orange">试用期 8</Tag>
          <Tag color="default">离职 3</Tag>
        </Space>
      </div>
      <Card className="!rounded-xl !shadow-card">
        <div className="h-96 flex items-center justify-center text-neutral-400">
          <div className="text-center">
            <div className="text-6xl mb-3">📋</div>
            <div className="text-lg font-medium">员工档案列表</div>
            <div className="text-sm mt-1">待实现：搜索、筛选、分页、表格</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

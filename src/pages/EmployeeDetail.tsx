import { Card, Typography, Button, Descriptions, Tag } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Title, Paragraph } = Typography;

export default function EmployeeDetail() {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="space-y-6">
      <div>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/employees')}
          className="!mb-2 -ml-3"
        >
          返回员工列表
        </Button>
        <Title level={3} className="!mb-1">员工详情</Title>
        <Paragraph type="secondary" className="!mb-0">
          员工ID：{id || '-'}
        </Paragraph>
      </div>

      <Card className="!rounded-xl !shadow-card">
        <Descriptions title="基础信息" bordered column={2} size="middle">
          <Descriptions.Item label="工号">EMP001</Descriptions.Item>
          <Descriptions.Item label="姓名">王磊</Descriptions.Item>
          <Descriptions.Item label="部门">技术部</Descriptions.Item>
          <Descriptions.Item label="岗位">高级工程师</Descriptions.Item>
          <Descriptions.Item label="入职日期">2022-03-15</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color="green">在职</Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card className="!rounded-xl !shadow-card">
        <Descriptions title="薪资信息" bordered column={2} size="middle">
          <Descriptions.Item label="基本工资">¥ 18,000.00</Descriptions.Item>
          <Descriptions.Item label="岗位津贴">¥ 2,000.00</Descriptions.Item>
          <Descriptions.Item label="社保基数">¥ 22,000.00</Descriptions.Item>
          <Descriptions.Item label="公积金基数">¥ 22,000.00</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}

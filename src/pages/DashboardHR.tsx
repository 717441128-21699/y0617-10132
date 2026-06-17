import { Card, Col, Row, Statistic, Typography, Divider } from 'antd';
import {
  TeamOutlined,
  CalendarOutlined,
  WalletOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  BankOutlined,
} from '@ant-design/icons';

const { Title, Paragraph } = Typography;

export default function DashboardHR() {
  return (
    <div className="space-y-6">
      <div className="mb-2">
        <Title level={3} className="!mb-1">HR 工作台</Title>
        <Paragraph type="secondary" className="!mb-0">
          欢迎回来，以下是今日工作概览
        </Paragraph>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={8}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title="在职员工"
              value={256}
              prefix={<TeamOutlined className="text-primary-500" />}
              valueStyle={{ color: '#1e3a5f' }}
              suffix={<span className="text-sm text-neutral-500 ml-2">人</span>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title="本月考勤待审"
              value={12}
              prefix={<CalendarOutlined className="text-accent-600" />}
              valueStyle={{ color: '#b08c47' }}
              suffix={<span className="text-sm text-neutral-500 ml-2">条</span>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title="本月薪酬总额"
              value={1856400}
              precision={2}
              prefix={<WalletOutlined className="text-success-600" />}
              valueStyle={{ color: '#1f8b4d' }}
              formatter={(val) => `¥ ${Number(val).toLocaleString()}`}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title="工资待复核"
              value={23}
              prefix={<CheckCircleOutlined className="text-primary-500" />}
              valueStyle={{ color: '#1e3a5f' }}
              suffix={<span className="text-sm text-neutral-500 ml-2">人</span>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title="专项扣除申报"
              value={8}
              prefix={<FileTextOutlined className="text-accent-600" />}
              valueStyle={{ color: '#b08c47' }}
              suffix={<span className="text-sm text-neutral-500 ml-2">待审核</span>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title="银行代发批次"
              value={3}
              prefix={<BankOutlined className="text-success-600" />}
              valueStyle={{ color: '#1f8b4d' }}
              suffix={<span className="text-sm text-neutral-500 ml-2">本月</span>}
            />
          </Card>
        </Col>
      </Row>

      <Divider className="!my-4" />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="快捷操作" className="!rounded-xl !shadow-card">
            <Row gutter={[12, 12]}>
              <Col span={12}>
                <Card
                  hoverable
                  className="text-center cursor-pointer !rounded-lg border-primary-100"
                >
                  <Calculator style={{ fontSize: 32, color: '#1e3a5f' }} />
                  <div className="mt-2 font-medium text-neutral-700">发起薪酬核算</div>
                </Card>
              </Col>
              <Col span={12}>
                <Card hoverable className="text-center cursor-pointer !rounded-lg">
                  <TeamOutlined style={{ fontSize: 32, color: '#335c90' }} />
                  <div className="mt-2 font-medium text-neutral-700">员工档案管理</div>
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="待办提醒" className="!rounded-xl !shadow-card">
            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-between p-2 rounded-lg bg-primary-50/50">
                <div>
                  <div className="font-medium text-neutral-800">考勤异常处理</div>
                  <div className="text-xs text-neutral-500 mt-0.5">5月员工考勤</div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700">
                  5条
                </span>
              </div>
              <div className="flex items-start justify-between p-2 rounded-lg bg-accent-50/50">
                <div>
                  <div className="font-medium text-neutral-800">专项扣除审核</div>
                  <div className="text-xs text-neutral-500 mt-0.5">张XX住房租金</div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent-100 text-accent-700">
                  待处理
                </span>
              </div>
              <div className="flex items-start justify-between p-2 rounded-lg bg-success-50/50">
                <div>
                  <div className="font-medium text-neutral-800">工资复核</div>
                  <div className="text-xs text-neutral-500 mt-0.5">5月薪酬批次</div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-success-100 text-success-700">
                  23人
                </span>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

function Calculator(props: { style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="64 64 896 896"
      width="1em"
      height="1em"
      fill="currentColor"
      style={props.style}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M839.2 150.4c24.8 0 44.8 20 44.8 44.8v634.4c0 24.8-20 44.8-44.8 44.8H184.8c-24.8 0-44.8-20-44.8-44.8V195.2c0-24.8 20-44.8 44.8-44.8h654.4m0-44.8H184.8C132.6 105.6 88 150.2 88 202.4v627.2c0 52.2 44.6 96.8 96.8 96.8h654.4c52.2 0 96.8-44.6 96.8-96.8V202.4c0-52.2-44.6-96.8-96.8-96.8zM288 288h384v64H288zm0 128h128v64H288zm160 0h128v64H448zm-160 128h128v64H288zm160 0h128v64H448zm0 128H288v64h160zm64-256h128v128H512z" />
    </svg>
  );
}

import { Card, Col, Row, Statistic, Typography, Divider } from 'antd';
import {
  WalletOutlined,
  BankOutlined,
  FileSearchOutlined,
  BarChartOutlined,
} from '@ant-design/icons';

const { Title, Paragraph } = Typography;

export default function DashboardFinance() {
  return (
    <div className="space-y-6">
      <div className="mb-2">
        <Title level={3} className="!mb-1">财务工作台</Title>
        <Paragraph type="secondary" className="!mb-0">
          欢迎回来，查看财务数据概览
        </Paragraph>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={12}>
          <Card className="!rounded-xl !shadow-card">
            <Statistic
              title="本月薪酬总额"
              value={1856400}
              precision={2}
              prefix={<WalletOutlined className="text-primary-500" />}
              valueStyle={{ color: '#1e3a5f' }}
              formatter={(val) => `¥ ${Number(val).toLocaleString()}`}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={12}>
          <Card className="!rounded-xl !shadow-card">
            <Statistic
              title="已完成代发"
              value={1568900}
              precision={2}
              prefix={<BankOutlined className="text-success-600" />}
              valueStyle={{ color: '#1f8b4d' }}
              formatter={(val) => `¥ ${Number(val).toLocaleString()}`}
            />
          </Card>
        </Col>
      </Row>

      <Divider className="!my-4" />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="代发进度" className="!rounded-xl !shadow-card">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-neutral-600">工商银行代发</span>
                  <span className="font-medium text-neutral-800">856,400 元 (120人)</span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-primary" style={{ width: '90%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-neutral-600">建设银行代发</span>
                  <span className="font-medium text-neutral-800">712,500 元 (98人)</span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-primary" style={{ width: '75%' }} />
                </div>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="税费统计" className="!rounded-xl !shadow-card">
            <Row gutter={[12, 12]}>
              <Col span={12}>
                <div className="p-4 rounded-xl bg-primary-50 text-center">
                  <FileSearchOutlined className="text-3xl text-primary-600" />
                  <div className="mt-2 text-sm text-neutral-600">个人所得税</div>
                  <div className="mt-1 text-xl font-bold text-primary-700">¥128,560</div>
                </div>
              </Col>
              <Col span={12}>
                <div className="p-4 rounded-xl bg-accent-50 text-center">
                  <BarChartOutlined className="text-3xl text-accent-600" />
                  <div className="mt-2 text-sm text-neutral-600">社保公积金</div>
                  <div className="mt-1 text-xl font-bold text-accent-700">¥456,230</div>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

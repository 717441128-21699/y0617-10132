import { Card, Col, Row, Statistic, Typography, Divider } from 'antd';
import {
  FileSearchOutlined,
  CalendarOutlined,
  WalletOutlined,
  FormOutlined,
} from '@ant-design/icons';

const { Title, Paragraph } = Typography;

export default function DashboardEmployee() {
  return (
    <div className="space-y-6">
      <div className="mb-2">
        <Title level={3} className="!mb-1">员工工作台</Title>
        <Paragraph type="secondary" className="!mb-0">
          你好，欢迎查看你的个人信息
        </Paragraph>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={12}>
          <Card className="!rounded-xl !shadow-card">
            <Statistic
              title="本月实发工资"
              value={18600}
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
              title="本月出勤天数"
              value={22}
              prefix={<CalendarOutlined className="text-success-600" />}
              valueStyle={{ color: '#1f8b4d' }}
              suffix={<span className="text-sm text-neutral-500 ml-2">天</span>}
            />
          </Card>
        </Col>
      </Row>

      <Divider className="!my-4" />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="快捷入口" className="!rounded-xl !shadow-card">
            <Row gutter={[12, 12]}>
              <Col span={12}>
                <Card hoverable className="text-center cursor-pointer !rounded-lg">
                  <FileSearchOutlined style={{ fontSize: 32, color: '#1e3a5f' }} />
                  <div className="mt-2 font-medium text-neutral-700">我的工资条</div>
                </Card>
              </Col>
              <Col span={12}>
                <Card hoverable className="text-center cursor-pointer !rounded-lg">
                  <FormOutlined style={{ fontSize: 32, color: '#b08c47' }} />
                  <div className="mt-2 font-medium text-neutral-700">专项扣除申报</div>
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="最近通知" className="!rounded-xl !shadow-card">
            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg bg-primary-50/60">
                <div className="font-medium text-neutral-800">5月工资条已发放</div>
                <div className="text-xs text-neutral-500 mt-1">请及时查收并确认，如有疑问请联系HR</div>
              </div>
              <div className="p-3 rounded-lg bg-accent-50/60">
                <div className="font-medium text-neutral-800">专项扣除年度确认</div>
                <div className="text-xs text-neutral-500 mt-1">请在6月30日前完成确认</div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

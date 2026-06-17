import { useNavigate } from 'react-router-dom';
import { Card, Row, Col, Typography, Button, Space } from 'antd';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  ArrowRight,
} from 'lucide-react';

const { Title, Text, Paragraph } = Typography;

export default function Home() {
  const navigate = useNavigate();

  const modules = [
    {
      icon: <LayoutDashboard size={36} className="text-primary-600" />,
      title: 'HR工作台',
      desc: '数据概览、核算进度、待办事项、快捷操作一站式管理',
      gradient: 'from-blue-50 to-indigo-50',
      border: 'border-blue-100',
      action: () => navigate('/dashboard/hr'),
      tag: '仪表盘',
    },
    {
      icon: <Users size={36} className="text-emerald-600" />,
      title: '员工档案',
      desc: '员工信息管理、职级薪酬、档案导出全流程处理',
      gradient: 'from-emerald-50 to-teal-50',
      border: 'border-emerald-100',
      action: () => navigate('/employees'),
      tag: '员工管理',
    },
    {
      icon: <FileSpreadsheet size={36} className="text-violet-600" />,
      title: '考勤管理',
      desc: '月度考勤录入、Excel批量导入、异常考勤扣款计算',
      gradient: 'from-violet-50 to-purple-50',
      border: 'border-violet-100',
      action: () => navigate('/attendance'),
      tag: '考勤薪资',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-neutral-50 to-accent-50/50 p-6 lg:p-12">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 pt-12">
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-white shadow-sm border border-primary-100 text-primary-700 text-xs font-medium mb-6">
            <span className="mr-2">🚀</span>
            企业级薪酬核算管理系统
          </div>
          <Title level={1} className="!text-[#1e3a5f] !font-bold !text-4xl lg:!text-5xl !mb-4">
            薪酬核算管理系统
          </Title>
          <Paragraph className="!text-neutral-500 !text-lg !max-w-2xl !mx-auto">
            覆盖员工档案、考勤管理、薪酬核算、银行代发、税务申报全流程
            <br />
            高效、安全、合规的一站式 HR 薪酬解决方案
          </Paragraph>
        </div>

        <Row gutter={[24, 24]} className="mb-16">
          {modules.map((m, i) => (
            <Col xs={24} md={8} key={i}>
              <Card
                className={`h-full border ${m.border} bg-gradient-to-br ${m.gradient} hover:shadow-card-hover transition-all duration-300 cursor-pointer hover:-translate-y-1`}
                styles={{ body: { padding: 28 } }}
                onClick={m.action}
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="p-3 rounded-2xl bg-white shadow-sm">
                    {m.icon}
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-neutral-500 shadow-sm">
                    {m.tag}
                  </span>
                </div>
                <Title level={4} className="!text-[#1e3a5f] !m-0 !mb-2 !font-bold">
                  {m.title}
                </Title>
                <Paragraph className="!text-neutral-500 !text-sm !mb-6 !leading-relaxed">
                  {m.desc}
                </Paragraph>
                <Button
                  type="primary"
                  ghost
                  icon={<ArrowRight size={14} />}
                  onClick={(e) => {
                    e.stopPropagation();
                    m.action();
                  }}
                  className="!bg-white/80"
                >
                  进入模块
                </Button>
              </Card>
            </Col>
          ))}
        </Row>

        <Row gutter={[24, 24]} justify="center">
          <Col xs={24} md={18}>
            <Card className="bg-white/60 backdrop-blur-sm border border-white shadow-card border-0">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { num: '200+', label: '企业服务' },
                  { num: '50万+', label: '员工档案' },
                  { num: '99.9%', label: '计算准确率' },
                  { num: '7×24', label: '技术支持' },
                ].map((s, i) => (
                  <div key={i} className="text-center">
                    <div className="text-3xl lg:text-4xl font-bold text-[#1e3a5f] mb-1">{s.num}</div>
                    <div className="text-xs text-neutral-500 font-medium">{s.label}</div>
                  </div>
                ))}
              </div>
            </Card>
          </Col>
        </Row>

        <div className="text-center mt-12">
          <Space>
            <Button
              type="primary"
              size="large"
              icon={<LayoutDashboard size={16} />}
              onClick={() => navigate('/dashboard/hr')}
              className="!bg-primary-600 hover:!bg-primary-500 !h-11 !px-8"
            >
              立即进入工作台
            </Button>
          </Space>
        </div>
      </div>
    </div>
  );
}

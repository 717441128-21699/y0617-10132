import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Tabs,
  Form,
  Input,
  Button,
  Checkbox,
  Divider,
  message,
  Typography,
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  BankOutlined,
  TeamOutlined,
  EyeInvisibleOutlined,
  EyeTwoTone,
  SearchOutlined,
} from '@ant-design/icons';
import { useAppStore } from '@/store';
import type { UserRole } from '@/types';

const { Title, Text, Paragraph } = Typography;

interface LoginFormValues {
  employeeId: string;
  password: string;
  remember?: boolean;
}

interface QuickCheckValues {
  employeeId: string;
  lastFourDigits: string;
}

function GeometryDecoration(): ReactNode {
  return (
    <>
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
      <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full bg-accent-500/10 blur-3xl" />
      <svg className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.1)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <polygon points="100,100 200,50 250,180" fill="url(#grad1)" />
        <polygon points="600,200 700,150 750,320 650,350" fill="url(#grad1)" />
        <polygon points="150,600 280,550 300,700 180,720" fill="url(#grad1)" />
        <circle cx="680" cy="580" r="60" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
        <circle cx="680" cy="580" r="90" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect x="400" y="80" width="100" height="100" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" transform="rotate(30 450 130)" />
      </svg>
      <div className="absolute bottom-8 left-8 text-white/30 text-xs font-mono">
        © {new Date().getFullYear()} 企业薪酬核算系统 v1.0.0
      </div>
    </>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>('hr');
  const [loading, setLoading] = useState<Record<string, boolean>>({
    hr: false,
    finance: false,
    employee: false,
    quick: false,
  });
  const login = useAppStore((s) => s.login);

  const getRoleForTab = (tab: string): UserRole => {
    switch (tab) {
      case 'hr':
        return 'hr';
      case 'finance':
        return 'finance';
      case 'employee':
        return 'employee';
      default:
        return 'admin';
    }
  };

  const getDashboardPath = (role: UserRole): string => {
    switch (role) {
      case 'hr':
      case 'admin':
        return '/dashboard/hr';
      case 'finance':
        return '/dashboard/finance';
      case 'employee':
        return '/dashboard/employee';
      default:
        return '/dashboard/hr';
    }
  };

  const handleLogin = async (tabKey: string, values: LoginFormValues) => {
    setLoading((prev) => ({ ...prev, [tabKey]: true }));
    try {
      const role = getRoleForTab(tabKey);
      const result = await login(values.employeeId, values.password, role);
      const success = typeof result === 'boolean' ? result : result?.success;
      const msg = typeof result === 'boolean' ? '' : result?.message;
      if (success) {
        message.success(msg || '登录成功，正在跳转...');
        setTimeout(() => navigate(getDashboardPath(role)), 400);
      } else {
        message.error(msg || '工号或密码错误，请重试');
      }
    } finally {
      setLoading((prev) => ({ ...prev, [tabKey]: false }));
    }
  };

  const handleQuickCheck = async (values: QuickCheckValues) => {
    if (values.lastFourDigits.length !== 4) {
      message.warning('请输入工号后四位');
      return;
    }
    setLoading((prev) => ({ ...prev, quick: true }));
    try {
      await new Promise((r) => setTimeout(r, 600));
      message.success('验证通过，正在跳转工资条查询...');
      setTimeout(() => navigate(`/payslip/quick?emp=${values.employeeId}`), 400);
    } finally {
      setLoading((prev) => ({ ...prev, quick: false }));
    }
  };

  const renderLoginForm = (tabKey: string) => {
    const [form] = Form.useForm<LoginFormValues>();
    return (
      <Form
        form={form}
        layout="vertical"
        size="large"
        onFinish={(v) => handleLogin(tabKey, v)}
        initialValues={{ remember: true }}
        requiredMark={false}
        className="pt-2"
      >
        <Form.Item
          label="工号"
          name="employeeId"
          rules={[
            { required: true, message: '请输入工号' },
            { min: 3, message: '工号至少3位' },
          ]}
        >
          <Input
            prefix={<UserOutlined className="text-primary-400" />}
            placeholder="请输入工号"
            autoComplete="username"
            className="h-11"
          />
        </Form.Item>
        <Form.Item
          label="密码"
          name="password"
          rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码至少6位' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined className="text-primary-400" />}
            placeholder="请输入密码"
            autoComplete="current-password"
            iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
            className="h-11"
          />
        </Form.Item>
        <div className="flex items-center justify-between mb-6">
          <Form.Item name="remember" valuePropName="checked" noStyle>
            <Checkbox className="text-sm text-neutral-600">记住密码</Checkbox>
          </Form.Item>
          <a className="text-sm text-primary-600 hover:text-primary-700">忘记密码？</a>
        </div>
        <Form.Item className="mb-0">
          <Button
            type="primary"
            htmlType="submit"
            block
            loading={loading[tabKey]}
            size="large"
            className="h-12 font-medium text-base"
          >
            登录系统
          </Button>
        </Form.Item>
      </Form>
    );
  };

  const [quickForm] = Form.useForm<QuickCheckValues>();

  const tabItems = [
    {
      key: 'hr',
      label: (
        <span className="flex items-center gap-2 py-1">
          <TeamOutlined /> HR / 管理员
        </span>
      ),
      children: renderLoginForm('hr'),
    },
    {
      key: 'finance',
      label: (
        <span className="flex items-center gap-2 py-1">
          <BankOutlined /> 财务登录
        </span>
      ),
      children: renderLoginForm('finance'),
    },
    {
      key: 'employee',
      label: (
        <span className="flex items-center gap-2 py-1">
          <UserOutlined /> 员工登录
        </span>
      ),
      children: renderLoginForm('employee'),
    },
  ];

  return (
    <div className="min-h-screen w-full flex bg-neutral-50">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-primary items-center justify-center px-16">
        <GeometryDecoration />
        <div className="relative z-10 max-w-xl text-white">
          <div className="mb-8 flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/20">
              <BankOutlined className="text-3xl text-accent-300" />
            </div>
            <div>
              <div className="text-sm font-medium text-white/60 tracking-wider">PAYROLL SYSTEM</div>
              <div className="text-xl font-bold">企业薪酬管理平台</div>
            </div>
          </div>
          <Title level={1} className="!text-white !mb-6 !leading-tight" style={{ fontSize: 42 }}>
            企业薪酬核算
            <br />
            与工资条发放系统
          </Title>
          <Paragraph className="!text-white/80 !text-lg !mb-12 leading-relaxed">
            为企业提供全流程薪酬管理解决方案，覆盖考勤核算、专项扣除、薪酬计算、银行代发、成本分析等核心场景，助力企业HR数字化转型。
          </Paragraph>
          <div className="grid grid-cols-3 gap-6">
            {[
              { icon: '🔒', title: '安全', desc: '数据加密存储' },
              { icon: '💼', title: '专业', desc: '合规税保计算' },
              { icon: '⚡', title: '高效', desc: '一键批量发放' },
            ].map((item) => (
              <div
                key={item.title}
                className="p-5 rounded-2xl bg-white/10 backdrop-blur border border-white/15 hover:bg-white/15 transition-all duration-300"
              >
                <div className="text-3xl mb-3">{item.icon}</div>
                <div className="text-white font-semibold text-lg mb-1">{item.title}</div>
                <div className="text-white/60 text-sm">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-16">
        <div className="w-full max-w-md space-y-6 animate-fade-in-up">
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center">
                <BankOutlined className="text-2xl text-accent-300" />
              </div>
              <span className="text-xl font-bold text-primary-700">薪酬管理平台</span>
            </div>
          </div>

          <Card
            variant="borderless"
            className="!shadow-deep !rounded-3xl overflow-hidden backdrop-blur-sm"
            style={{
              background: 'rgba(255,255,255,0.85)',
              border: '1px solid rgba(30,58,95,0.08)',
            }}
            styles={{ body: { padding: 32 } }}
          >
            <div className="mb-6">
              <Title level={3} className="!mb-1 !text-primary-800">
                账户登录
              </Title>
              <Text type="secondary">请选择角色并输入账号信息</Text>
            </div>

            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={tabItems}
              className="ant-tabs-primary"
              size="large"
            />
          </Card>

          <Card
            variant="borderless"
            className="!shadow-card !rounded-2xl hover:!shadow-card-hover transition-shadow"
            styles={{ body: { padding: 24 } }}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-accent-500/10 flex items-center justify-center flex-shrink-0">
                <SearchOutlined className="text-accent-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-neutral-800">员工快速查询工资条</div>
                <div className="text-sm text-neutral-500 mt-0.5">无需登录，使用工号快速查看</div>
              </div>
            </div>
            <Form
              form={quickForm}
              layout="inline"
              size="large"
              onFinish={handleQuickCheck}
              className="!space-y-0"
              requiredMark={false}
            >
              <div className="flex flex-col sm:flex-row gap-3">
                <Form.Item
                  name="employeeId"
                  rules={[{ required: true, message: '请输入工号' }]}
                  className="!mb-0 flex-1 !min-w-0"
                >
                  <Input
                    prefix={<UserOutlined className="text-neutral-400" />}
                    placeholder="请输入工号"
                  />
                </Form.Item>
                <Form.Item
                  name="lastFourDigits"
                  rules={[
                    { required: true, message: '后四位必填' },
                    { len: 4, message: '请输入4位数字' },
                  ]}
                  className="!mb-0 flex-1 !min-w-0"
                >
                  <Input
                    prefix={<LockOutlined className="text-neutral-400" />}
                    placeholder="工号后四位"
                    maxLength={4}
                  />
                </Form.Item>
                <Button
                  type="primary"
                  ghost
                  htmlType="submit"
                  loading={loading.quick}
                  className="!h-[40px] flex-shrink-0 !border-primary-600 !text-primary-600 hover:!bg-primary-50"
                >
                  立即查询
                </Button>
              </div>
            </Form>
          </Card>

          <Divider className="!my-2" plain>
            <Text type="secondary" className="text-xs">
              演示账号
            </Text>
          </Divider>
          <div className="grid grid-cols-3 gap-2 text-center text-xs text-neutral-500">
            <div className="p-3 rounded-lg bg-neutral-100/60">
              <div className="font-semibold text-primary-700 mb-1">HR 登录</div>
              HR001 / 123456
            </div>
            <div className="p-3 rounded-lg bg-neutral-100/60">
              <div className="font-semibold text-primary-700 mb-1">财务登录</div>
              FIN001 / 123456
            </div>
            <div className="p-3 rounded-lg bg-neutral-100/60">
              <div className="font-semibold text-primary-700 mb-1">员工登录</div>
              EMP001 / 123456
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

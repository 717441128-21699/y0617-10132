import { useMemo } from 'react';
import { Outlet, useNavigate, useLocation, NavLink } from 'react-router-dom';
import {
  Layout,
  Menu,
  Breadcrumb,
  Dropdown,
  Avatar,
  Badge,
  Button,
  Select,
  Tooltip,
  Space,
  Typography,
} from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  CalendarOutlined,
  FileTextOutlined,
  CalculatorOutlined,
  CheckCircleOutlined,
  WalletOutlined,
  BarChartOutlined,
  SettingOutlined,
  BellOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  UserOutlined,
  LogoutOutlined,
  BankOutlined,
  FileSearchOutlined,
  FormOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useAppStore } from '@/store';
import type { UserRole } from '@/types';

const { Sider, Header, Content } = Layout;
const { Text } = Typography;

interface MenuItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  path: string;
  roles: UserRole[];
}

const ALL_MENU_ITEMS: MenuItem[] = [
  {
    key: 'dashboard-hr',
    label: '工作台',
    icon: <DashboardOutlined />,
    path: '/dashboard/hr',
    roles: ['hr', 'admin'],
  },
  {
    key: 'dashboard-finance',
    label: '工作台',
    icon: <DashboardOutlined />,
    path: '/dashboard/finance',
    roles: ['finance'],
  },
  {
    key: 'dashboard-employee',
    label: '工作台',
    icon: <DashboardOutlined />,
    path: '/dashboard/employee',
    roles: ['employee'],
  },
  {
    key: 'employees',
    label: '员工档案',
    icon: <TeamOutlined />,
    path: '/employees',
    roles: ['hr', 'admin'],
  },
  {
    key: 'attendance',
    label: '考勤管理',
    icon: <CalendarOutlined />,
    path: '/attendance',
    roles: ['hr', 'admin'],
  },
  {
    key: 'special-deduction',
    label: '专项扣除',
    icon: <FileTextOutlined />,
    path: '/special-deduction',
    roles: ['hr', 'admin'],
  },
  {
    key: 'special-deduction-employee',
    label: '专项扣除申报',
    icon: <FormOutlined />,
    path: '/special-deduction',
    roles: ['employee'],
  },
  {
    key: 'payroll',
    label: '薪酬核算',
    icon: <CalculatorOutlined />,
    path: '/payroll',
    roles: ['hr', 'admin'],
  },
  {
    key: 'payroll-review',
    label: '工资复核',
    icon: <CheckCircleOutlined />,
    path: '/payroll-review',
    roles: ['hr', 'admin'],
  },
  {
    key: 'payslip',
    label: '我的工资条',
    icon: <FileSearchOutlined />,
    path: '/payslip',
    roles: ['employee'],
  },
  {
    key: 'bank-payment',
    label: '银行代发',
    icon: <WalletOutlined />,
    path: '/bank-payment',
    roles: ['hr', 'admin', 'finance'],
  },
  {
    key: 'cost-analysis',
    label: '成本分析',
    icon: <BarChartOutlined />,
    path: '/cost-analysis',
    roles: ['hr', 'admin', 'finance'],
  },
  {
    key: 'settings',
    label: '系统设置',
    icon: <SettingOutlined />,
    path: '/settings',
    roles: ['hr', 'admin'],
  },
];

const PATH_BREADCRUMB_MAP: Record<string, string> = {
  '/dashboard/hr': 'HR工作台',
  '/dashboard/finance': '财务工作台',
  '/dashboard/employee': '员工工作台',
  '/employees': '员工档案',
  '/attendance': '考勤管理',
  '/special-deduction': '专项扣除',
  '/payroll': '薪酬核算',
  '/payroll-review': '工资复核',
  '/payslip': '我的工资条',
  '/bank-payment': '银行代发',
  '/cost-analysis': '成本分析',
  '/settings': '系统设置',
};

const MONTH_OPTIONS = (() => {
  const now = new Date();
  const options: { label: string; value: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    options.push({ label: `${d.getFullYear()}年${d.getMonth() + 1}月`, value: val });
  }
  return options;
})();

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppStore((s) => s.user);
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const logout = useAppStore((s) => s.logout);
  const currentMonth = useAppStore((s) => s.currentMonth);
  const setCurrentMonth = useAppStore((s) => s.setCurrentMonth);

  const menuItems = useMemo(() => {
    if (!user) return [];
    const filtered = ALL_MENU_ITEMS.filter((item) => item.roles.includes(user.role));
    return filtered.map((item) => ({
      key: item.path,
      icon: item.icon,
      label: (
        <NavLink
          to={item.path}
          className="block !text-inherit no-underline"
        >
          {item.label}
        </NavLink>
      ),
    }));
  }, [user]);

  const selectedKeys = useMemo(() => {
    const path = location.pathname;
    const match = ALL_MENU_ITEMS.find((m) => path.startsWith(m.path));
    return match ? [match.path] : [];
  }, [location.pathname]);

  const breadcrumbItems = useMemo(() => {
    const items: { title: string }[] = [{ title: '首页' }];
    const label = Object.entries(PATH_BREADCRUMB_MAP).find(([p]) =>
      location.pathname.startsWith(p),
    )?.[1];
    if (label) items.push({ title: label });
    const lastPart = location.pathname.split('/').filter(Boolean).pop();
    if (lastPart && !PATH_BREADCRUMB_MAP[location.pathname] && /^[0-9a-fA-F-]+$/.test(lastPart)) {
      items.push({ title: '详情' });
    }
    return items;
  }, [location.pathname]);

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/settings'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        logout();
        navigate('/login', { replace: true });
      },
    },
  ];

  const roleBadgeMap: Record<UserRole, { text: string; color: string }> = {
    admin: { text: '系统管理员', color: 'magenta' },
    hr: { text: '人力资源', color: 'blue' },
    finance: { text: '财务', color: 'gold' },
    employee: { text: '员工', color: 'green' },
    manager: { text: '经理', color: 'purple' },
  };

  const roleBadge = user ? roleBadgeMap[user.role] : null;

  return (
    <Layout className="min-h-screen">
      <Sider
        collapsible
        collapsed={sidebarCollapsed}
        onCollapse={toggleSidebar}
        trigger={null}
        width={240}
        className="!bg-white !border-r !border-neutral-200 shadow-sm"
      >
        <div
          className={`h-16 flex items-center ${
            sidebarCollapsed ? 'justify-center px-2' : 'px-5'
          } border-b border-neutral-100 sticky top-0 z-10 bg-white`}
        >
          <div className="flex items-center gap-3 w-full overflow-hidden">
            <div className="w-9 h-9 rounded-lg bg-gradient-primary flex items-center justify-center flex-shrink-0">
              <BankOutlined className="text-white text-lg" />
            </div>
            {!sidebarCollapsed && (
              <div className="overflow-hidden">
                <div className="font-bold text-primary-800 leading-tight whitespace-nowrap">
                  薪酬管理系统
                </div>
                <div className="text-xs text-neutral-500 whitespace-nowrap">Payroll System</div>
              </div>
            )}
          </div>
        </div>
        <Menu
          mode="inline"
          selectedKeys={selectedKeys}
          items={menuItems}
          className="!border-r-0 !mt-2"
          style={{ paddingInline: 8 }}
        />
      </Sider>

      <Layout className="bg-neutral-50">
        <Header
          className="!bg-white !px-6 !h-16 flex items-center justify-between !shadow-nav sticky top-0 z-20"
          style={{ lineHeight: '64px' }}
        >
          <Space size={16}>
            <Button
              type="text"
              icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={toggleSidebar}
              className="!w-10 !h-10"
            />
            <Breadcrumb
              items={breadcrumbItems}
              className="hidden sm:block"
              separator=">"
            />
            <div className="hidden md:block h-6 w-px bg-neutral-200" />
            <Select
              value={currentMonth}
              onChange={setCurrentMonth}
              options={MONTH_OPTIONS}
              className="!w-40"
              size="middle"
              allowClear={false}
            />
          </Space>

          <Space size={12} className="flex-shrink-0">
            <Tooltip title="消息通知">
              <Badge count={3} size="small" offset={[-4, 4]}>
                <Button
                  type="text"
                  shape="circle"
                  icon={<BellOutlined className="!text-lg" />}
                  className="!w-10 !h-10"
                />
              </Badge>
            </Tooltip>

            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
              <div className="flex items-center gap-3 cursor-pointer hover:bg-neutral-50 px-2 py-1.5 rounded-lg transition-colors">
                <Avatar
                  src={user?.avatar}
                  icon={<UserOutlined />}
                  size={36}
                  className="!bg-primary-100 !text-primary-700"
                />
                <div className="hidden lg:block">
                  <div className="font-medium text-neutral-800 leading-tight text-sm">
                    {user?.name || '用户'}
                  </div>
                  <div className="text-xs text-neutral-500 leading-tight">
                    {roleBadge && (
                      <span
                        className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium"
                        style={{
                          backgroundColor: `var(--ant-color-${roleBadge.color}-1, #e6f4ff)`,
                          color: `var(--ant-color-${roleBadge.color}-6, #1677ff)`,
                        }}
                      >
                        {roleBadge.text}
                      </span>
                    )}{' '}
                    <span className="ml-1">{user?.department || '-'}</span>
                  </div>
                </div>
              </div>
            </Dropdown>
          </Space>
        </Header>

        <Content className="p-6 overflow-auto">
          <div className="min-h-full animate-fade-in">
            <Outlet />
          </div>
        </Content>

        <div className="py-3 px-6 text-center text-xs text-neutral-400 border-t border-neutral-200 bg-white">
          © {new Date().getFullYear()} 企业薪酬核算与工资条发放系统 · Powered by React + Ant Design
        </div>
      </Layout>
    </Layout>
  );
}

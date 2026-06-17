import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { useAppStore } from '@/store';
import MainLayout from '@/components/layout/MainLayout';
import Login from '@/pages/Login';
import DashboardHR from '@/pages/DashboardHR';
import DashboardFinance from '@/pages/DashboardFinance';
import DashboardEmployee from '@/pages/DashboardEmployee';
import EmployeeList from '@/pages/EmployeeList';
import EmployeeDetail from '@/pages/EmployeeDetail';
import Attendance from '@/pages/Attendance';
import SpecialDeduction from '@/pages/SpecialDeduction';
import PayrollList from '@/pages/PayrollList';
import PayrollDetail from '@/pages/PayrollDetail';
import PayrollReview from '@/pages/PayrollReview';
import PayslipList from '@/pages/PayslipList';
import PayslipDetail from '@/pages/PayslipDetail';
import PayslipQuickView from '@/pages/PayslipQuickView';
import BankPayment from '@/pages/BankPayment';
import CostAnalysis from '@/pages/CostAnalysis';
import Settings from '@/pages/Settings';

interface GuardProps {
  children: ReactNode;
}

function AuthGuard({ children }: GuardProps) {
  const user = useAppStore((s) => s.user);
  const token = useAppStore((s) => s.token);
  const initMockData = useAppStore((s) => s.initMockData);

  useEffect(() => {
    initMockData();
  }, [initMockData]);

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function RoleGuard({ children, roles }: GuardProps & { roles: string[] }) {
  const user = useAppStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    const defaultRoute =
      user.role === 'finance'
        ? '/dashboard/finance'
        : user.role === 'employee'
          ? '/dashboard/employee'
          : '/dashboard/hr';
    return <Navigate to={defaultRoute} replace />;
  }
  return <>{children}</>;
}

const protectedRoutes: RouteObject[] = [
  {
    path: 'dashboard/hr',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <DashboardHR />
      </RoleGuard>
    ),
  },
  {
    path: 'dashboard/finance',
    element: (
      <RoleGuard roles={['finance']}>
        <DashboardFinance />
      </RoleGuard>
    ),
  },
  {
    path: 'dashboard/employee',
    element: (
      <RoleGuard roles={['employee']}>
        <DashboardEmployee />
      </RoleGuard>
    ),
  },
  {
    path: 'employees',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <EmployeeList />
      </RoleGuard>
    ),
  },
  {
    path: 'employees/:id',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <EmployeeDetail />
      </RoleGuard>
    ),
  },
  {
    path: 'attendance',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <Attendance />
      </RoleGuard>
    ),
  },
  {
    path: 'special-deduction',
    element: (
      <RoleGuard roles={['hr', 'admin', 'employee']}>
        <SpecialDeduction />
      </RoleGuard>
    ),
  },
  {
    path: 'payroll',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <PayrollList />
      </RoleGuard>
    ),
  },
  {
    path: 'payroll/:batchId',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <PayrollDetail />
      </RoleGuard>
    ),
  },
  {
    path: 'payroll-review',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <PayrollReview />
      </RoleGuard>
    ),
  },
  {
    path: 'payslip',
    element: (
      <RoleGuard roles={['employee', 'hr', 'admin']}>
        <PayslipList />
      </RoleGuard>
    ),
  },
  {
    path: 'payslip/:id',
    element: (
      <RoleGuard roles={['employee', 'hr', 'admin']}>
        <PayslipDetail />
      </RoleGuard>
    ),
  },
  {
    path: 'bank-payment',
    element: (
      <RoleGuard roles={['hr', 'admin', 'finance']}>
        <BankPayment />
      </RoleGuard>
    ),
  },
  {
    path: 'cost-analysis',
    element: (
      <RoleGuard roles={['hr', 'admin', 'finance']}>
        <CostAnalysis />
      </RoleGuard>
    ),
  },
  {
    path: 'settings',
    element: (
      <RoleGuard roles={['hr', 'admin']}>
        <Settings />
      </RoleGuard>
    ),
  },
];

const routes: RouteObject[] = [
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/payslip/quick',
    element: <PayslipQuickView />,
  },
  {
    path: '/',
    element: (
      <AuthGuard>
        <MainLayout />
      </AuthGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard/hr" replace /> },
      ...protectedRoutes,
    ],
  },
  {
    path: '*',
    element: (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="text-8xl font-bold text-primary-200 mb-4">404</div>
          <div className="text-xl text-neutral-700 mb-6">页面不存在或无权限访问</div>
          <a href="/login" className="text-primary-600 hover:underline">
            返回登录
          </a>
        </div>
      </div>
    ),
  },
];

export const router = createBrowserRouter(routes);

export default router;

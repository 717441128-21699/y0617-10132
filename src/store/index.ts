import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  UserInfo,
  UserRole,
  Department,
  Employee,
  AttendanceRecord,
  SpecialDeduction,
  DeductionType,
  PayrollBatch,
  PayrollDetail,
  Payslip,
  TaxRate,
  SocialInsuranceConfig,
  BankTemplateConfig,
  BankType,
  BankPaymentResult,
  AttendanceImportResult,
  CalculateResult,
  SalaryProfile,
  Attendance,
  Deduction,
  PayrollProfile,
  PayslipQuestion,
  PayrollSummary,
} from '@/types';
import {
  initializeMockData as initMock,
  getMockData,
  generateSpecialDeductions,
  type MockData,
  type Employee as MockEmployee,
} from '@/mock/dataGenerator';
import { calculatePayrollBatch } from '@/services/payrollService';
import { generateBankPayment } from '@/services/bankService';
import { getStorage, setStorage } from '@/services/storageService';

export const DEDUCTION_CONFIG: Record<
  DeductionType,
  { label: string; defaultAmount: number; minAmount: number; maxAmount: number; desc: string; icon: string }
> = {
  children_education: {
    label: '子女教育',
    defaultAmount: 1000,
    minAmount: 0,
    maxAmount: 2000,
    desc: '每个子女每月1000元标准定额扣除，子女年满3岁即可享受',
    icon: '👶',
  },
  housing_loan: {
    label: '住房贷款利息',
    defaultAmount: 1000,
    minAmount: 0,
    maxAmount: 1000,
    desc: '首套住房贷款利息支出，每月1000元标准定额扣除',
    icon: '🏠',
  },
  housing_rent: {
    label: '住房租金',
    defaultAmount: 1500,
    minAmount: 800,
    maxAmount: 2000,
    desc: '直辖市/省会等每月1500元，市辖区人口>100万每月1100元，≤100万每月800元',
    icon: '🏢',
  },
  elderly_support: {
    label: '赡养老人',
    defaultAmount: 2000,
    minAmount: 0,
    maxAmount: 3000,
    desc: '独生子女每月2000元，非独生子女与兄弟姐妹分摊每月3000元额度',
    icon: '👴',
  },
  continuing_education: {
    label: '继续教育',
    defaultAmount: 400,
    minAmount: 300,
    maxAmount: 400,
    desc: '学历教育每月400元，职业资格教育每年3600元',
    icon: '📚',
  },
  serious_illness: {
    label: '大病医疗',
    defaultAmount: 0,
    minAmount: 0,
    maxAmount: 80000,
    desc: '年度内个人负担超过15000元的医药费用部分，在80000元限额内据实扣除',
    icon: '🏥',
  },
};

const mockUsers: Record<string, UserInfo & { password: string }> = {
  HR001: {
    id: '1',
    employeeId: 'HR001',
    name: '张敏',
    role: 'hr',
    department: '人力资源部',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=HR001',
    password: '123456',
  },
  FIN001: {
    id: '2',
    employeeId: 'FIN001',
    name: '李静',
    role: 'finance',
    department: '财务部',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=FIN001',
    password: '123456',
  },
  EMP001: {
    id: '3',
    employeeId: 'EMP001',
    name: '王磊',
    role: 'employee',
    department: '技术部',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=EMP001',
    password: '123456',
  },
  ADMIN001: {
    id: '4',
    employeeId: 'ADMIN001',
    name: '系统管理员',
    role: 'admin',
    department: '系统管理',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ADMIN001',
    password: '123456',
  },
};

interface AppState {
  user: UserInfo | null;
  currentUser: UserInfo | null;
  userRole: UserRole | null;
  token: string | null;
  departments: Department[];
  employees: Employee[];
  attendances: AttendanceRecord[];
  specialDeductions: SpecialDeduction[];
  payrollBatches: PayrollBatch[];
  payrollDetails: PayrollDetail[];
  payslips: Payslip[];
  taxRates: TaxRate[];
  socialConfig: SocialInsuranceConfig;
  bankTemplates: BankTemplateConfig[];
  isLoading: boolean;
  loading: boolean;
  selectedMonth: string;
  currentMonth: string;
  sidebarCollapsed: boolean;
  uiConfig: {
    sidebarCollapsed: boolean;
    theme: 'light';
  };
  mockData: MockData | null;
  selectedBatchId: string | null;
  isCalculating: boolean;
  calculateProgress: {
    current: number;
    total: number;
    currentEmployee: string;
    warnings: { employeeId: string; message: string }[];
  };
}

interface AppActions {
  initializeMockData: () => void;
  initMockData: () => void;
  initializeData: () => void;
  login: (
    employeeId: string,
    password: string,
    role: UserRole
  ) => Promise<{ success: boolean; message?: string }> & Promise<any>;
  logout: () => void;
  setCurrentUser: (user: UserInfo) => void;
  switchRole: (role: UserRole) => void;
  setSelectedMonth: (month: string) => void;
  setCurrentMonth: (month: string) => void;
  toggleSidebar: () => void;
  calculatePayroll: (month: string) => Promise<CalculateResult>;
  lockPayrollBatch: (batchId: string) => void;
  updateBatchStatus: (batchId: string, status: PayrollBatch['status']) => void;
  setSelectedBatch: (batchId: string | null) => void;
  getBatchById: (batchId: string) => PayrollBatch | undefined;
  getDetailsByBatchId: (batchId: string) => PayrollDetail[];
  setCalculating: (val: boolean) => void;
  setCalculateProgress: (progress: Partial<AppState['calculateProgress']>) => void;
  addBatch: (batch: PayrollBatch, details: PayrollDetail[]) => void;
  getBatchSummary: (batchId: string) => PayrollSummary | null;
  createPayslipsForBatch: (batchId: string) => void;
  updatePayslipStatus: (
    payslipId: string,
    status: Payslip['status'],
    question?: string,
    reply?: string
  ) => void;
  getPayslipById: (id: string) => Payslip | undefined;
  getMyPayslips: () => Payslip[];
  getAllPayslips: () => Payslip[];
  markPayslipRead: (id: string) => void;
  confirmPayslip: (id: string) => void;
  addPayslipQuestion: (id: string, question: string) => void;
  replyPayslipQuestion: (payslipId: string, questionId: string, reply: string) => void;
  addSpecialDeduction: (
    deduction: Omit<SpecialDeduction, 'id' | 'status'> | Omit<SpecialDeduction, 'id' | 'applyDate' | 'status'>
  ) => void;
  approveSpecialDeduction: (id: string) => void;
  rejectSpecialDeduction: (id: string, remark: string) => void;
  reviewSpecialDeduction: (
    id: string,
    status: 'approved' | 'rejected',
    reviewRemark?: string
  ) => void;
  getMySpecialDeductions: () => SpecialDeduction[];
  addOrUpdateAttendance: (record: AttendanceRecord) => void;
  importAttendance: (records: AttendanceRecord[]) => AttendanceImportResult;
  generateBankPayment: (
    bankCode: BankType,
    batchId: string
  ) => BankPaymentResult;
  updateEmployee: (id: string, data: Partial<Employee>) => void;
  updateSalaryProfile: (
    employeeId: string,
    profile: Partial<SalaryProfile>
  ) => void;
}

type AppStore = AppState & AppActions;

const roundToTwo = (value: number): number => Math.round(value * 100) / 100;

const generateId = (prefix: string = 'ID'): string => {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
};

const defaultSocialConfig: SocialInsuranceConfig = {
  pensionPersonalRate: 0.08,
  pensionCompanyRate: 0.16,
  medicalPersonalRate: 0.02,
  medicalCompanyRate: 0.095,
  unemploymentPersonalRate: 0.005,
  unemploymentCompanyRate: 0.005,
  injuryCompanyRate: 0.0016,
  maternityCompanyRate: 0,
  housingFundPersonalRate: 0.07,
  housingFundCompanyRate: 0.07,
  socialBaseMin: 7310,
  socialBaseMax: 36549,
  housingFundBaseMin: 2690,
  housingFundBaseMax: 36549,
};

const initialState: AppState = {
  user: null,
  currentUser: null,
  userRole: null,
  token: null,
  departments: [],
  employees: [],
  attendances: [],
  specialDeductions: [],
  payrollBatches: [],
  payrollDetails: [],
  payslips: [],
  taxRates: [],
  socialConfig: defaultSocialConfig,
  bankTemplates: [],
  isLoading: false,
  loading: false,
  selectedMonth: new Date().toISOString().slice(0, 7),
  currentMonth: new Date().toISOString().slice(0, 7),
  sidebarCollapsed: false,
  uiConfig: {
    sidebarCollapsed: false,
    theme: 'light',
  },
  mockData: null,
  selectedBatchId: null,
  isCalculating: false,
  calculateProgress: {
    current: 0,
    total: 0,
    currentEmployee: '',
    warnings: [],
  },
};

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      initializeMockData: () => {
        const state = get();
        if (state.employees.length > 0 && state.departments.length > 0) {
          console.log('[Store] Mock data already loaded, skipping');
          return;
        }

        set({ isLoading: true, loading: true });
        try {
          let mockData: MockData | null = getMockData();
          if (!mockData) {
            mockData = initMock(false);
          }

          const employeesWithProfile: Employee[] = (mockData.employees as MockEmployee[]).map((emp) => {
            const profile = mockData!.salaryProfiles.find(
              (sp) => sp.employeeId === emp.id
            );
            const dept = mockData!.departments.find(
              (d) => d.id === emp.departmentId
            );
            return {
              ...emp,
              department: dept?.name,
              salaryProfile: profile,
              baseSalary: profile?.baseSalary,
              positionAllowance: profile?.positionAllowance,
              socialBase: profile?.socialBase,
              housingFundBase: profile?.housingFundBase,
              fullAttendanceBonus: 300,
              performanceBonus: Math.round((profile?.baseSalary ?? 0) * 0.1),
            } as Employee;
          });

          const generatedDeductions: SpecialDeduction[] =
            mockData.specialDeductions.length > 0
              ? mockData.specialDeductions
              : generateSpecialDeductions(mockData.employees as MockEmployee[]);

          const storedBatches = getStorage<PayrollBatch[]>('payrollBatches', []);
          const storedDetails = getStorage<PayrollDetail[]>('payrollDetails', []);
          const storedPayslips = getStorage<Payslip[]>('payslips', []);

          set({
            mockData,
            departments: mockData.departments,
            employees: employeesWithProfile,
            attendances: mockData.attendanceRecords,
            specialDeductions: generatedDeductions,
            taxRates: mockData.taxRates,
            socialConfig: mockData.socialConfig,
            bankTemplates: mockData.bankTemplates,
            payrollBatches: storedBatches,
            payrollDetails: storedDetails,
            payslips: storedPayslips,
            isLoading: false,
            loading: false,
          });
        } catch (error) {
          console.error('Failed to initialize mock data:', error);
          set({ isLoading: false, loading: false });
        }
      },

      initMockData: () => {
        get().initializeMockData();
      },

      initializeData: () => {
        get().initializeMockData();
      },

      login: (async (employeeId: string, password: string, role: UserRole) => {
        await new Promise((resolve) => setTimeout(resolve, 400));

        const state = get();
        const { employees, departments } = state;

        if (!employeeId.trim()) {
          return { success: false, message: '请输入员工工号' };
        }

        const upperId = employeeId.toUpperCase();

        let determinedRole: UserRole = role;
        if (upperId.startsWith('HR')) {
          determinedRole = 'hr';
        } else if (upperId.startsWith('FIN')) {
          determinedRole = 'finance';
        } else if (upperId.startsWith('ADMIN')) {
          determinedRole = 'admin';
        } else {
          determinedRole = 'employee';
        }

        const mockUserKey = Object.keys(mockUsers).find((k) => k === upperId);
        if (mockUserKey) {
          const mockUser = mockUsers[mockUserKey];
          if (mockUser.password === password && mockUser.role === determinedRole) {
            const { password: _pwd, ...userInfo } = mockUser;
            set({
              user: userInfo,
              currentUser: userInfo,
              userRole: determinedRole,
              token: `mock-token-${Date.now()}`,
            });
            return { success: true, message: '登录成功' };
          }
        }

        let employee: Employee | undefined;

        if (upperId === 'HR001' || upperId === 'HR0001') {
          const hrEmployee = employees.find((e) =>
            e.employeeNo.toUpperCase().startsWith('HR')
          );
          employee = hrEmployee || employees[0];
        } else if (upperId === 'FIN001' || upperId === 'FIN0001') {
          const finEmployee = employees.find((e) =>
            e.employeeNo.toUpperCase().startsWith('FIN')
          );
          employee = finEmployee || (employees.length > 1 ? employees[1] : employees[0]);
        } else {
          employee = employees.find(
            (e) =>
              e.employeeNo.toUpperCase() === upperId ||
              e.id.toUpperCase() === upperId
          );
          if (!employee && employees.length > 2) {
            employee = employees[2];
          }
        }

        if (!employee && employees.length > 0) {
          employee = employees[0];
        }

        if (!employee) {
          if (password === '123456') {
            const fallbackUser: UserInfo = {
              id: upperId,
              employeeId: upperId,
              name: upperId,
              role: determinedRole,
              department: determinedRole === 'hr' ? '人力资源部' : determinedRole === 'finance' ? '财务部' : '未分配',
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(upperId)}`,
            };
            set({
              user: fallbackUser,
              currentUser: fallbackUser,
              userRole: determinedRole,
              token: `mock-token-${Date.now()}`,
            });
            return { success: true, message: '登录成功' };
          }
          return { success: false, message: '员工信息不存在，请先初始化数据' };
        }

        const dept = departments.find((d) => d.id === employee!.departmentId);

        const userInfo: UserInfo = {
          id: employee!.id,
          employeeId: employee!.employeeNo,
          name: employee!.name,
          role: determinedRole,
          department: dept?.name || employee!.departmentId,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(
            employee!.name
          )}`,
        };

        set({
          user: userInfo,
          currentUser: userInfo,
          userRole: determinedRole,
          token: `mock-token-${Date.now()}`,
        });

        return { success: true, message: '登录成功' };
      }) as AppStore['login'],

      logout: () => {
        set({
          user: null,
          currentUser: null,
          userRole: null,
          token: null,
        });
      },

      setCurrentUser: (user: UserInfo) =>
        set({
          currentUser: user,
          user: user,
          userRole: user.role,
        }),

      switchRole: (role: UserRole) =>
        set((state) => {
          if (!state.currentUser) return {};
          const updated = { ...state.currentUser, role };
          return {
            currentUser: updated,
            user: updated,
            userRole: role,
          };
        }),

      setSelectedMonth: (month: string) => {
        set({ selectedMonth: month, currentMonth: month });
      },

      setCurrentMonth: (month: string) => {
        set({ currentMonth: month, selectedMonth: month });
      },

      toggleSidebar: () => {
        set((state) => ({
          sidebarCollapsed: !state.sidebarCollapsed,
          uiConfig: {
            ...state.uiConfig,
            sidebarCollapsed: !state.uiConfig.sidebarCollapsed,
          },
        }));
      },

      calculatePayroll: async (month: string) => {
        set({ isLoading: true, loading: true, isCalculating: true });
        try {
          const state = get();
          const { employees, attendances, socialConfig, specialDeductions } = state;

          const attendancesForService: Attendance[] = attendances
            .filter((a) => a.month === month)
            .map((a) => ({
              ...a,
              employeeNo: employees.find((e) => e.id === a.employeeId)?.employeeNo,
              overtimeNormalHours: a.overtimeWeekday,
              overtimeWeekendHours: a.overtimeWeekend,
              overtimeHolidayHours: a.overtimeHoliday,
              absentDays: a.absenceDays,
              leaveDays: a.leaveSick + a.leavePersonal,
              isFullAttendance:
                a.workDays >= a.standardDays &&
                a.lateTimes === 0 &&
                a.earlyLeaveTimes === 0 &&
                a.absenceDays === 0,
            }));

          const deductions: Deduction[] = [];

          const profiles: PayrollProfile[] = employees.map((emp) => {
            const empDeductions = specialDeductions.filter(
              (sd) =>
                sd.employeeId === emp.id &&
                sd.status === 'approved' &&
                sd.startMonth <= month &&
                sd.endMonth >= month
            );
            return {
              employeeId: emp.id,
              specialDeductionChildren: empDeductions
                .filter((sd) => sd.type === 'children_education')
                .reduce((sum, sd) => sum + sd.monthlyAmount, 0),
              specialDeductionElder: empDeductions
                .filter((sd) => sd.type === 'elderly_support')
                .reduce((sum, sd) => sum + sd.monthlyAmount, 0),
              specialDeductionHousing:
                empDeductions
                  .filter((sd) => sd.type === 'housing_loan')
                  .reduce((sum, sd) => sum + sd.monthlyAmount, 0) +
                empDeductions
                  .filter((sd) => sd.type === 'housing_rent')
                  .reduce((sum, sd) => sum + sd.monthlyAmount, 0),
              specialDeductionEducation: empDeductions
                .filter((sd) => sd.type === 'continuing_education')
                .reduce((sum, sd) => sum + sd.monthlyAmount, 0),
              specialDeductionMedical: empDeductions
                .filter((sd) => sd.type === 'serious_illness')
                .reduce((sum, sd) => sum + sd.monthlyAmount, 0),
            };
          });

          const result = calculatePayrollBatch({
            month,
            employees,
            attendances: attendancesForService,
            deductions,
            profiles,
            socialConfig,
          });

          const updatedBatches = getStorage<PayrollBatch[]>('payrollBatches', []);
          const updatedDetails = getStorage<PayrollDetail[]>('payrollDetails', []);

          set({
            payrollBatches: updatedBatches,
            payrollDetails: updatedDetails,
            isLoading: false,
            loading: false,
            isCalculating: false,
          });

          return result;
        } catch (error) {
          console.error('Calculate payroll error:', error);
          set({ isLoading: false, loading: false, isCalculating: false });
          throw error;
        }
      },

      lockPayrollBatch: (batchId: string) => {
        set((state) => {
          const updatedBatches = state.payrollBatches.map((batch) =>
            batch.id === batchId
              ? {
                  ...batch,
                  status: 'locked' as const,
                  lockTime: new Date().toISOString(),
                  operator: state.currentUser?.name || state.user?.name,
                }
              : batch
          );
          setStorage('payrollBatches', updatedBatches);
          return { payrollBatches: updatedBatches };
        });
      },

      updateBatchStatus: (batchId: string, status: PayrollBatch['status']) => {
        set((state) => {
          const updatedBatches = state.payrollBatches.map((b) =>
            b.id === batchId
              ? {
                  ...b,
                  status,
                  calculateTime: status === 'calculated' ? new Date().toISOString() : b.calculateTime,
                  lockTime: status === 'locked' ? new Date().toISOString() : b.lockTime,
                  releaseTime: status === 'released' || status === 'paid' ? new Date().toISOString() : b.releaseTime,
                  paidAt: status === 'paid' ? new Date().toISOString() : b.paidAt,
                  approvedAt: status === 'approved' ? new Date().toISOString() : b.approvedAt,
                  operator: state.currentUser?.name || state.user?.name || b.operator,
                }
              : b
          );
          setStorage('payrollBatches', updatedBatches);
          return { payrollBatches: updatedBatches };
        });
      },

      setSelectedBatch: (batchId) => set({ selectedBatchId: batchId }),

      getBatchById: (batchId) => get().payrollBatches.find((b) => b.id === batchId),

      getDetailsByBatchId: (batchId) =>
        get().payrollDetails.filter((d) => d.batchId === batchId),

      setCalculating: (val) => set({ isCalculating: val }),

      setCalculateProgress: (progress) =>
        set((state) => ({
          calculateProgress: { ...state.calculateProgress, ...progress },
        })),

      addBatch: (batch, details) => {
        set((state) => {
          const updatedBatches = [...state.payrollBatches, batch];
          const updatedDetails = [...state.payrollDetails, ...details];
          setStorage('payrollBatches', updatedBatches);
          setStorage('payrollDetails', updatedDetails);
          return {
            payrollBatches: updatedBatches,
            payrollDetails: updatedDetails,
          };
        });
      },

      getBatchSummary: (batchId) => {
        const details = get().payrollDetails.filter((d) => d.batchId === batchId);
        if (details.length === 0) return null;

        const sumField = (selector: (d: PayrollDetail) => number): number =>
          roundToTwo(details.reduce((sum, d) => sum + selector(d), 0));

        const totalEmployees = details.length;
        const totalBaseSalary = sumField((d) => d.earnings?.baseSalary ?? d.baseSalary ?? 0);
        const totalOvertimePay = sumField(
          (d) =>
            (d.earnings?.overtimeNormal ?? 0) +
            (d.earnings?.overtimeWeekend ?? 0) +
            (d.earnings?.overtimeHoliday ?? 0)
        );
        const totalBonuses = sumField(
          (d) => (d.earnings?.fullAttendanceBonus ?? 0) + (d.earnings?.performanceBonus ?? d.performanceBonus ?? 0)
        );
        const totalEarnings = sumField((d) => d.earnings?.totalEarnings ?? d.totalGross ?? 0);
        const totalSocialInsurance = sumField(
          (d) => (d.deductions?.socialTotal ?? d.totalSocialHousing ?? 0) - (d.deductions?.housingFund ?? d.housingFund ?? 0)
        );
        const totalHousingFund = sumField((d) => d.deductions?.housingFund ?? d.housingFund ?? 0);
        const totalTax = sumField((d) => d.deductions?.individualTax ?? d.currentTax ?? 0);
        const totalDeductions = sumField((d) => d.deductions?.totalDeductions ?? d.totalDeduction ?? 0);
        const totalNetSalary = sumField((d) => d.netSalary ?? d.totalNet ?? 0);

        const deptMap = new Map<string, { count: number; total: number }>();
        for (const d of details) {
          const dept = d.department;
          const existing = deptMap.get(dept) || { count: 0, total: 0 };
          deptMap.set(dept, {
            count: existing.count + 1,
            total: existing.total + (d.netSalary ?? d.totalNet ?? 0),
          });
        }

        const departmentStats = Array.from(deptMap.entries()).map(
          ([department, { count, total }]) => ({
            department,
            employeeCount: count,
            totalNetSalary: roundToTwo(total),
            averageNetSalary: roundToTwo(total / count),
          })
        );

        return {
          totalEmployees,
          totalBaseSalary,
          totalOvertimePay,
          totalBonuses,
          totalEarnings,
          totalSocialInsurance,
          totalHousingFund,
          totalTax,
          totalDeductions,
          totalNetSalary,
          departmentStats,
        };
      },

      createPayslipsForBatch: (batchId) => {
        set((state) => {
          const batch = state.payrollBatches.find((b) => b.id === batchId);
          if (!batch) return state;

          const batchDetails = state.payrollDetails.filter(
            (d) => d.batchId === batchId
          );
          const existingPayslips = state.payslips.filter(
            (p) => p.batchId !== batchId
          );

          const newPayslips: Payslip[] = batchDetails.map((detail) => ({
            id: generateId('PS'),
            batchId,
            payrollDetailId: detail.id,
            employeeId: detail.employeeId,
            employeeNo: detail.employeeNo,
            month: batch.month,
            status: 'unread',
            sentAt: new Date().toISOString(),
            questions: [],
          }));

          const allPayslips = [...existingPayslips, ...newPayslips];
          setStorage('payslips', allPayslips);

          const updatedBatches = state.payrollBatches.map((b) =>
            b.id === batchId
              ? {
                  ...b,
                  status: 'released' as const,
                  releaseTime: new Date().toISOString(),
                }
              : b
          );
          setStorage('payrollBatches', updatedBatches);

          return {
            payslips: allPayslips,
            payrollBatches: updatedBatches,
          };
        });
      },

      updatePayslipStatus: (payslipId, status, question, reply) => {
        set((state) => {
          const updatedPayslips = state.payslips.map((payslip) => {
            if (payslip.id !== payslipId) return payslip;

            const now = new Date().toISOString();
            const updates: Partial<Payslip> = { status };

            if (status === 'read') {
              updates.readTime = now;
              updates.viewedAt = now;
            }
            if (status === 'confirmed') {
              updates.confirmTime = now;
              updates.confirmedAt = now;
            }

            const existingQuestions = payslip.questions || [];
            if (question) {
              const newQuestion: PayslipQuestion = {
                id: generateId('Q'),
                question,
                questionTime: now,
              };
              updates.questions = [...existingQuestions, newQuestion];
              updates.status = 'questioned';
            }
            if (reply && existingQuestions.length > 0) {
              const updatedQuestions = existingQuestions.map((q, idx) => {
                if (idx === existingQuestions.length - 1 && !q.reply) {
                  return {
                    ...q,
                    reply,
                    replyTime: now,
                    replier: state.currentUser?.name || state.user?.name,
                  };
                }
                return q;
              });
              updates.questions = updatedQuestions;
              updates.status = 'replied';
            }

            return { ...payslip, ...updates };
          });

          setStorage('payslips', updatedPayslips);
          return { payslips: updatedPayslips };
        });
      },

      getPayslipById: (id) => get().payslips.find((p) => p.id === id),

      getMyPayslips: () => {
        const state = get();
        const userId = state.currentUser?.employeeId || state.user?.employeeId || state.currentUser?.id || state.user?.id;
        return state.payslips.filter(
          (p) => p.employeeId === userId || p.employeeNo === userId
        );
      },

      getAllPayslips: () => get().payslips,

      markPayslipRead: (id) => get().updatePayslipStatus(id, 'read'),

      confirmPayslip: (id) => get().updatePayslipStatus(id, 'confirmed'),

      addPayslipQuestion: (id, question) => get().updatePayslipStatus(id, 'questioned', question),

      replyPayslipQuestion: (payslipId, questionId, reply) => {
        set((state) => {
          const updatedPayslips = state.payslips.map((payslip) => {
            if (payslip.id !== payslipId) return payslip;
            const now = new Date().toISOString();
            const updatedQuestions = (payslip.questions || []).map((q) =>
              q.id === questionId
                ? {
                    ...q,
                    reply,
                    replyTime: now,
                    replier: state.currentUser?.name || state.user?.name,
                  }
                : q
            );
            return {
              ...payslip,
              questions: updatedQuestions,
              status: 'replied' as const,
            };
          });
          setStorage('payslips', updatedPayslips);
          return { payslips: updatedPayslips };
        });
      },

      addSpecialDeduction: (deduction) => {
        set((state) => {
          const baseDeduction = deduction as Partial<SpecialDeduction>;
          const newDeduction: SpecialDeduction = {
            ...(deduction as SpecialDeduction),
            id: generateId('SD'),
            status: 'pending',
            applyDate: baseDeduction.applyDate || new Date().toISOString().split('T')[0],
          };
          return { specialDeductions: [newDeduction, ...state.specialDeductions] };
        });
      },

      approveSpecialDeduction: (id) => {
        set((state) => ({
          specialDeductions: state.specialDeductions.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status: 'approved',
                  reviewDate: new Date().toISOString().split('T')[0],
                  reviewRemark: '审核通过',
                }
              : d
          ),
        }));
      },

      rejectSpecialDeduction: (id, remark) => {
        set((state) => ({
          specialDeductions: state.specialDeductions.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status: 'rejected',
                  reviewDate: new Date().toISOString().split('T')[0],
                  reviewRemark: remark,
                }
              : d
          ),
        }));
      },

      reviewSpecialDeduction: (id, status, reviewRemark) => {
        set((state) => ({
          specialDeductions: state.specialDeductions.map((sd) =>
            sd.id === id
              ? {
                  ...sd,
                  status,
                  reviewDate: new Date().toISOString().slice(0, 10),
                  reviewRemark: reviewRemark || sd.reviewRemark,
                }
              : sd
          ),
        }));
      },

      getMySpecialDeductions: () => {
        const state = get();
        const userId = state.currentUser?.id || state.user?.id;
        return state.specialDeductions.filter((d) => d.employeeId === userId);
      },

      addOrUpdateAttendance: (record) => {
        set((state) => {
          const existingIndex = state.attendances.findIndex(
            (a) => a.id === record.id
          );
          let updatedAttendances: AttendanceRecord[];

          if (existingIndex >= 0) {
            updatedAttendances = [...state.attendances];
            updatedAttendances[existingIndex] = record;
          } else {
            const existingByEmpMonth = state.attendances.findIndex(
              (a) => a.employeeId === record.employeeId && a.month === record.month
            );
            if (existingByEmpMonth >= 0) {
              updatedAttendances = [...state.attendances];
              updatedAttendances[existingByEmpMonth] = {
                ...record,
                id: state.attendances[existingByEmpMonth].id,
              };
            } else {
              updatedAttendances = [
                ...state.attendances,
                {
                  ...record,
                  id: record.id || generateId('ATT'),
                },
              ];
            }
          }

          return { attendances: updatedAttendances };
        });
      },

      importAttendance: (records) => {
        const result: AttendanceImportResult = {
          success: 0,
          failed: 0,
          errors: [],
        };

        set((state) => {
          const attendancesMap = new Map<string, AttendanceRecord>();
          state.attendances.forEach((a) => {
            attendancesMap.set(`${a.employeeId}-${a.month}`, a);
          });

          records.forEach((record, index) => {
            try {
              if (!record.employeeId || !record.month) {
                result.failed++;
                result.errors.push({
                  row: index + 1,
                  message: '缺少员工ID或月份信息',
                });
                return;
              }
              const key = `${record.employeeId}-${record.month}`;
              const existing = attendancesMap.get(key);
              if (existing) {
                attendancesMap.set(key, {
                  ...existing,
                  ...record,
                  id: existing.id,
                });
              } else {
                attendancesMap.set(key, {
                  ...record,
                  id: record.id || generateId('ATT'),
                });
              }
              result.success++;
            } catch (e) {
              result.failed++;
              result.errors.push({
                row: index + 1,
                message: e instanceof Error ? e.message : '导入失败',
              });
            }
          });

          return { attendances: Array.from(attendancesMap.values()) };
        });

        return result;
      },

      generateBankPayment: (bankCode, batchId) => {
        const { payrollDetails, employees } = get();
        return generateBankPayment({
          bankCode,
          batchId,
          payrollDetails,
          employees,
        });
      },

      updateEmployee: (id, data) => {
        set((state) => ({
          employees: state.employees.map((emp) =>
            emp.id === id ? { ...emp, ...data } : emp
          ),
        }));
      },

      updateSalaryProfile: (employeeId, profile) => {
        set((state) => {
          const updatedEmployees = state.employees.map((emp) => {
            if (emp.id !== employeeId) return emp;
            const existingProfile = emp.salaryProfile || {
              id: generateId('SP'),
              employeeId,
              baseSalary: 0,
              positionAllowance: 0,
              socialBase: state.socialConfig.socialBaseMin,
              housingFundBase: state.socialConfig.housingFundBaseMin,
              effectiveDate: new Date().toISOString().slice(0, 10),
            };
            const updatedProfile: SalaryProfile = {
              ...existingProfile,
              ...profile,
              employeeId,
            };
            return {
              ...emp,
              salaryProfile: updatedProfile,
              baseSalary: updatedProfile.baseSalary ?? emp.baseSalary,
              positionAllowance:
                updatedProfile.positionAllowance ?? emp.positionAllowance,
              socialBase: updatedProfile.socialBase ?? emp.socialBase,
              housingFundBase:
                updatedProfile.housingFundBase ?? emp.housingFundBase,
            };
          });
          return { employees: updatedEmployees };
        });
      },
    }),
    {
      name: 'payroll-app-storage',
      partialize: (state) => ({
        user: state.user,
        currentUser: state.currentUser,
        userRole: state.userRole,
        token: state.token,
        sidebarCollapsed: state.sidebarCollapsed,
        uiConfig: state.uiConfig,
        selectedMonth: state.selectedMonth,
        currentMonth: state.currentMonth,
        departments: state.departments,
        employees: state.employees,
        attendances: state.attendances,
        specialDeductions: state.specialDeductions,
        taxRates: state.taxRates,
        socialConfig: state.socialConfig,
        bankTemplates: state.bankTemplates,
        mockData: state.mockData,
      }),
    },
  ),
);

export default useAppStore;

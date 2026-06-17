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
  EarningItems,
  DeductionItems,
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

const generateBatchId = (month: string): string => {
  return `BATCH-${month}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
};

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
        const hasEmployees = state.employees.length > 0 && state.departments.length > 0;
        const hasPayrollData =
          state.payrollBatches.length > 0 &&
          state.payrollDetails.length > 0 &&
          state.payslips.length > 0;

        if (hasEmployees && hasPayrollData) {
          console.log('[Store] Mock data already loaded, skipping');
          return;
        }

        set({ isLoading: true, loading: true });
        try {
          let mockData: MockData | null = getMockData();
          if (!mockData) {
            mockData = initMock(false);
          }

          const employeesWithProfile: Employee[] = (mockData.employees as MockEmployee[]).map((emp, idx) => {
            const profile = mockData!.salaryProfiles.find(
              (sp) => sp.employeeId === emp.id
            );
            const dept = mockData!.departments.find(
              (d) => d.id === emp.departmentId
            );

            // 将第一个技术部员工的工号改为 EMP001，与演示账号对应
            let finalEmployeeNo = emp.employeeNo;
            if (idx === 0 && dept?.name === '技术部') {
              finalEmployeeNo = 'EMP001';
            } else if (idx === 1 && (emp.employeeNo?.toUpperCase().startsWith('EMP') || dept?.name === '人力资源部')) {
              finalEmployeeNo = 'HR001';
            } else if (idx === 2 && dept?.name === '财务部') {
              finalEmployeeNo = 'FIN001';
            } else if (idx === 3) {
              finalEmployeeNo = 'ADMIN001';
            }

            return {
              ...emp,
              employeeNo: finalEmployeeNo,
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

          let storedBatches = getStorage<PayrollBatch[]>('payrollBatches', []);
          let storedDetails = getStorage<PayrollDetail[]>('payrollDetails', []);
          let storedPayslips = getStorage<Payslip[]>('payslips', []);

          // 如果没有历史数据，自动生成最近3个月的工资数据和工资条
          if (storedBatches.length === 0 || storedDetails.length === 0) {
            const historyMonths = ['2026-04', '2026-05', '2026-06'];
            const socialConfig = mockData.socialConfig;
            const allNewBatches: PayrollBatch[] = [];
            const allNewDetails: PayrollDetail[] = [];
            const allNewPayslips: Payslip[] = [];

            for (const month of historyMonths) {
              const batchId = generateBatchId(month);
              const monthDetails: PayrollDetail[] = [];
              const monthAttendances: Attendance[] = mockData.attendanceRecords
                .filter((a) => a.month === month)
                .map((a) => {
                  const emp = employeesWithProfile.find((e) => e.id === a.employeeId);
                  return {
                    ...a,
                    employeeNo: emp?.employeeNo,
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
                  } as Attendance;
                });

              const monthProfiles: PayrollProfile[] = employeesWithProfile.map((emp) => {
                const empDeductions = generatedDeductions.filter(
                  (sd) =>
                    sd.employeeId === emp.id &&
                    sd.status === 'approved' &&
                    sd.startMonth <= month &&
                    (sd.endMonth || '2099-12') >= month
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

              // 逐个员工计算工资（简化版，不调用完整service避免循环依赖）
              for (const employee of employeesWithProfile) {
                if (employee.status !== 'active') continue;
                const attendance = monthAttendances.find(
                  (a) => a.employeeId === employee.id
                );
                const profile = monthProfiles.find((p) => p.employeeId === employee.id);

                const baseSalary = employee.baseSalary ?? employee.salaryProfile?.baseSalary ?? 0;
                const positionAllowance = employee.positionAllowance ?? employee.salaryProfile?.positionAllowance ?? 0;
                const hourlyBase = baseSalary / 21.75 / 8;
                const overtimeNormal = (attendance?.overtimeWeekday ?? 0) * hourlyBase * 1.5;
                const overtimeWeekend = (attendance?.overtimeWeekend ?? 0) * hourlyBase * 2;
                const overtimeHoliday = (attendance?.overtimeHoliday ?? 0) * hourlyBase * 3;
                const overtimeTotal = overtimeNormal + overtimeWeekend + overtimeHoliday;
                const fullAttendanceBonus = attendance?.isFullAttendance ? 300 : 0;
                const performanceBonus = Math.round(baseSalary * 0.1);
                const totalEarnings = roundToTwo(baseSalary + positionAllowance + overtimeTotal + fullAttendanceBonus + performanceBonus);

                const socialBase = Math.min(
                  Math.max(employee.socialBase ?? baseSalary, socialConfig.socialBaseMin),
                  socialConfig.socialBaseMax
                );
                const hfBase = Math.min(
                  Math.max(employee.housingFundBase ?? baseSalary, socialConfig.housingFundBaseMin),
                  socialConfig.housingFundBaseMax
                );
                const pensionInsurance = roundToTwo(socialBase * socialConfig.pensionPersonalRate);
                const medicalInsurance = roundToTwo(socialBase * socialConfig.medicalPersonalRate);
                const unemploymentInsurance = roundToTwo(socialBase * socialConfig.unemploymentPersonalRate);
                const housingFund = roundToTwo(hfBase * socialConfig.housingFundPersonalRate);
                const socialTotal = roundToTwo(pensionInsurance + medicalInsurance + unemploymentInsurance + housingFund);

                // 简化个税计算
                const monthIdx = historyMonths.indexOf(month);
                const monthNum = monthIdx + 4; // 4月=4, 5月=5, 6月=6
                const basicDeduction = 5000 * monthNum;
                const cumulativeSpecialDeduction = (profile ? (
                  profile.specialDeductionChildren +
                  profile.specialDeductionElder +
                  profile.specialDeductionHousing +
                  profile.specialDeductionEducation +
                  profile.specialDeductionMedical
                ) : 0) * monthNum;
                const cumulativeIncome = totalEarnings * monthNum;
                const cumulativeSocial = socialTotal * monthNum;
                const cumulativeTaxableIncome = Math.max(0, cumulativeIncome - cumulativeSocial - cumulativeSpecialDeduction - basicDeduction);

                let taxRate = 0, quickDeduction = 0;
                if (cumulativeTaxableIncome <= 36000) { taxRate = 0.03; quickDeduction = 0; }
                else if (cumulativeTaxableIncome <= 144000) { taxRate = 0.1; quickDeduction = 2520; }
                else if (cumulativeTaxableIncome <= 300000) { taxRate = 0.2; quickDeduction = 16920; }
                else if (cumulativeTaxableIncome <= 420000) { taxRate = 0.25; quickDeduction = 31920; }
                else if (cumulativeTaxableIncome <= 660000) { taxRate = 0.3; quickDeduction = 52920; }
                else if (cumulativeTaxableIncome <= 960000) { taxRate = 0.35; quickDeduction = 85920; }
                else { taxRate = 0.45; quickDeduction = 181920; }

                const cumulativeTax = roundToTwo(Math.max(0, cumulativeTaxableIncome * taxRate - quickDeduction));
                const individualTax = roundToTwo(Math.max(0, cumulativeTax - (monthIdx > 0 ? cumulativeTax * 0.5 : 0)));

                const attendanceDeduction = attendance?.deductionAmount ?? 0;
                const totalDeductions = roundToTwo(socialTotal + individualTax + attendanceDeduction);
                const netSalary = roundToTwo(totalEarnings - totalDeductions);

                const detailId = `PD-${month}-${employee.id}`;
                monthDetails.push({
                  id: detailId,
                  batchId,
                  employeeId: employee.id,
                  employeeNo: employee.employeeNo,
                  employeeName: employee.name,
                  name: employee.name,
                  department: employee.department,
                  month,
                  baseSalary,
                  positionAllowance,
                  overtimePay: overtimeTotal,
                  attendanceBonus: fullAttendanceBonus,
                  performanceBonus,
                  otherAllowance: 0,
                  totalGross: totalEarnings,
                  socialPension: pensionInsurance,
                  socialMedical: medicalInsurance,
                  socialUnemployment: unemploymentInsurance,
                  housingFund,
                  totalSocialHousing: socialTotal,
                  earnings: {
                    baseSalary,
                    positionAllowance,
                    overtimeNormal,
                    overtimeWeekend,
                    overtimeHoliday,
                    fullAttendanceBonus,
                    performanceBonus,
                    totalEarnings,
                  } as EarningItems,
                  deductions: {
                    pension: pensionInsurance,
                    medical: medicalInsurance,
                    unemployment: unemploymentInsurance,
                    socialTotal: roundToTwo(pensionInsurance + medicalInsurance + unemploymentInsurance),
                    housingFund,
                    individualTax,
                    attendanceDeduction,
                    otherDeductions: 0,
                    totalDeductions,
                  } as DeductionItems,
                  cumulativeIncome,
                  cumulativeDeduction: cumulativeSocial,
                  cumulativeSpecialDeduction,
                  cumulativeBasicDeduction: basicDeduction,
                  cumulativeTaxableIncome,
                  cumulativeTax,
                  cumulativePrepaidTax: roundToTwo(cumulativeTax - individualTax),
                  currentTax: individualTax,
                  attendanceDeduction: attendanceDeduction,
                  otherDeduction: 0,
                  totalDeduction: totalDeductions,
                  netSalary,
                  totalNet: netSalary,
                  remark: '',
                } as PayrollDetail);
              }

              const totalGross = monthDetails.reduce((s, d) => s + (d.totalGross ?? 0), 0);
              const totalNet = monthDetails.reduce((s, d) => s + (d.totalNet ?? d.netSalary ?? 0), 0);
              const totalTax = monthDetails.reduce((s, d) => s + (d.currentTax ?? 0), 0);
              const totalSocial = monthDetails.reduce((s, d) => s + (d.totalSocialHousing ?? 0), 0);

              allNewBatches.push({
                id: batchId,
                month,
                status: month === '2026-06' ? 'calculated' : 'locked',
                totalEmployees: monthDetails.length,
                totalGross: roundToTwo(totalGross),
                totalNet: roundToTwo(totalNet),
                totalTax: roundToTwo(totalTax),
                totalSocial: roundToTwo(totalSocial),
                totalHousingFund: roundToTwo(monthDetails.reduce((s, d) => s + (d.housingFund ?? 0), 0)),
                createTime: new Date().toISOString(),
                calculateTime: new Date().toISOString(),
                lockTime: month !== '2026-06' ? new Date().toISOString() : undefined,
                releaseTime: month !== '2026-06' ? new Date().toISOString() : undefined,
                operator: '系统初始化',
              });

              allNewDetails.push(...monthDetails);

              // 为每个已锁定的月份生成工资条
              if (month !== '2026-06') {
                for (const detail of monthDetails) {
                  allNewPayslips.push({
                    id: `PS-${month}-${detail.employeeId}`,
                    batchId,
                    payrollDetailId: detail.id,
                    employeeId: detail.employeeId,
                    employeeNo: detail.employeeNo,
                    month,
                    status: Math.random() > 0.3 ? 'confirmed' : (Math.random() > 0.5 ? 'read' : 'unread'),
                    sentAt: new Date().toISOString(),
                    readTime: Math.random() > 0.3 ? new Date().toISOString() : undefined,
                    confirmTime: Math.random() > 0.6 ? new Date().toISOString() : undefined,
                    questions: [],
                  } as Payslip);
                }
              } else {
                // 当月也生成工资条但状态为未读
                for (const detail of monthDetails) {
                  allNewPayslips.push({
                    id: `PS-${month}-${detail.employeeId}`,
                    batchId,
                    payrollDetailId: detail.id,
                    employeeId: detail.employeeId,
                    employeeNo: detail.employeeNo,
                    month,
                    status: 'unread',
                    sentAt: new Date().toISOString(),
                    questions: [],
                  } as Payslip);
                }
              }
            }

            storedBatches = allNewBatches;
            storedDetails = allNewDetails;
            storedPayslips = allNewPayslips;
            setStorage('payrollBatches', storedBatches);
            setStorage('payrollDetails', storedDetails);
            setStorage('payslips', storedPayslips);
          }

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
            // 优先从employees列表中查找真实员工数据，确保和工资条关联
            const realEmployee = employees.find(
              (e) => e.employeeNo.toUpperCase() === mockUserKey
            );
            const dept = realEmployee
              ? departments.find((d) => d.id === realEmployee.departmentId)
              : undefined;
            const userInfo: UserInfo = {
              id: realEmployee?.id || mockUser.id,
              employeeId: realEmployee?.employeeNo || mockUser.employeeId,
              name: realEmployee?.name || mockUser.name,
              role: determinedRole,
              department: dept?.name || realEmployee?.department || mockUser.department,
              avatar: realEmployee
                ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(realEmployee.name)}`
                : mockUser.avatar,
            };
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

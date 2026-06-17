export type UserRole = 'admin' | 'hr' | 'finance' | 'employee' | 'manager';

export interface UserInfo {
  id: string;
  employeeId: string;
  name: string;
  role: UserRole;
  department: string;
  avatar: string;
}

export interface Department {
  id: string;
  name: string;
}

export type PositionLevel = 'commissioner' | 'supervisor' | 'manager' | 'director' | 'vp';

export interface SalaryProfile {
  id?: string;
  employeeId?: string;
  baseSalary: number;
  positionAllowance: number;
  socialBase: number;
  housingFundBase: number;
  effectiveDate: string;
}

export interface Employee {
  id: string;
  employeeNo: string;
  name: string;
  gender: 'male' | 'female';
  departmentId: string;
  department?: string;
  position: PositionLevel | string;
  hireDate: string;
  status: 'active' | 'resigned' | 'probation';
  idCard: string;
  phone: string;
  bankCard: string;
  bankAccount?: string;
  bankName: string;
  salaryProfile?: SalaryProfile;
  baseSalary?: number;
  positionAllowance?: number;
  socialBase?: number;
  housingFundBase?: number;
  housingFundRatio?: number;
  fullAttendanceBonus?: number;
  performanceBonus?: number;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  month: string;
  workDays: number;
  standardDays: number;
  overtimeWeekday: number;
  overtimeWeekend: number;
  overtimeHoliday: number;
  leaveSick: number;
  leavePersonal: number;
  leaveAnnual: number;
  lateTimes: number;
  earlyLeaveTimes: number;
  absenceDays: number;
  deductionAmount: number;
}

export interface Attendance {
  id: string;
  employeeId: string;
  employeeNo?: string;
  month: string;
  workDays: number;
  standardDays?: number;
  overtimeNormalHours?: number;
  overtimeWeekendHours?: number;
  overtimeHolidayHours?: number;
  absentDays?: number;
  leaveDays?: number;
  isFullAttendance?: boolean;
  overtimeWeekday?: number;
  overtimeWeekend?: number;
  overtimeHoliday?: number;
  leaveSick?: number;
  leavePersonal?: number;
  leaveAnnual?: number;
  lateTimes?: number;
  earlyLeaveTimes?: number;
  absenceDays?: number;
  deductionAmount?: number;
}

export type DeductionType = 'children_education' | 'housing_loan' | 'housing_rent' | 'elderly_support' | 'continuing_education' | 'serious_illness';

export interface SpecialDeduction {
  id: string;
  employeeId: string;
  type: DeductionType;
  monthlyAmount: number;
  startMonth: string;
  endMonth: string;
  status: 'pending' | 'approved' | 'rejected';
  remark: string;
  attachments: string[];
  applyDate: string;
  reviewDate?: string;
  reviewRemark?: string;
}

export interface Deduction {
  id: string;
  employeeId: string;
  employeeNo?: string;
  month: string;
  type: 'fine' | 'loan' | 'insurance' | 'other' | string;
  amount: number;
  description?: string;
}

export interface PayrollProfile {
  id?: string;
  employeeId: string;
  specialDeductionChildren?: number;
  specialDeductionElder?: number;
  specialDeductionHousing?: number;
  specialDeductionEducation?: number;
  specialDeductionMedical?: number;
  specialDeductionInfant?: number;
}

export interface EarningItems {
  baseSalary: number;
  positionAllowance: number;
  overtimeNormal: number;
  overtimeWeekend: number;
  overtimeHoliday: number;
  fullAttendanceBonus: number;
  performanceBonus: number;
  totalEarnings: number;
}

export interface DeductionItems {
  pension: number;
  medical: number;
  unemployment: number;
  housingFund: number;
  socialTotal: number;
  individualTax: number;
  attendanceDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
}

export interface PayrollBatch {
  id: string;
  month: string;
  status: 'pending' | 'calculating' | 'calculated' | 'reviewing' | 'locked' | 'released' | 'draft' | 'approved' | 'paid';
  totalEmployees: number;
  totalGross?: number;
  totalNet?: number;
  totalTax?: number;
  totalSocial?: number;
  totalHousingFund?: number;
  totalEarnings?: number;
  totalDeductions?: number;
  totalNetSalary?: number;
  createTime?: string;
  calculateTime?: string;
  lockTime?: string;
  releaseTime?: string;
  operator?: string;
  createdAt?: string;
  approvedAt?: string;
  paidAt?: string;
}

export interface PayrollDetail {
  id: string;
  batchId: string;
  month?: string;
  employeeId: string;
  employeeNo: string;
  employeeName?: string;
  name?: string;
  department: string;
  position?: string;
  bankAccount?: string;
  bankName?: string;
  earnings?: EarningItems;
  deductions?: DeductionItems;
  netSalary?: number;
  createdAt?: string;
  baseSalary?: number;
  positionAllowance?: number;
  overtimePay?: number;
  attendanceBonus?: number;
  performanceBonus?: number;
  otherAllowance?: number;
  totalGross?: number;
  socialPension?: number;
  socialMedical?: number;
  socialUnemployment?: number;
  housingFund?: number;
  totalSocialHousing?: number;
  cumulativeIncome?: number;
  cumulativeDeduction?: number;
  cumulativeSpecialDeduction?: number;
  cumulativeBasicDeduction?: number;
  cumulativeTaxableIncome?: number;
  cumulativeTax?: number;
  cumulativePrepaidTax?: number;
  currentTax?: number;
  attendanceDeduction?: number;
  otherDeduction?: number;
  totalDeduction?: number;
  totalNet?: number;
  remark?: string;
}

export interface TaxCalculationInput {
  employeeId?: string;
  currentMonth?: number;
  monthlyIncome?: number[];
  monthlySocialHousing?: number[];
  monthlySpecialDeduction?: number[];
  cumulativeIncome?: number;
  cumulativeSocialInsurance?: number;
  cumulativeHousingFund?: number;
  cumulativeSpecialDeduction?: number;
  cumulativePaidTax?: number;
  monthCount?: number;
}

export interface TaxCalculationResult {
  cumulativeTaxableIncome?: number;
  applicableRate?: number;
  quickDeduction: number;
  cumulativeTax: number;
  currentMonthTax?: number;
  taxableIncome?: number;
  monthlyTax?: number;
  appliedRate?: number;
}

export interface PayslipQuestion {
  id: string;
  question: string;
  questionTime: string;
  reply?: string;
  replyTime?: string;
  replier?: string;
}

export interface Payslip {
  id: string;
  batchId: string;
  payrollDetailId?: string;
  employeeId: string;
  employeeNo?: string;
  month: string;
  status: 'unread' | 'read' | 'questioned' | 'replied' | 'confirmed';
  readTime?: string;
  confirmTime?: string;
  encryptKey?: string;
  viewToken?: string;
  viewedAt?: string;
  confirmedAt?: string;
  sentAt?: string;
  questions?: PayslipQuestion[];
}

export type BankType = 'ICBC' | 'CCB' | 'CMB' | 'ABC' | 'BOC' | 'BOCOM' | 'icbc' | 'ccb' | 'cmb' | 'boc' | 'abc' | 'bocom';

export interface BankTemplateConfig {
  id?: string;
  bankCode: BankType;
  bankName: string;
  fileFormat: 'txt' | 'excel' | 'csv';
  encoding: 'utf-8' | 'gbk';
  fieldMapping: Record<string, string>;
  headerFormat?: string;
  footerFormat?: string;
  separator?: string;
}

export interface BankPaymentRecord {
  employeeNo: string;
  name: string;
  bankAccount: string;
  amount: number;
  remark: string;
}

export interface BankPaymentItem {
  employeeNo: string;
  employeeName: string;
  bankCard: string;
  bankName: string;
  amount: number;
  remark: string;
}

export interface BankPaymentResult {
  fileName: string;
  totalCount?: number;
  totalAmount: number;
  fileContent?: string;
  downloadUrl?: string;
  bankCode?: BankType;
  bankName?: string;
  batchId?: string;
  totalRecords?: number;
  records?: BankPaymentRecord[];
  content?: string;
  encoding?: string;
}

export interface BankLog {
  id: string;
  batchId: string;
  bankCode: BankType;
  fileName: string;
  totalRecords: number;
  totalAmount: number;
  createdAt: string;
  operator: string;
}

export interface CostTrendItem {
  month: string;
  totalCost: number;
  headcount: number;
  perCapita: number;
  baseSalaryCost: number;
  allowanceCost: number;
  socialCost: number;
  housingFundCost: number;
  taxCost: number;
}

export interface DepartmentCostItem {
  departmentId: string;
  departmentName: string;
  headcount: number;
  totalCost: number;
  perCapita: number;
  yearOnYear: number;
  monthOnMonth: number;
}

export interface TaxRate {
  level: number;
  minIncome?: number;
  maxIncome?: number | null;
  lowerBound?: number;
  upperBound?: number | null;
  rate: number;
  quickDeduction: number;
}

export interface SocialInsuranceConfig {
  pensionPersonalRate: number;
  pensionCompanyRate: number;
  medicalPersonalRate: number;
  medicalCompanyRate: number;
  unemploymentPersonalRate: number;
  unemploymentCompanyRate: number;
  injuryCompanyRate: number;
  maternityCompanyRate: number;
  housingFundPersonalRate: number;
  housingFundCompanyRate: number;
  socialBaseMin: number;
  socialBaseMax: number;
  housingFundBaseMin: number;
  housingFundBaseMax: number;
}

export type SocialConfig = SocialInsuranceConfig & {
  pensionRatio?: number;
  medicalRatio?: number;
  unemploymentRatio?: number;
  injuryRatio?: number;
  maternityRatio?: number;
  socialMinBase?: number;
  socialMaxBase?: number;
  housingFundMinBase?: number;
  housingFundMaxBase?: number;
};

export interface DepartmentStat {
  department: string;
  employeeCount: number;
  totalNetSalary: number;
  averageNetSalary: number;
}

export interface PayrollSummary {
  totalEmployees: number;
  totalBaseSalary: number;
  totalOvertimePay: number;
  totalBonuses: number;
  totalEarnings: number;
  totalSocialInsurance: number;
  totalHousingFund: number;
  totalTax: number;
  totalDeductions: number;
  totalNetSalary: number;
  departmentStats: DepartmentStat[];
}

export interface PaginatedResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LoginRequest {
  employeeId: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  token: string;
  user: UserInfo;
}

export interface QuickPayslipCheckRequest {
  employeeId: string;
  lastFourDigits: string;
  month: string;
}

export interface AttendanceImportResult {
  success: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export interface CalculateResult {
  batchId: string;
  month?: string;
  calculatedCount?: number;
  warningCount?: number;
  warnings?: { employeeId: string; message: string }[];
  totalGross?: number;
  totalNet?: number;
  details?: PayrollDetail[];
  summary?: PayrollSummary;
}

export type EmployeeListResponse = PaginatedResponse<Employee>;

export interface StorageKeyMap {
  employees: Employee[];
  attendances: Attendance[];
  deductions: Deduction[];
  payrollBatches: PayrollBatch[];
  payrollDetails: PayrollDetail[];
  payslips: Payslip[];
  bankLogs: BankLog[];
}

export type StorageKey = keyof StorageKeyMap;

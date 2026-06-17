import { calculateCumulativeTax } from '@/services/taxService';
import {
  getStorage,
  setStorage,
} from '@/services/storageService';
import type {
  Employee,
  Attendance,
  Deduction,
  PayrollProfile,
  SocialConfig,
  EarningItems,
  DeductionItems,
  PayrollDetail,
  PayrollBatch,
  CalculateResult,
  PayrollSummary,
  DepartmentStat,
} from '@/types';

const STANDARD_WORK_DAYS = 21.75;
const STANDARD_WORK_HOURS = 8;

interface CalculatePayrollBatchParams {
  month: string;
  employees: Employee[];
  attendances: Attendance[];
  deductions: Deduction[];
  profiles: PayrollProfile[];
  socialConfig: SocialConfig;
}

export function calculatePayrollBatch(
  params: CalculatePayrollBatchParams
): CalculateResult {
  const {
    month,
    employees,
    attendances,
    deductions,
    profiles,
    socialConfig,
  } = params;

  const batchId = generateBatchId(month);
  const details: PayrollDetail[] = [];
  const previousDetails = getStorage<PayrollDetail[]>('payrollDetails', []);
  const monthCount = calculateMonthCount(month);

  for (const employee of employees) {
    if (employee.status !== 'active') continue;

    const attendance = attendances.find(
      (a) => a.employeeId === employee.id && a.month === month
    );
    const employeeDeductions = deductions.filter(
      (d) => d.employeeId === employee.id && d.month === month
    );
    const profile = profiles.find((p) => p.employeeId === employee.id);
    const prevEmployeeDetails = previousDetails.filter(
      (d) => d.employeeId === employee.id
    );

    const earnings = calculateEarnings(employee, attendance);
    const socialAndHousing = calculateSocialAndHousing(
      employee,
      socialConfig
    );
    const attendanceDeduction = calculateAttendanceDeduction(
      employee,
      attendance
    );
    const otherDeductions = employeeDeductions.reduce(
      (sum, d) => sum + d.amount,
      0
    );

    const cumulativeIncome =
      prevEmployeeDetails.reduce((sum, d) => sum + (d.earnings?.totalEarnings ?? d.totalGross ?? 0), 0) +
      earnings.totalEarnings;

    const cumulativeSocialInsurance =
      prevEmployeeDetails.reduce(
        (sum, d) => sum + ((d.deductions?.socialTotal ?? d.totalSocialHousing ?? 0) - (d.deductions?.housingFund ?? d.housingFund ?? 0)),
        0
      ) +
      (socialAndHousing.socialTotal - socialAndHousing.housingFund);

    const cumulativeHousingFund =
      prevEmployeeDetails.reduce((sum, d) => sum + (d.deductions?.housingFund ?? d.housingFund ?? 0), 0) +
      socialAndHousing.housingFund;

    const cumulativeSpecialDeduction = calculateCumulativeSpecialDeduction(
      profile,
      monthCount
    );

    const cumulativePaidTax = prevEmployeeDetails.reduce(
      (sum, d) => sum + (d.deductions?.individualTax ?? d.currentTax ?? 0),
      0
    );

    const taxResult = calculateCumulativeTax({
      cumulativeIncome,
      cumulativeSocialInsurance,
      cumulativeHousingFund,
      cumulativeSpecialDeduction,
      cumulativePaidTax,
      monthCount,
    });

    const deductionItems: DeductionItems = {
      pension: socialAndHousing.pension,
      medical: socialAndHousing.medical,
      unemployment: socialAndHousing.unemployment,
      housingFund: socialAndHousing.housingFund,
      socialTotal: socialAndHousing.socialTotal,
      individualTax: taxResult.monthlyTax ?? 0,
      attendanceDeduction,
      otherDeductions,
      totalDeductions: roundToTwo(
        socialAndHousing.socialTotal +
          (taxResult.monthlyTax ?? 0) +
          attendanceDeduction +
          otherDeductions
      ),
    };

    const netSalary = roundToTwo(
      earnings.totalEarnings - deductionItems.totalDeductions
    );

    const detail: PayrollDetail = {
      id: generateId(),
      batchId,
      month,
      employeeId: employee.id,
      employeeNo: employee.employeeNo,
      name: employee.name,
      department: employee.department ?? employee.departmentId,
      position: employee.position as string,
      bankAccount: employee.bankAccount ?? employee.bankCard,
      bankName: employee.bankName,
      earnings,
      deductions: deductionItems,
      cumulativeIncome,
      cumulativeTax: taxResult.cumulativeTax,
      netSalary,
      remark: '',
      createdAt: new Date().toISOString(),
      baseSalary: earnings.baseSalary,
      positionAllowance: earnings.positionAllowance,
      overtimePay: earnings.overtimeNormal + earnings.overtimeWeekend + earnings.overtimeHoliday,
      performanceBonus: earnings.performanceBonus,
      otherAllowance: 0,
      totalGross: earnings.totalEarnings,
      socialPension: socialAndHousing.pension,
      socialMedical: socialAndHousing.medical,
      socialUnemployment: socialAndHousing.unemployment,
      housingFund: socialAndHousing.housingFund,
      totalSocialHousing: socialAndHousing.socialTotal,
      currentTax: taxResult.monthlyTax ?? 0,
      attendanceDeduction,
      otherDeduction: otherDeductions,
      totalDeduction: deductionItems.totalDeductions,
      totalNet: netSalary,
      employeeName: employee.name,
    };

    details.push(detail);
  }

  const summary = getPayrollSummaryFromDetails(details);

  const allDetails = [...previousDetails, ...details];
  setStorage('payrollDetails', allDetails);

  const batches = getStorage<PayrollBatch[]>('payrollBatches', []);
  const batch: PayrollBatch = {
    id: batchId,
    month,
    totalEmployees: summary.totalEmployees,
    totalEarnings: summary.totalEarnings,
    totalDeductions: summary.totalDeductions,
    totalNetSalary: summary.totalNetSalary,
    status: 'draft',
    createdAt: new Date().toISOString(),
    totalGross: summary.totalEarnings,
    totalNet: summary.totalNetSalary,
    totalTax: summary.totalTax,
    totalSocial: summary.totalSocialInsurance,
    totalHousingFund: summary.totalHousingFund,
  };
  batches.push(batch);
  setStorage('payrollBatches', batches);

  return {
    batchId,
    month,
    details,
    summary,
  };
}

export function getPayrollSummary(batchId: string): PayrollSummary | null {
  const details = getStorage<PayrollDetail[]>('payrollDetails', []);
  const batchDetails = details.filter((d) => d.batchId === batchId);

  if (batchDetails.length === 0) return null;

  return getPayrollSummaryFromDetails(batchDetails);
}

function getPayrollSummaryFromDetails(
  details: PayrollDetail[]
): PayrollSummary {
  const totalEmployees = details.length;
  const totalBaseSalary = sumField(details, (d) => d.earnings?.baseSalary ?? d.baseSalary ?? 0);
  const totalOvertimePay = sumField(
    details,
    (d) =>
      (d.earnings?.overtimeNormal ?? 0) +
      (d.earnings?.overtimeWeekend ?? 0) +
      (d.earnings?.overtimeHoliday ?? 0)
  );
  const totalBonuses = sumField(
    details,
    (d) => (d.earnings?.fullAttendanceBonus ?? 0) + (d.earnings?.performanceBonus ?? d.performanceBonus ?? 0)
  );
  const totalEarnings = sumField(details, (d) => d.earnings?.totalEarnings ?? d.totalGross ?? 0);
  const totalSocialInsurance = sumField(
    details,
    (d) => (d.deductions?.socialTotal ?? d.totalSocialHousing ?? 0) - (d.deductions?.housingFund ?? d.housingFund ?? 0)
  );
  const totalHousingFund = sumField(details, (d) => d.deductions?.housingFund ?? d.housingFund ?? 0);
  const totalTax = sumField(details, (d) => d.deductions?.individualTax ?? d.currentTax ?? 0);
  const totalDeductions = sumField(details, (d) => d.deductions?.totalDeductions ?? d.totalDeduction ?? 0);
  const totalNetSalary = sumField(details, (d) => d.netSalary ?? d.totalNet ?? 0);

  const deptMap = new Map<string, { count: number; total: number }>();
  for (const d of details) {
    const dept = d.department;
    const existing = deptMap.get(dept) || { count: 0, total: 0 };
    deptMap.set(dept, {
      count: existing.count + 1,
      total: existing.total + (d.netSalary ?? d.totalNet ?? 0),
    });
  }

  const departmentStats: DepartmentStat[] = Array.from(deptMap.entries()).map(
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
}

function calculateEarnings(
  employee: Employee,
  attendance?: Attendance
): EarningItems {
  const actualWorkDays = attendance?.workDays ?? STANDARD_WORK_DAYS;
  const baseSalaryAmount = employee.baseSalary ?? employee.salaryProfile?.baseSalary ?? 0;
  const positionAllowanceAmount = employee.positionAllowance ?? employee.salaryProfile?.positionAllowance ?? 0;
  const dailyRate = baseSalaryAmount / STANDARD_WORK_DAYS;
  const hourlyRate = dailyRate / STANDARD_WORK_HOURS;

  const baseSalary = roundToTwo(dailyRate * actualWorkDays);
  const positionAllowance = roundToTwo(positionAllowanceAmount);

  const overtimeNormal = roundToTwo(
    hourlyRate * 1.5 * (attendance?.overtimeNormalHours ?? attendance?.overtimeWeekday ?? 0)
  );
  const overtimeWeekend = roundToTwo(
    hourlyRate * 2 * (attendance?.overtimeWeekendHours ?? attendance?.overtimeWeekend ?? 0)
  );
  const overtimeHoliday = roundToTwo(
    hourlyRate * 3 * (attendance?.overtimeHolidayHours ?? attendance?.overtimeHoliday ?? 0)
  );

  const fullAttendanceBonus =
    attendance?.isFullAttendance ? roundToTwo(employee.fullAttendanceBonus ?? 0) : 0;
  const performanceBonus = roundToTwo(employee.performanceBonus ?? 0);

  const totalEarnings = roundToTwo(
    baseSalary +
      positionAllowance +
      overtimeNormal +
      overtimeWeekend +
      overtimeHoliday +
      fullAttendanceBonus +
      performanceBonus
  );

  return {
    baseSalary,
    positionAllowance,
    overtimeNormal,
    overtimeWeekend,
    overtimeHoliday,
    fullAttendanceBonus,
    performanceBonus,
    totalEarnings,
  };
}

function calculateSocialAndHousing(
  employee: Employee,
  config: SocialConfig
): {
  pension: number;
  medical: number;
  unemployment: number;
  housingFund: number;
  socialTotal: number;
} {
  const socialBaseAmount = employee.socialBase ?? employee.salaryProfile?.socialBase ?? 0;
  const housingBaseAmount = employee.housingFundBase ?? employee.salaryProfile?.housingFundBase ?? 0;

  const socialMin = config.socialMinBase ?? config.socialBaseMin ?? 0;
  const socialMax = config.socialMaxBase ?? config.socialBaseMax ?? Number.MAX_SAFE_INTEGER;
  const housingMin = config.housingFundMinBase ?? config.housingFundBaseMin ?? 0;
  const housingMax = config.housingFundMaxBase ?? config.housingFundBaseMax ?? Number.MAX_SAFE_INTEGER;

  const socialBase = clamp(socialBaseAmount, socialMin, socialMax);
  const housingBase = clamp(housingBaseAmount, housingMin, housingMax);

  const pensionRatio = config.pensionRatio ?? config.pensionPersonalRate ?? 0;
  const medicalRatio = config.medicalRatio ?? config.medicalPersonalRate ?? 0;
  const unemploymentRatio = config.unemploymentRatio ?? config.unemploymentPersonalRate ?? 0;
  const housingRatio = employee.housingFundRatio ?? config.housingFundPersonalRate ?? 0;

  const pension = roundToTwo(socialBase * pensionRatio);
  const medical = roundToTwo(socialBase * medicalRatio);
  const unemployment = roundToTwo(socialBase * unemploymentRatio);
  const housingFund = roundToTwo(housingBase * housingRatio);

  const socialTotal = roundToTwo(
    pension + medical + unemployment + housingFund
  );

  return {
    pension,
    medical,
    unemployment,
    housingFund,
    socialTotal,
  };
}

function calculateAttendanceDeduction(
  employee: Employee,
  attendance?: Attendance
): number {
  if (!attendance) return 0;

  const baseSalaryAmount = employee.baseSalary ?? employee.salaryProfile?.baseSalary ?? 0;
  const dailyRate = baseSalaryAmount / STANDARD_WORK_DAYS;
  const absentDays = attendance.absentDays ?? attendance.absenceDays ?? 0;
  const leaveDays = attendance.leaveDays ?? (attendance.leaveSick ?? 0) + (attendance.leavePersonal ?? 0);

  const absentDeduction = dailyRate * absentDays * 2;
  const leaveDeduction = dailyRate * leaveDays;

  return roundToTwo(absentDeduction + leaveDeduction);
}

function calculateCumulativeSpecialDeduction(
  profile: PayrollProfile | undefined,
  monthCount: number
): number {
  if (!profile) return 0;

  const monthlySpecial =
    (profile.specialDeductionChildren ?? 0) +
    (profile.specialDeductionElder ?? 0) +
    (profile.specialDeductionHousing ?? 0) +
    (profile.specialDeductionEducation ?? 0) +
    (profile.specialDeductionMedical ?? 0) +
    (profile.specialDeductionInfant ?? 0);

  return monthlySpecial * monthCount;
}

function sumField(
  items: PayrollDetail[],
  selector: (item: PayrollDetail) => number
): number {
  return roundToTwo(items.reduce((sum, item) => sum + selector(item), 0));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function calculateMonthCount(month: string): number {
  const [yearStr, monthStr] = month.split('-');
  const year = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  if (year < currentYear) {
    return 12;
  } else if (year === currentYear) {
    return Math.min(m, currentMonth);
  }
  return 1;
}

function generateBatchId(month: string): string {
  return `PB-${month}-${Date.now().toString(36).toUpperCase()}`;
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

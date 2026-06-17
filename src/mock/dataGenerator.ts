import dayjs from 'dayjs';

export interface Department {
  id: string;
  name: string;
}

export type PositionLevel = 'commissioner' | 'supervisor' | 'manager' | 'director' | 'vp';

export const POSITION_LABELS: Record<PositionLevel, string> = {
  commissioner: '专员',
  supervisor: '主管',
  manager: '经理',
  director: '总监',
  vp: 'VP',
};

export interface Employee {
  id: string;
  employeeNo: string;
  name: string;
  gender: 'male' | 'female';
  departmentId: string;
  position: PositionLevel;
  hireDate: string;
  status: 'active' | 'resigned';
  idCard: string;
  phone: string;
  bankCard: string;
  bankName: string;
}

export interface SalaryProfile {
  id: string;
  employeeId: string;
  baseSalary: number;
  positionAllowance: number;
  socialBase: number;
  housingFundBase: number;
  effectiveDate: string;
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

export type DeductionType =
  | 'children_education'
  | 'housing_loan'
  | 'housing_rent'
  | 'elderly_support'
  | 'continuing_education'
  | 'serious_illness';

export const DEDUCTION_LABELS: Record<DeductionType, string> = {
  children_education: '子女教育',
  housing_loan: '住房贷款利息',
  housing_rent: '住房租金',
  elderly_support: '赡养老人',
  continuing_education: '继续教育',
  serious_illness: '大病医疗',
};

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

export interface TaxRate {
  level: number;
  minIncome: number;
  maxIncome: number;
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

export type BankType = 'icbc' | 'ccb' | 'cmb' | 'boc' | 'abc' | 'bocom';

export interface BankTemplateConfig {
  id: string;
  bankCode: BankType;
  bankName: string;
  fileFormat: 'txt' | 'excel' | 'csv';
  encoding: 'utf-8' | 'gbk';
  fieldMapping: Record<string, string>;
  headerFormat?: string;
  footerFormat?: string;
  separator?: string;
}

export interface MockData {
  departments: Department[];
  employees: Employee[];
  salaryProfiles: SalaryProfile[];
  attendanceRecords: AttendanceRecord[];
  specialDeductions: SpecialDeduction[];
  taxRates: TaxRate[];
  socialConfig: SocialInsuranceConfig;
  bankTemplates: BankTemplateConfig[];
  generatedAt: string;
}

const STORAGE_KEY = 'payroll_mock_data';

const SURNAME_LIST = [
  '王', '李', '张', '刘', '陈', '杨', '黄', '赵', '周', '吴',
  '徐', '孙', '马', '朱', '胡', '郭', '何', '林', '罗', '高',
  '郑', '梁', '谢', '宋', '唐', '许', '韩', '冯', '邓', '曹',
  '彭', '曾', '萧', '田', '董', '袁', '潘', '于', '蒋', '蔡',
  '余', '杜', '叶', '程', '苏', '魏', '吕', '丁', '任', '沈',
];

const GIVEN_NAME_LIST_MALE = [
  '伟', '强', '磊', '洋', '勇', '军', '杰', '涛', '超', '明',
  '刚', '平', '辉', '鹏', '华', '飞', '林', '浩', '宇', '凯',
  '健', '俊', '帆', '鹏', '博', '鑫', '毅', '峰', '磊', '阳',
  '晨', '辰', '然', '睿', '翔', '志', '远', '立', '建', '文',
];

const GIVEN_NAME_LIST_FEMALE = [
  '芳', '娜', '敏', '静', '丽', '强', '磊', '洋', '艳', '勇',
  '军', '杰', '娟', '涛', '明', '秀英', '霞', '平', '刚', '桂英',
  '雪', '琳', '婷', '欣', '怡', '慧', '颖', '佳', '悦', '璐',
  '瑶', '玲', '洁', '红', '梅', '兰', '竹', '云', '琴', '晶',
];

const BANK_CONFIGS = [
  { code: 'icbc' as BankType, name: '中国工商银行', prefix: '622202' },
  { code: 'ccb' as BankType, name: '中国建设银行', prefix: '622700' },
  { code: 'cmb' as BankType, name: '招商银行', prefix: '622588' },
  { code: 'boc' as BankType, name: '中国银行', prefix: '621661' },
  { code: 'abc' as BankType, name: '中国农业银行', prefix: '622848' },
  { code: 'bocom' as BankType, name: '交通银行', prefix: '622260' },
];

const DEPARTMENT_NAMES = [
  '技术部', '产品部', '市场部', '销售部', '人力资源部',
  '财务部', '行政部', '法务部', '运营部', '客服部',
];

const AREA_CODES = [
  '110101', '110102', '110105', '310101', '310104',
  '310105', '320102', '320104', '320106', '330102',
  '330106', '440103', '440104', '440106', '510104',
  '510107', '420102', '420106', '610102', '610103',
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number = 2): number {
  const value = Math.random() * (max - min) + min;
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomWeightedPick<T extends string>(weights: Record<T, number>): T {
  const entries = Object.entries(weights) as [T, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let random = Math.random() * total;
  for (const [key, weight] of entries) {
    random -= weight;
    if (random <= 0) return key;
  }
  return entries[entries.length - 1][0];
}

function generateId(prefix: string, index: number, length: number = 4): string {
  return `${prefix}${String(index).padStart(length, '0')}`;
}

function generateChineseName(gender: 'male' | 'female'): string {
  const surname = randomPick(SURNAME_LIST);
  const nameList = gender === 'male' ? GIVEN_NAME_LIST_MALE : GIVEN_NAME_LIST_FEMALE;
  const useTwoChars = Math.random() > 0.4;
  if (useTwoChars) {
    const first = randomPick(nameList);
    const second = randomPick(nameList);
    return `${surname}${first}${second}`;
  }
  return `${surname}${randomPick(nameList)}`;
}

function generatePhone(): string {
  const prefixes = ['138', '139', '136', '137', '150', '151', '152', '158', '159', '186', '187', '188', '189', '135', '182'];
  let phone = randomPick(prefixes);
  for (let i = 0; i < 8; i++) {
    phone += randomInt(0, 9).toString();
  }
  return phone;
}

function generateIdCard(): string {
  const areaCode = randomPick(AREA_CODES);
  const birthYear = randomInt(1975, 2002);
  const birthMonth = randomInt(1, 12);
  const birthDay = randomInt(1, 28);
  const birthDate = `${birthYear}${String(birthMonth).padStart(2, '0')}${String(birthDay).padStart(2, '0')}`;
  const sequence = String(randomInt(1, 999)).padStart(3, '0');
  const partialId = `${areaCode}${birthDate}${sequence}`;

  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += parseInt(partialId[i]) * weights[i];
  }
  return `${partialId}${checkCodes[sum % 11]}`;
}

function generateBankCard(bankCode: BankType): string {
  const bank = BANK_CONFIGS.find(b => b.code === bankCode)!;
  let card = bank.prefix;
  for (let i = 0; i < 13; i++) {
    card += randomInt(0, 9).toString();
  }
  return card;
}

function generateHireDate(): string {
  const start = dayjs('2015-01-01');
  const end = dayjs('2025-12-31');
  const diffDays = end.diff(start, 'day');
  const randomDays = randomInt(0, diffDays);
  return start.add(randomDays, 'day').format('YYYY-MM-DD');
}

export function generateDepartments(): Department[] {
  return DEPARTMENT_NAMES.map((name, index) => ({
    id: generateId('DEPT', index + 1, 3),
    name,
  }));
}

export function generateEmployees(count: number, departments: Department[]): Employee[] {
  const employees: Employee[] = [];
  const positionWeights: Record<PositionLevel, number> = {
    commissioner: 40,
    supervisor: 25,
    manager: 20,
    director: 10,
    vp: 5,
  };
  const statusWeights: Record<'active' | 'resigned', number> = {
    active: 85,
    resigned: 15,
  };

  for (let i = 0; i < count; i++) {
    const gender: 'male' | 'female' = Math.random() > 0.5 ? 'male' : 'female';
    const bankInfo = randomPick(BANK_CONFIGS);
    employees.push({
      id: generateId('EMP', i + 1),
      employeeNo: `EMP${String(i + 1).padStart(4, '0')}`,
      name: generateChineseName(gender),
      gender,
      departmentId: randomPick(departments).id,
      position: randomWeightedPick(positionWeights),
      hireDate: generateHireDate(),
      status: randomWeightedPick(statusWeights),
      idCard: generateIdCard(),
      phone: generatePhone(),
      bankCard: generateBankCard(bankInfo.code),
      bankName: bankInfo.name,
    });
  }
  return employees;
}

export function generateSalaryProfiles(employees: Employee[], socialConfig: SocialInsuranceConfig): SalaryProfile[] {
  const salaryRanges: Record<PositionLevel, { min: number; max: number }> = {
    commissioner: { min: 5000, max: 12000 },
    supervisor: { min: 12000, max: 20000 },
    manager: { min: 20000, max: 30000 },
    director: { min: 30000, max: 45000 },
    vp: { min: 45000, max: 60000 },
  };
  const allowanceRatios: Record<PositionLevel, number> = {
    commissioner: 0.1,
    supervisor: 0.15,
    manager: 0.2,
    director: 0.25,
    vp: 0.3,
  };

  return employees.map((emp, index) => {
    const range = salaryRanges[emp.position];
    const baseSalary = Math.round(randomInt(range.min, range.max) / 100) * 100;
    const positionAllowance = Math.round(baseSalary * allowanceRatios[emp.position] / 100) * 100;
    const socialBase = Math.min(
      Math.max(baseSalary, socialConfig.socialBaseMin),
      socialConfig.socialBaseMax
    );
    const housingFundBase = Math.min(
      Math.max(baseSalary, socialConfig.housingFundBaseMin),
      socialConfig.housingFundBaseMax
    );
    return {
      id: generateId('SP', index + 1),
      employeeId: emp.id,
      baseSalary,
      positionAllowance,
      socialBase,
      housingFundBase,
      effectiveDate: emp.hireDate,
    };
  });
}

export function generateAttendanceRecords(employees: Employee[]): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
  const standardDays = 22;
  let recordId = 1;

  for (const month of months) {
    for (const emp of employees) {
      const isFullAttendance = Math.random() < 0.9;
      let workDays = standardDays;
      let overtimeWeekday = 0;
      let overtimeWeekend = 0;
      let overtimeHoliday = 0;
      let leaveSick = 0;
      let leavePersonal = 0;
      let leaveAnnual = 0;
      let lateTimes = 0;
      let earlyLeaveTimes = 0;
      let absenceDays = 0;
      let deductionAmount = 0;

      if (!isFullAttendance) {
        const scenario = randomInt(1, 5);
        switch (scenario) {
          case 1:
            overtimeWeekday = randomFloat(2, 15, 1);
            overtimeWeekend = randomFloat(1, 8, 1);
            break;
          case 2:
            leaveSick = randomInt(1, 3);
            workDays = standardDays - leaveSick;
            deductionAmount = randomInt(200, 800);
            break;
          case 3:
            leavePersonal = randomInt(1, 2);
            workDays = standardDays - leavePersonal;
            deductionAmount = randomInt(500, 1500);
            break;
          case 4:
            lateTimes = randomInt(1, 5);
            earlyLeaveTimes = randomInt(1, 3);
            deductionAmount = lateTimes * 50 + earlyLeaveTimes * 50;
            break;
          case 5:
            leaveAnnual = randomInt(1, 5);
            workDays = standardDays;
            overtimeWeekday = randomFloat(1, 5, 1);
            break;
        }
      }

      records.push({
        id: generateId('ATT', recordId++),
        employeeId: emp.id,
        month,
        workDays,
        standardDays,
        overtimeWeekday,
        overtimeWeekend,
        overtimeHoliday,
        leaveSick,
        leavePersonal,
        leaveAnnual,
        lateTimes,
        earlyLeaveTimes,
        absenceDays,
        deductionAmount,
      });
    }
  }
  return records;
}

export function generateSpecialDeductions(employees: Employee[]): SpecialDeduction[] {
  const deductions: SpecialDeduction[] = [];
  const deductionAmounts: Record<DeductionType, number> = {
    children_education: 1000,
    housing_loan: 1000,
    housing_rent: 1500,
    elderly_support: 2000,
    continuing_education: 400,
    serious_illness: 80000,
  };
  const deductionWeights: Record<DeductionType, number> = {
    children_education: 35,
    housing_loan: 25,
    housing_rent: 20,
    elderly_support: 30,
    continuing_education: 10,
    serious_illness: 2,
  };

  let deductionId = 1;
  const eligibleEmployees = employees.filter(emp => emp.status === 'active');
  const employeesWithDeduction = eligibleEmployees.filter(() => Math.random() < 0.6);

  for (const emp of employeesWithDeduction) {
    const deductionCount = randomInt(1, 3);
    const usedTypes = new Set<DeductionType>();

    for (let i = 0; i < deductionCount; i++) {
      let type: DeductionType;
      do {
        type = randomWeightedPick(deductionWeights);
      } while (usedTypes.has(type));
      usedTypes.add(type);

      const startMonth = '2026-01';
      const endMonth = '2026-12';
      const isSeriousIllness = type === 'serious_illness';

      deductions.push({
        id: generateId('SD', deductionId++),
        employeeId: emp.id,
        type,
        monthlyAmount: isSeriousIllness ? 0 : deductionAmounts[type],
        startMonth,
        endMonth,
        status: Math.random() < 0.95 ? 'approved' : (Math.random() < 0.5 ? 'pending' : 'rejected'),
        remark: isSeriousIllness ? '大病医疗年度限额内据实扣除' : `${DEDUCTION_LABELS[type]}专项附加扣除申报`,
        attachments: [],
        applyDate: dayjs('2026-01-05').add(randomInt(0, 10), 'day').format('YYYY-MM-DD'),
        reviewDate: Math.random() < 0.95 ? dayjs('2026-01-10').add(randomInt(0, 5), 'day').format('YYYY-MM-DD') : undefined,
        reviewRemark: Math.random() < 0.9 ? '资料齐全，审核通过' : '请补充相关证明材料',
      });
    }
  }
  return deductions;
}

export function getTaxRates(): TaxRate[] {
  return [
    { level: 1, minIncome: 0, maxIncome: 36000, rate: 0.03, quickDeduction: 0 },
    { level: 2, minIncome: 36000, maxIncome: 144000, rate: 0.1, quickDeduction: 2520 },
    { level: 3, minIncome: 144000, maxIncome: 300000, rate: 0.2, quickDeduction: 16920 },
    { level: 4, minIncome: 300000, maxIncome: 420000, rate: 0.25, quickDeduction: 31920 },
    { level: 5, minIncome: 420000, maxIncome: 660000, rate: 0.3, quickDeduction: 52920 },
    { level: 6, minIncome: 660000, maxIncome: 960000, rate: 0.35, quickDeduction: 85920 },
    { level: 7, minIncome: 960000, maxIncome: Infinity, rate: 0.45, quickDeduction: 181920 },
  ];
}

export function getSocialConfig(): SocialInsuranceConfig {
  return {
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
}

export function getBankTemplates(): BankTemplateConfig[] {
  return [
    {
      id: 'BANK_001',
      bankCode: 'icbc',
      bankName: '中国工商银行',
      fileFormat: 'txt',
      encoding: 'gbk',
      separator: ',',
      fieldMapping: {
        employeeNo: '企业编号',
        name: '姓名',
        bankCard: '账号',
        amount: '金额',
        remark: '备注',
      },
      headerFormat: '工商银行代发工资{date}|{count}|{total}',
    },
    {
      id: 'BANK_002',
      bankCode: 'ccb',
      bankName: '中国建设银行',
      fileFormat: 'excel',
      encoding: 'utf-8',
      fieldMapping: {
        employeeNo: '工号',
        name: '客户名称',
        bankCard: '账号',
        amount: '交易金额',
        remark: '摘要',
      },
    },
    {
      id: 'BANK_003',
      bankCode: 'cmb',
      bankName: '招商银行',
      fileFormat: 'csv',
      encoding: 'utf-8',
      separator: ',',
      fieldMapping: {
        employeeNo: '企业流水号',
        name: '收款人户名',
        bankCard: '收款账号',
        amount: '交易金额(元)',
        remark: '用途说明',
      },
      headerFormat: '招商银行代发业务清单',
    },
    {
      id: 'BANK_004',
      bankCode: 'boc',
      bankName: '中国银行',
      fileFormat: 'txt',
      encoding: 'gbk',
      separator: '|',
      fieldMapping: {
        employeeNo: '序号',
        name: '收款人名称',
        bankCard: '收款人账号',
        amount: '金额',
        remark: '附言',
      },
    },
    {
      id: 'BANK_005',
      bankCode: 'abc',
      bankName: '中国农业银行',
      fileFormat: 'excel',
      encoding: 'gbk',
      fieldMapping: {
        employeeNo: '员工编号',
        name: '户名',
        bankCard: '卡号',
        amount: '付款金额',
        remark: '款项用途',
      },
      footerFormat: '合计笔数:{count}|合计金额:{total}',
    },
    {
      id: 'BANK_006',
      bankCode: 'bocom',
      bankName: '交通银行',
      fileFormat: 'csv',
      encoding: 'utf-8',
      separator: ',',
      fieldMapping: {
        employeeNo: '内部编号',
        name: '收款人姓名',
        bankCard: '银行卡号',
        amount: '代发金额',
        remark: '工资月份',
      },
    },
  ];
}

export function initializeMockData(force: boolean = false): MockData {
  if (!force) {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) {
      try {
        return JSON.parse(existing) as MockData;
      } catch (e) {
        console.warn('Failed to parse existing mock data, regenerating...');
      }
    }
  }

  const departments = generateDepartments();
  const employees = generateEmployees(200, departments);
  const socialConfig = getSocialConfig();
  const salaryProfiles = generateSalaryProfiles(employees, socialConfig);
  const attendanceRecords = generateAttendanceRecords(employees);
  const specialDeductions = generateSpecialDeductions(employees);
  const taxRates = getTaxRates();
  const bankTemplates = getBankTemplates();

  const mockData: MockData = {
    departments,
    employees,
    salaryProfiles,
    attendanceRecords,
    specialDeductions,
    taxRates,
    socialConfig,
    bankTemplates,
    generatedAt: dayjs().toISOString(),
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(mockData));
  return mockData;
}

export function clearMockData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getMockData(): MockData | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as MockData;
  } catch (e) {
    return null;
  }
}

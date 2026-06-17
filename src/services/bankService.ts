import {
  addBankLog,
  getPayrollDetailsByBatchId,
} from '@/services/storageService';
import type {
  BankType,
  BankPaymentResult,
  BankPaymentRecord,
  PayrollDetail,
  Employee,
  BankLog,
} from '@/types';

const BANK_NAMES: Record<string, string> = {
  ICBC: '中国工商银行',
  CCB: '中国建设银行',
  CMB: '招商银行',
  ABC: '中国农业银行',
  BOC: '中国银行',
  icbc: '中国工商银行',
  ccb: '中国建设银行',
  cmb: '招商银行',
  abc: '中国农业银行',
  boc: '中国银行',
  bocom: '交通银行',
};

interface GenerateBankPaymentParams {
  bankCode: BankType;
  batchId: string;
  payrollDetails?: PayrollDetail[];
  employees?: Employee[];
}

export function generateBankPayment(
  params: GenerateBankPaymentParams
): BankPaymentResult {
  const { bankCode, batchId } = params;
  let { payrollDetails, employees } = params;

  if (!payrollDetails || payrollDetails.length === 0) {
    payrollDetails = getPayrollDetailsByBatchId(batchId);
  }

  const records: BankPaymentRecord[] = payrollDetails.map((detail) => {
    const employee = employees?.find((e) => e.id === detail.employeeId);
    const bankAccount =
      employee?.bankAccount ??
      employee?.bankCard ??
      detail.bankAccount ??
      '';
    return {
      employeeNo: detail.employeeNo,
      name: detail.name ?? detail.employeeName ?? '',
      bankAccount,
      amount: detail.netSalary ?? detail.totalNet ?? 0,
      remark: `${detail.month ?? payrollDetails?.[0]?.month ?? ''}工资`,
    };
  });

  const totalRecords = records.length;
  const totalAmount = records.reduce((sum, r) => sum + r.amount, 0);

  let content = '';
  let encoding = 'UTF-8';
  let fileName = '';
  const month =
    payrollDetails[0]?.month ?? new Date().toISOString().slice(0, 7);
  const bankCodeUpper = (bankCode as string).toUpperCase();

  switch (bankCodeUpper) {
    case 'ICBC':
      content = generateICBCFormat(records, totalAmount);
      encoding = 'GBK';
      fileName = `ICBC_${month}_${batchId.slice(-6)}.txt`;
      break;
    case 'CCB':
      content = generateCCBFormat(records, totalAmount);
      encoding = 'UTF-8';
      fileName = `CCB_${month}_${batchId.slice(-6)}.csv`;
      break;
    case 'CMB':
      content = generateCMBFormat(records, totalAmount);
      encoding = 'UTF-8';
      fileName = `CMB_${month}_${batchId.slice(-6)}.txt`;
      break;
    case 'ABC':
      content = generateABCFormat(records, totalAmount);
      encoding = 'GBK';
      fileName = `ABC_${month}_${batchId.slice(-6)}.txt`;
      break;
    case 'BOC':
      content = generateBOCFormat(records, totalAmount);
      encoding = 'UTF-8';
      fileName = `BOC_${month}_${batchId.slice(-6)}.csv`;
      break;
    default:
      content = generateDefaultFormat(records, totalAmount);
      fileName = `PAYMENT_${month}_${batchId.slice(-6)}.txt`;
  }

  const bankLog: BankLog = {
    id: generateId(),
    batchId,
    bankCode,
    fileName,
    totalRecords,
    totalAmount: Math.round(totalAmount * 100) / 100,
    createdAt: new Date().toISOString(),
    operator: 'system',
  };
  addBankLog(bankLog);

  return {
    bankCode,
    bankName: BANK_NAMES[bankCodeUpper] ?? '未知银行',
    batchId,
    totalRecords,
    totalAmount: Math.round(totalAmount * 100) / 100,
    records,
    content,
    fileName,
    encoding,
    totalCount: totalRecords,
    fileContent: content,
  };
}

export function generateICBCFormat(
  records: BankPaymentRecord[],
  totalAmount: number
): string {
  const lines: string[] = [];
  const header =
    `H${String(records.length).padStart(10, '0')}${formatAmount(totalAmount, 18)}${formatDate(new Date())}`;
  lines.push(header);

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const line =
      'D' +
      String(i + 1).padStart(10, '0') +
      r.employeeNo.padEnd(20, ' ') +
      r.name.padEnd(30, ' ') +
      r.bankAccount.padStart(30, '0') +
      formatAmount(r.amount, 18) +
      r.remark.padEnd(60, ' ');
    lines.push(line);
  }

  const trailer = `T${String(records.length).padStart(10, '0')}${formatAmount(totalAmount, 18)}`;
  lines.push(trailer);

  return lines.join('\r\n');
}

export function generateCCBFormat(
  records: BankPaymentRecord[],
  totalAmount: number
): string {
  const lines: string[] = [];
  lines.push('序号,工号,姓名,账号,金额,备注');

  records.forEach((r, i) => {
    lines.push(
      `${i + 1},${r.employeeNo},${r.name},${r.bankAccount},${r.amount.toFixed(2)},"${r.remark}"`
    );
  });

  lines.push(`合计,${records.length}笔,,,${totalAmount.toFixed(2)},`);

  return lines.join('\r\n');
}

export function generateCMBFormat(
  records: BankPaymentRecord[],
  totalAmount: number
): string {
  const lines: string[] = [];
  const now = new Date();
  lines.push(`VERSION:01`);
  lines.push(
    `BATCHNO:${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}001`
  );
  lines.push(`TOTALCNT:${records.length}`);
  lines.push(`TOTALAMT:${totalAmount.toFixed(2)}`);
  lines.push(`DATE:${formatDate(now)}`);
  lines.push('---');

  records.forEach((r, i) => {
    const line =
      `${String(i + 1).padStart(6, '0')}|` +
      `${r.bankAccount}|` +
      `${r.name}|` +
      `${r.amount.toFixed(2)}|` +
      `CNY|` +
      `${r.employeeNo}|` +
      `${r.remark}`;
    lines.push(line);
  });

  return lines.join('\r\n');
}

export function generateABCFormat(
  records: BankPaymentRecord[],
  totalAmount: number
): string {
  const lines: string[] = [];
  lines.push(
    '@N' +
      String(records.length).padStart(8, '0') +
      formatAmount(totalAmount, 16) +
      formatDate(new Date())
  );

  records.forEach((r) => {
    const line =
      r.bankAccount +
      ' ' +
      r.name.padEnd(20, ' ') +
      ' ' +
      formatAmount(r.amount, 16) +
      ' ' +
      r.remark.padEnd(30, ' ');
    lines.push(line);
  });

  return lines.join('\r\n');
}

export function generateBOCFormat(
  records: BankPaymentRecord[],
  totalAmount: number
): string {
  const lines: string[] = [];
  lines.push('交易类型,批次号,总笔数,总金额,交易日期');
  lines.push(
    `代发工资,BATCH${Date.now()},${records.length},${totalAmount.toFixed(2)},${formatDate(new Date())}`
  );
  lines.push('');
  lines.push('序号,收款账号,收款人名称,金额,币种,附言,工号');

  records.forEach((r, i) => {
    lines.push(
      `${i + 1},${r.bankAccount},${r.name},${r.amount.toFixed(2)},CNY,${r.remark},${r.employeeNo}`
    );
  });

  return lines.join('\r\n');
}

export function generateDefaultFormat(
  records: BankPaymentRecord[],
  totalAmount: number
): string {
  const lines: string[] = [];
  lines.push(`工资代发明细 - 生成时间: ${new Date().toLocaleString('zh-CN')}`);
  lines.push(`总笔数: ${records.length}, 总金额: ${totalAmount.toFixed(2)} 元`);
  lines.push('='.repeat(80));
  lines.push('工号\t\t姓名\t\t卡号\t\t\t金额(元)\t备注');
  lines.push('-'.repeat(80));

  records.forEach((r) => {
    lines.push(
      `${r.employeeNo}\t\t${r.name}\t\t${r.bankAccount}\t\t${r.amount.toFixed(2)}\t${r.remark}`
    );
  });

  return lines.join('\r\n');
}

export function createDownloadFile(
  content: string,
  fileName: string,
  encoding: string = 'UTF-8'
): string {
  let blob: Blob;

  if (encoding.toUpperCase() === 'GBK') {
    const gbkBytes = encodeToGBK(content);
    blob = new Blob([gbkBytes], { type: 'application/octet-stream' });
  } else {
    const BOM = '\uFEFF';
    blob = new Blob([BOM + content], {
      type: `text/plain;charset=${encoding}`,
    });
  }

  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  return url;
}

function formatAmount(amount: number, length: number): string {
  const fen = Math.round(amount * 100);
  return String(fen).padStart(length, '0');
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function encodeToGBK(str: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(unescape(encodeURIComponent(str)));
}

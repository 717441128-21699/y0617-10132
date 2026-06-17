import type { PayrollDetail, BankLog } from '@/types';

export function getStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) {
      return defaultValue;
    }
    return JSON.parse(stored) as T;
  } catch (e) {
    console.warn(`Failed to parse storage key "${key}":`, e);
    return defaultValue;
  }
}

export function setStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to set storage key "${key}":`, e);
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.error(`Failed to remove storage key "${key}":`, e);
  }
}

export function clearStorage(): void {
  try {
    localStorage.clear();
  } catch (e) {
    console.error('Failed to clear storage:', e);
  }
}

export function getPayrollDetailsByBatchId(batchId: string): PayrollDetail[] {
  const allDetails = getStorage<PayrollDetail[]>('payrollDetails', []);
  return allDetails.filter((d) => d.batchId === batchId);
}

export function addBankLog(log: BankLog): void {
  const logs = getStorage<BankLog[]>('bankLogs', []);
  logs.push(log);
  setStorage('bankLogs', logs);
}

export function getBankLogs(): BankLog[] {
  return getStorage<BankLog[]>('bankLogs', []);
}

export function getBankLogsByBatchId(batchId: string): BankLog[] {
  const logs = getBankLogs();
  return logs.filter((l) => l.batchId === batchId);
}

import CryptoJS from 'crypto-js';

const DEFAULT_KEY = 'PayrollSystem@2024#SecretKey$';

export function encryptData<T>(data: T, key: string = DEFAULT_KEY): string {
  try {
    const jsonStr = JSON.stringify(data);
    return CryptoJS.AES.encrypt(jsonStr, key).toString();
  } catch (error) {
    console.error('[cryptoService] encryptData error:', error);
    throw new Error('数据加密失败');
  }
}

export function decryptData<T>(encrypted: string, key: string = DEFAULT_KEY): T {
  try {
    const bytes = CryptoJS.AES.decrypt(encrypted, key);
    const jsonStr = bytes.toString(CryptoJS.enc.Utf8);
    if (!jsonStr) {
      throw new Error('解密结果为空，可能密钥不正确');
    }
    return JSON.parse(jsonStr) as T;
  } catch (error) {
    console.error('[cryptoService] decryptData error:', error);
    throw new Error('数据解密失败');
  }
}

export function hashEmployeeId(employeeNo: string): string {
  try {
    if (!employeeNo || employeeNo.length < 4) {
      throw new Error('工号长度不足4位');
    }
    const lastFour = employeeNo.slice(-4);
    return CryptoJS.SHA256(lastFour).toString(CryptoJS.enc.Hex);
  } catch (error) {
    console.error('[cryptoService] hashEmployeeId error:', error);
    throw new Error('工号哈希失败');
  }
}

export function verifyLastFourDigits(
  input: string,
  employeeNo: string
): boolean {
  try {
    if (!employeeNo || employeeNo.length < 4) {
      return false;
    }
    const lastFour = employeeNo.slice(-4);
    return input === lastFour;
  } catch (error) {
    console.error('[cryptoService] verifyLastFourDigits error:', error);
    return false;
  }
}

export function generateHash(data: string): string {
  return CryptoJS.SHA256(data).toString(CryptoJS.enc.Hex);
}

export function generateMD5(data: string): string {
  return CryptoJS.MD5(data).toString(CryptoJS.enc.Hex);
}

export function generateRandomToken(length: number = 32): string {
  const charset =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  for (let i = 0; i < length; i++) {
    result += charset[array[i] % charset.length];
  }
  return result;
}

export function encryptSensitiveData(data: string): string {
  const key = getOrCreateSessionKey();
  return CryptoJS.AES.encrypt(data, key).toString();
}

export function decryptSensitiveData(encrypted: string): string {
  try {
    const key = getOrCreateSessionKey();
    const bytes = CryptoJS.AES.decrypt(encrypted, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('[cryptoService] decryptSensitiveData error:', error);
    return '';
  }
}

export function maskIdCard(idCard: string): string {
  if (!idCard || idCard.length < 8) {
    return idCard ?? '';
  }
  return idCard.slice(0, 4) + '********' + idCard.slice(-4);
}

export function maskPhone(phone: string): string {
  if (!phone || phone.length < 11) {
    return phone ?? '';
  }
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}

export function maskBankAccount(account: string): string {
  if (!account || account.length < 8) {
    return account ?? '';
  }
  return account.slice(0, 4) + ' **** **** ' + account.slice(-4);
}

export function hashPassword(password: string, salt: string = ''): string {
  const combined = salt ? `${password}${salt}` : password;
  return CryptoJS.PBKDF2(combined, salt || 'payroll-salt', {
    keySize: 256 / 32,
    iterations: 1000,
  }).toString(CryptoJS.enc.Hex);
}

export function verifyPassword(
  password: string,
  hashed: string,
  salt: string = ''
): boolean {
  const newHash = hashPassword(password, salt);
  return newHash === hashed;
}

function getOrCreateSessionKey(): string {
  let key = sessionStorage.getItem('session_key');
  if (!key) {
    key = generateRandomToken(64);
    sessionStorage.setItem('session_key', key);
  }
  return key;
}

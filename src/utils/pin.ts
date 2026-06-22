import * as Crypto from 'expo-crypto';

const PIN_SALT_LENGTH = 32;

function generateSalt(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < PIN_SALT_LENGTH; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function hashPIN(pin: string, salt?: string): Promise<{ hash: string; salt: string }> {
  const usedSalt = salt ?? generateSalt();
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${pin}:${usedSalt}:authenticator-app-v1`,
  );
  return { hash, salt: usedSalt };
}

export async function verifyPIN(pin: string, storedHash: string, salt: string): Promise<boolean> {
  const { hash } = await hashPIN(pin, salt);
  return hash === storedHash;
}

export function validatePINFormat(pin: string): { valid: boolean; error?: string } {
  if (!pin) {
    return { valid: false, error: 'PIN is required.' };
  }
  if (pin.length < 4) {
    return { valid: false, error: 'PIN must be at least 4 digits.' };
  }
  if (pin.length > 8) {
    return { valid: false, error: 'PIN must be no more than 8 digits.' };
  }
  if (!/^\d+$/.test(pin)) {
    return { valid: false, error: 'PIN must contain only digits.' };
  }
  return { valid: true };
}

export function isPINTrivial(pin: string): boolean {
  const sequential = '01234567890123456789';
  const reverseSequential = '98765432109876543210';
  if (sequential.includes(pin) || reverseSequential.includes(pin)) return true;

  const allSame = new Set(pin.split('')).size === 1;
  if (allSame) return true;

  return false;
}

import * as OTPAuth from 'otpauth';

export interface GenerateHOTPOptions {
  secret: string;
  algorithm?: 'SHA1' | 'SHA256' | 'SHA512';
  digits?: 6 | 8;
  counter: number;
}

export function generateHOTP(options: GenerateHOTPOptions): string {
  const { secret, algorithm = 'SHA1', digits = 6, counter } = options;
  try {
    const hotp = new OTPAuth.HOTP({
      algorithm,
      digits,
      counter,
      secret: OTPAuth.Secret.fromBase32(normalizeSecret(secret)),
    });
    return hotp.generate();
  } catch {
    throw new Error('Invalid secret key.');
  }
}

export interface GenerateTOTPOptions {
  secret: string;
  algorithm?: 'SHA1' | 'SHA256' | 'SHA512';
  digits?: 6 | 8;
  period?: 30 | 60;
}

export interface TOTPResult {
  token: string;
  timeRemaining: number;
  progress: number;
  isExpiring: boolean;
}

export function generateTOTP(options: GenerateTOTPOptions, atTime?: number): string {
  const { secret, algorithm = 'SHA1', digits = 6, period = 30 } = options;

  try {
    const totp = new OTPAuth.TOTP({
      algorithm,
      digits,
      period,
      secret: OTPAuth.Secret.fromBase32(normalizeSecret(secret)),
    });
    return totp.generate(atTime !== undefined ? { timestamp: atTime } : undefined);
  } catch {
    throw new Error('Invalid secret key. Please check your account configuration.');
  }
}

export function computeTOTPState(period: number = 30): Pick<TOTPResult, 'timeRemaining' | 'progress' | 'isExpiring'> {
  const now = Math.floor(Date.now() / 1000);
  const timeRemaining = period - (now % period);
  const progress = timeRemaining / period;
  const isExpiring = timeRemaining <= 5;
  return { timeRemaining, progress, isExpiring };
}

export function formatToken(token: string): string {
  if (token.length === 6) return `${token.slice(0, 3)} ${token.slice(3)}`;
  if (token.length === 8) return `${token.slice(0, 4)} ${token.slice(4)}`;
  return token;
}

export function normalizeSecret(secret: string): string {
  return secret.replace(/\s+/g, '').toUpperCase();
}

export function validateSecret(secret: string): boolean {
  const normalized = normalizeSecret(secret);
  const base32Regex = /^[A-Z2-7]+=*$/;
  return base32Regex.test(normalized) && normalized.length >= 16;
}

export function validateOTPSecret(secret: string): { valid: boolean; error?: string } {
  const normalized = normalizeSecret(secret);
  if (!normalized) return { valid: false, error: 'Secret key is required.' };
  if (normalized.length < 16) return { valid: false, error: 'Secret key must be at least 16 characters.' };
  const base32Regex = /^[A-Z2-7=]+$/;
  if (!base32Regex.test(normalized)) {
    return { valid: false, error: 'Secret key contains invalid characters. Use Base32 encoding (A-Z, 2-7).' };
  }
  try {
    OTPAuth.Secret.fromBase32(normalized);
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid Base32 secret key.' };
  }
}

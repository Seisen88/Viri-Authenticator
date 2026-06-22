import * as OTPAuth from 'otpauth';
import { ParsedOTPUri } from '../types';

export function parseOTPUri(uri: string): ParsedOTPUri {
  if (!uri.startsWith('otpauth://')) {
    throw new Error('Invalid QR code. Expected an otpauth:// URI.');
  }

  let parsed: OTPAuth.TOTP | OTPAuth.HOTP;
  try {
    parsed = OTPAuth.URI.parse(uri);
  } catch {
    throw new Error('Malformed OTP URI. Please try scanning the QR code again.');
  }

  if (!(parsed instanceof OTPAuth.TOTP)) {
    throw new Error('Only TOTP (time-based) accounts are supported. HOTP accounts are not supported.');
  }

  const rawAlgorithm = (parsed.algorithm || 'SHA1').toUpperCase();
  const algorithm = validateAlgorithm(rawAlgorithm);

  const rawDigits = parsed.digits || 6;
  const digits = validateDigits(rawDigits);

  const rawPeriod = parsed.period || 30;
  const period = validatePeriod(rawPeriod);

  const secret = parsed.secret.base32;
  if (!secret) {
    throw new Error('QR code is missing a secret key.');
  }

  const issuer = parsed.issuer || extractIssuerFromLabel(parsed.label || '');
  const label = cleanLabel(parsed.label || '', parsed.issuer || '');

  return {
    type: 'totp',
    issuer: issuer || 'Unknown',
    label: label || issuer || 'Unknown',
    secret,
    algorithm,
    digits,
    period,
  };
}

function validateAlgorithm(alg: string): 'SHA1' | 'SHA256' | 'SHA512' {
  if (alg === 'SHA256' || alg === 'SHA512') return alg;
  return 'SHA1';
}

function validateDigits(digits: number): 6 | 8 {
  if (digits === 8) return 8;
  return 6;
}

function validatePeriod(period: number): 30 | 60 {
  if (period === 60) return 60;
  return 30;
}

function extractIssuerFromLabel(label: string): string {
  const colonIndex = label.indexOf(':');
  if (colonIndex !== -1) {
    return label.substring(0, colonIndex).trim();
  }
  return '';
}

function cleanLabel(label: string, issuer: string): string {
  const colonIndex = label.indexOf(':');
  if (colonIndex !== -1) {
    const afterColon = label.substring(colonIndex + 1).trim();
    return afterColon || label;
  }
  if (issuer && label.startsWith(issuer)) {
    return label.substring(issuer.length).trim() || label;
  }
  return label;
}

export function buildOTPUri(params: {
  issuer: string;
  label: string;
  secret: string;
  algorithm?: string;
  digits?: number;
  period?: number;
}): string {
  const { issuer, label, secret, algorithm = 'SHA1', digits = 6, period = 30 } = params;
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedLabel = encodeURIComponent(label);
  return (
    `otpauth://totp/${encodedIssuer}:${encodedLabel}` +
    `?secret=${secret}&issuer=${encodedIssuer}` +
    `&algorithm=${algorithm}&digits=${digits}&period=${period}`
  );
}

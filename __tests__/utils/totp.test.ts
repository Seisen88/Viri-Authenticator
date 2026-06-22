import {
  generateTOTP,
  computeTOTPState,
  formatToken,
  normalizeSecret,
  validateSecret,
  validateOTPSecret,
} from '../../src/utils/totp';

// RFC 6238 test vector secret: "12345678901234567890" → base32 GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ
const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

describe('generateTOTP', () => {
  it('generates a 6-digit token by default', () => {
    const token = generateTOTP({ secret: RFC_SECRET });
    expect(token).toMatch(/^\d{6}$/);
  });

  it('generates an 8-digit token when digits=8', () => {
    const token = generateTOTP({ secret: RFC_SECRET, digits: 8 });
    expect(token).toMatch(/^\d{8}$/);
  });

  it('generates consistent tokens within the same 30-second window', () => {
    const t1 = generateTOTP({ secret: RFC_SECRET });
    const t2 = generateTOTP({ secret: RFC_SECRET });
    expect(t1).toBe(t2);
  });

  it('throws on invalid secret', () => {
    expect(() => generateTOTP({ secret: 'INVALID!@#$' })).toThrow();
  });

  it('accepts SHA256 algorithm', () => {
    const token = generateTOTP({ secret: RFC_SECRET, algorithm: 'SHA256' });
    expect(token).toMatch(/^\d{6}$/);
  });

  it('accepts SHA512 algorithm', () => {
    const token = generateTOTP({ secret: RFC_SECRET, algorithm: 'SHA512' });
    expect(token).toMatch(/^\d{6}$/);
  });

  it('accepts 60-second period', () => {
    const token = generateTOTP({ secret: RFC_SECRET, period: 60 });
    expect(token).toMatch(/^\d{6}$/);
  });
});

describe('computeTOTPState', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns values in valid ranges', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:15Z'));
    const state = computeTOTPState(30);
    expect(state.timeRemaining).toBeGreaterThanOrEqual(1);
    expect(state.timeRemaining).toBeLessThanOrEqual(30);
    expect(state.progress).toBeGreaterThan(0);
    expect(state.progress).toBeLessThanOrEqual(1);
  });

  it('marks isExpiring=true when <=5 seconds remain', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:28Z'));
    const state = computeTOTPState(30);
    expect(state.timeRemaining).toBe(2);
    expect(state.isExpiring).toBe(true);
  });

  it('marks isExpiring=false when >5 seconds remain', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:10Z'));
    const state = computeTOTPState(30);
    expect(state.timeRemaining).toBe(20);
    expect(state.isExpiring).toBe(false);
  });

  it('computes correct remaining time at window start', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:00Z'));
    const state = computeTOTPState(30);
    expect(state.timeRemaining).toBe(30);
    expect(state.progress).toBeCloseTo(1.0, 5);
  });

  it('handles 60-second period', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:10Z'));
    const state = computeTOTPState(60);
    expect(state.timeRemaining).toBe(50);
    expect(state.progress).toBeCloseTo(50 / 60, 3);
  });
});

describe('formatToken', () => {
  it('formats 6-digit token with space in middle', () => {
    expect(formatToken('123456')).toBe('123 456');
  });

  it('formats 8-digit token with space in middle', () => {
    expect(formatToken('12345678')).toBe('1234 5678');
  });

  it('handles tokens with leading zeros', () => {
    expect(formatToken('012345')).toBe('012 345');
  });

  it('returns token unchanged for other lengths', () => {
    expect(formatToken('1234')).toBe('1234');
  });
});

describe('normalizeSecret', () => {
  it('removes spaces', () => {
    expect(normalizeSecret('ABCD EFGH')).toBe('ABCDEFGH');
  });

  it('converts to uppercase', () => {
    expect(normalizeSecret('abcdefgh')).toBe('ABCDEFGH');
  });

  it('handles mixed input', () => {
    expect(normalizeSecret('  abc def  GHI  ')).toBe('ABCDEFGHI');
  });

  it('handles empty string', () => {
    expect(normalizeSecret('')).toBe('');
  });
});

describe('validateSecret', () => {
  it('returns true for a valid base32 secret', () => {
    expect(validateSecret(RFC_SECRET)).toBe(true);
  });

  it('returns false for a secret with invalid characters', () => {
    expect(validateSecret('INVALID!@#$SECRET')).toBe(false);
  });

  it('returns false for a secret shorter than 16 characters', () => {
    expect(validateSecret('ABCDEFGH')).toBe(false);
  });

  it('accepts lowercase (normalizes internally)', () => {
    expect(validateSecret(RFC_SECRET.toLowerCase())).toBe(true);
  });
});

describe('validateOTPSecret', () => {
  it('returns valid=true for a correct secret', () => {
    const result = validateOTPSecret(RFC_SECRET);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it('returns error for empty secret', () => {
    const result = validateOTPSecret('');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('required');
  });

  it('returns error for short secret', () => {
    const result = validateOTPSecret('ABCD');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('16 characters');
  });

  it('returns error for invalid characters', () => {
    const result = validateOTPSecret('INVALID!@#$SECRETKEY12');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('invalid characters');
  });
});

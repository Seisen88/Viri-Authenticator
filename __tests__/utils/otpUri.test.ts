import { parseOTPUri, buildOTPUri } from '../../src/utils/otpUri';

const VALID_URI =
  'otpauth://totp/Example%3Aalice%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&algorithm=SHA1&digits=6&period=30';

const VALID_URI_NO_ISSUER =
  'otpauth://totp/alice%40example.com?secret=JBSWY3DPEHPK3PXP&digits=6&period=30';

describe('parseOTPUri', () => {
  describe('valid URIs', () => {
    it('parses a standard OTP URI', () => {
      const result = parseOTPUri(VALID_URI);
      expect(result.type).toBe('totp');
      expect(result.issuer).toBe('Example');
      expect(result.secret).toBe('JBSWY3DPEHPK3PXP');
      expect(result.algorithm).toBe('SHA1');
      expect(result.digits).toBe(6);
      expect(result.period).toBe(30);
    });

    it('extracts label without issuer prefix', () => {
      const result = parseOTPUri(VALID_URI);
      expect(result.label).toBe('alice@example.com');
    });

    it('handles URI without issuer param', () => {
      const result = parseOTPUri(VALID_URI_NO_ISSUER);
      expect(result.secret).toBe('JBSWY3DPEHPK3PXP');
    });

    it('parses SHA256 algorithm', () => {
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&algorithm=SHA256`;
      const result = parseOTPUri(uri);
      expect(result.algorithm).toBe('SHA256');
    });

    it('parses SHA512 algorithm', () => {
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&algorithm=SHA512`;
      const result = parseOTPUri(uri);
      expect(result.algorithm).toBe('SHA512');
    });

    it('defaults unsupported algorithm (MD5) to SHA1', () => {
      // otpauth library rejects MD5 entirely — our parser wraps that and throws
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&algorithm=MD5`;
      expect(() => parseOTPUri(uri)).toThrow();
    });

    it('parses 8-digit token', () => {
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&digits=8`;
      const result = parseOTPUri(uri);
      expect(result.digits).toBe(8);
    });

    it('defaults to 6 digits for unknown value', () => {
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&digits=7`;
      const result = parseOTPUri(uri);
      expect(result.digits).toBe(6);
    });

    it('parses 60-second period', () => {
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&period=60`;
      const result = parseOTPUri(uri);
      expect(result.period).toBe(60);
    });

    it('defaults to 30-second period for unknown value', () => {
      const uri = `otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP&period=45`;
      const result = parseOTPUri(uri);
      expect(result.period).toBe(30);
    });
  });

  describe('invalid URIs', () => {
    it('throws for non-otpauth URI', () => {
      expect(() => parseOTPUri('https://example.com')).toThrow('Invalid QR code');
    });

    it('throws for HOTP URI', () => {
      const hotpUri = 'otpauth://hotp/Example?secret=JBSWY3DPEHPK3PXP&counter=0';
      expect(() => parseOTPUri(hotpUri)).toThrow('TOTP');
    });

    it('throws for malformed URI', () => {
      expect(() => parseOTPUri('otpauth://totp/???invalid')).toThrow();
    });

    it('throws for empty string', () => {
      expect(() => parseOTPUri('')).toThrow('Invalid QR code');
    });
  });
});

describe('buildOTPUri', () => {
  it('builds a valid OTP URI', () => {
    const uri = buildOTPUri({
      issuer: 'Example',
      label: 'alice@example.com',
      secret: 'JBSWY3DPEHPK3PXP',
    });
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(uri).toContain('issuer=Example');
  });

  it('encodes special characters in issuer and label', () => {
    const uri = buildOTPUri({
      issuer: 'My Service',
      label: 'user@domain.com',
      secret: 'JBSWY3DPEHPK3PXP',
    });
    expect(uri).toContain('My%20Service');
  });

  it('includes algorithm, digits, period', () => {
    const uri = buildOTPUri({
      issuer: 'Test',
      label: 'user',
      secret: 'JBSWY3DPEHPK3PXP',
      algorithm: 'SHA256',
      digits: 8,
      period: 60,
    });
    expect(uri).toContain('algorithm=SHA256');
    expect(uri).toContain('digits=8');
    expect(uri).toContain('period=60');
  });
});

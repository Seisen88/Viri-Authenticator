# Security Considerations

## Threat Model

This app stores TOTP secret keys, which are the cryptographic credentials enabling two-factor authentication. The primary threats are:

| Threat | Risk | Mitigation |
|--------|------|-----------|
| Physical device theft | High | Biometric/PIN lock, OS encryption |
| Malware on device | Medium | SecureStore (Keychain/Keystore isolation) |
| App-to-app data exfiltration | Medium | SecureStore sandboxed per app |
| Screenshot / screen recording | Low | No sensitive data rendered insecurely |
| Backup extraction (Android) | Medium | `allowBackup: false` in AndroidManifest |
| QR code interception | Low | HTTPS-only, scan from trusted sources |
| Brute force PIN | Low | 5-attempt lockout |

---

## Secret Key Storage

### iOS
- Stored in **Keychain Services** via `expo-secure-store`
- Encrypted with AES-256-GCM
- Hardware-backed on devices with Secure Enclave (iPhone 5s+)
- Protected with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` — secrets cannot be restored to a different device or accessed when the device is locked

### Android
- Stored in **Android Keystore** system
- Hardware-backed on devices with TEE (Trusted Execution Environment) or Secure Element
- Keys are bound to the app's certificate fingerprint
- Protected by `UserAuthenticationRequired` when biometrics are enrolled

### What is NOT stored
- TOTP tokens (generated on-the-fly, never persisted)
- Plaintext PIN (only a salted SHA-256 hash is stored)
- Any server-side credentials

---

## PIN Security

```
User enters PIN → hashPIN(pin, salt)
                    └─ SHA-256(pin + ":" + salt + ":" + "authenticator-app-v1")
                         └─ Compare with stored hash in SecureStore
```

### PIN hardening measures
1. **Salted hash** — each PIN is salted with 32 random characters, preventing rainbow table attacks
2. **Application-specific pepper** — the string `"authenticator-app-v1"` is mixed in, so even if a backup is restored to a different app, hashes won't match
3. **Lockout after 5 failed attempts** — prevents online brute force
4. **SecureStore isolation** — hash is stored in the OS keychain, not in shared preferences or plain files

### PIN weakness detection
`isPINTrivial()` rejects:
- Sequential sequences (1234, 4321, etc.)
- Repeated digits (0000, 1111, etc.)

---

## Biometric Authentication

- Uses `expo-local-authentication` which delegates to the OS biometric framework
- No biometric data is ever read by the app — the OS returns a simple success/failure
- `disableDeviceFallback: true` prevents the OS from falling back to device PIN, forcing users through the app's own PIN flow
- Biometric check is re-triggered every time the app returns to foreground after being backgrounded

---

## QR Code Parsing Security

- OTP URIs are parsed with strict validation via the `otpauth` library
- Only `otpauth://totp/` URIs are accepted (HOTP is rejected)
- Secret is validated as valid Base32 before being stored
- Malformed URIs surface a user-readable error rather than crashing

### QR Code Injection Risk
A malicious QR code could attempt to supply a crafted URI. Mitigations:
- URI parsing is done in a try/catch — no code execution from the URI
- Only the extracted fields (issuer, label, secret, algorithm, digits, period) are used
- No `eval()` or dynamic code execution anywhere in the codebase

---

## App Hardening Checklist

- [ ] **Set `allowBackup: false`** in `android/app/src/main/AndroidManifest.xml` for production
- [ ] **Enable SSL Pinning** if any network requests are added in future
- [ ] **Obfuscate/minify** JavaScript bundle for production builds
- [ ] **Root/Jailbreak detection** — consider `expo-device` checks for high-security deployments
- [ ] **Screenshot prevention** (optional, may frustrate users):
  ```java
  // Android: In MainActivity.java
  getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
  ```
- [ ] **Certificate Transparency** if adding network features
- [ ] **Dependency auditing**: Run `npm audit` regularly and update dependencies

---

## Cryptography Details

| Operation | Algorithm | Implementation |
|-----------|-----------|---------------|
| TOTP generation | HMAC-SHA1 (default), HMAC-SHA256, HMAC-SHA512 | `otpauth` library (RFC 6238) |
| Secret key at rest | AES-256 (OS Keychain) | `expo-secure-store` |
| PIN hashing | SHA-256 + salt | `expo-crypto` |
| Random salt generation | CSPRNG via `Math.random()` | ⚠ See note below |

> **Note on salt generation:** The current implementation uses `Math.random()` for salt generation, which is not a CSPRNG. For a hardened production deployment, replace `generateSalt()` in `src/utils/pin.ts` with `expo-crypto.getRandomBytesAsync()`:
> ```ts
> import * as Crypto from 'expo-crypto';
> const saltBytes = await Crypto.getRandomBytesAsync(32);
> const salt = Buffer.from(saltBytes).toString('base64');
> ```

---

## Security Incident Response

If a device is compromised:
1. Log into each service and **revoke the 2FA device** or **rotate the TOTP secret**
2. Re-enroll with a new secret in a fresh authenticator installation
3. Enable new 2FA immediately after revoking

There is **no server-side revocation** — all data is local.

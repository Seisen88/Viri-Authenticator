# Architecture Overview

## Project Structure

```
src/
├── types/          # Shared TypeScript interfaces
├── theme/          # Design tokens (colors, typography, spacing)
├── utils/          # Pure functions — no React
│   ├── totp.ts     # TOTP generation, validation, formatting
│   ├── otpUri.ts   # OTP URI parsing (QR code data)
│   ├── storage.ts  # SecureStore abstraction for accounts + settings
│   └── pin.ts      # PIN hashing and verification
├── hooks/          # React state logic
│   ├── useTOTP.ts      # Per-account TOTP state with 1-second timer
│   ├── useAccounts.ts  # CRUD for saved accounts
│   └── useBiometric.ts # Biometric capability detection + authentication
├── components/     # Stateless or lightly-stateful UI
│   ├── AccountCard.tsx     # Account row with token, timer, copy/delete
│   ├── TokenDisplay.tsx    # Animated 6/8-digit code display
│   ├── CountdownTimer.tsx  # SVG circular progress arc
│   ├── AddAccount.tsx      # QR scanner + manual entry form
│   ├── BiometricLock.tsx   # Biometric authentication prompt UI
│   └── PINEntry.tsx        # Numeric PIN pad with dot indicators
├── screens/        # Full-screen views composed from components
│   ├── HomeScreen.tsx       # Account list
│   ├── AddAccountScreen.tsx # Wrapper for AddAccount component
│   └── LockScreen.tsx       # Biometric/PIN gate
└── navigation/
    └── AppNavigator.tsx  # React Navigation stack
```

---

## Data Flow

```
SecureStore (OS Keychain/Keystore)
    │
    └─▶ storage.ts (loadAccounts / saveAccount / deleteAccount)
            │
            └─▶ useAccounts hook (React state + CRUD actions)
                    │
                    └─▶ HomeScreen (renders list)
                            │
                            └─▶ AccountCard (per-account)
                                    │
                                    └─▶ useTOTP hook (1-second interval)
                                            │
                                            ├─▶ TokenDisplay (animated code)
                                            └─▶ CountdownTimer (SVG arc)
```

### App Startup Flow
```
App.tsx
  │
  ├─ loadSettings() from SecureStore
  │
  ├─ if (biometricEnabled || pinEnabled) → show LockScreen
  │       │
  │       ├─ BiometricLock → expo-local-authentication
  │       └─ PINEntry → verifyPIN() → hashPIN() → expo-crypto SHA-256
  │
  └─ if (unlocked) → AppNavigator → HomeScreen
```

---

## Key Design Decisions

### 1. Per-account TOTP hooks (not a global timer)
Each `AccountCard` runs its own `useTOTP` hook with a 1-second `setInterval`. This approach:
- Keeps components self-contained and independently testable
- Avoids prop-drilling time state through the tree
- React's reconciler batches re-renders efficiently, so N accounts at 1s intervals is safe up to ~100 accounts

For very large account lists (>50), consider a single shared `useGlobalTimer` that provides a tick, with memoized TOTP computation per account.

### 2. SecureStore for all sensitive data
All account data (especially secret keys) is stored in `expo-secure-store`, which maps to:
- **iOS:** Keychain Services (hardware-backed AES-256)
- **Android:** Keystore system (TEE or SE-backed on modern devices)

This is the correct layer for storing TOTP secrets — no additional encryption is needed on top.

### 3. PIN stored as SHA-256 hash with salt
Even though SecureStore already encrypts at rest, the PIN is hashed before storage as defense-in-depth: an attacker who extracts the raw SecureStore data cannot reverse the PIN from the hash.

### 4. Lock-on-background via AppState
`App.tsx` listens to `AppState` changes. When the app enters `background` or `inactive` state, it re-locks. This prevents unauthorized access if someone grabs a device with an unlocked app.

### 5. Component architecture boundary
- **Utils** — pure TypeScript, no React, fully unit-testable
- **Hooks** — React state only, no JSX, integration-testable
- **Components** — render only, receive data via props/hooks
- **Screens** — compose components, handle navigation

---

## Third-Party Dependencies

| Library | Purpose | Notes |
|---------|---------|-------|
| `otpauth` | TOTP/HOTP generation (RFC 6238/4226) | No native code, pure JS |
| `expo-secure-store` | Encrypted key-value storage | Uses OS Keychain/Keystore |
| `expo-local-authentication` | Biometric auth API | Face ID, Touch ID, fingerprint |
| `expo-camera` | QR code scanning | Barcode scanner via `CameraView` |
| `expo-clipboard` | Copy token to clipboard | Cross-platform |
| `expo-crypto` | SHA-256 for PIN hashing | Uses native crypto |
| `react-native-svg` | Circular countdown timer | Pure JS rendering |
| `@react-navigation/stack` | Screen navigation | Gesture-enabled transitions |

---

## Timer Architecture Detail

```
setInterval (1000ms)
  │
  ├─ computeTOTPState(period)
  │     ├─ now = Math.floor(Date.now() / 1000)
  │     ├─ timeRemaining = period - (now % period)
  │     ├─ progress = timeRemaining / period
  │     └─ isExpiring = timeRemaining <= 5
  │
  └─ generateTOTP({ secret, algorithm, digits, period })
        └─ new OTPAuth.TOTP({ ... }).generate()
              └─ HMAC-SHA1(key, counter) per RFC 6238
```

Token regeneration happens automatically: when `timeRemaining` reaches 0 and then resets to `period`, the TOTP library generates the next code for the new counter value.

# Deployment Guide

## Prerequisites
- Expo account at https://expo.dev (free tier is sufficient)
- Apple Developer account ($99/year) for iOS App Store
- Google Play Developer account ($25 one-time) for Google Play

---

## 1. Configure EAS Build

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Log in to your Expo account
eas login

# Initialize EAS in your project
eas build:configure
```

This creates `eas.json`. Verify it looks like:

```json
{
  "cli": { "version": ">= 10.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {}
  },
  "submit": {
    "production": {}
  }
}
```

---

## 2. Update app.json for Production

```json
{
  "expo": {
    "name": "Authenticator",
    "slug": "authenticator-app",
    "version": "1.0.0",
    "ios": {
      "bundleIdentifier": "com.YOURCOMPANY.authenticator",
      "buildNumber": "1"
    },
    "android": {
      "package": "com.yourcompany.authenticator",
      "versionCode": 1
    },
    "extra": {
      "eas": { "projectId": "YOUR-EAS-PROJECT-ID" }
    }
  }
}
```

---

## 3. Build for iOS

### Development / TestFlight
```bash
# Internal distribution (ad-hoc / TestFlight)
eas build --platform ios --profile preview

# This uploads to TestFlight automatically if you connect App Store Connect
eas submit --platform ios
```

### App Store Production
```bash
# Production build
eas build --platform ios --profile production

# Submit to App Store Connect
eas submit --platform ios --latest
```

**App Store requirements:**
- App icon: 1024×1024 PNG, no transparency, no rounded corners
- Screenshots: Required for iPhone 6.5" and 5.5" displays
- Privacy policy URL (required — app accesses camera and biometrics)
- App description emphasizing security and offline-only data storage

---

## 4. Build for Android

### Internal Testing
```bash
# Build APK for direct install
eas build --platform android --profile preview

# Or build AAB for Google Play
eas build --platform android --profile production
```

### Google Play Store
```bash
# Build production AAB
eas build --platform android --profile production

# Submit to Google Play
eas submit --platform android --latest
```

**Google Play requirements:**
- Target API level: 34+ (required for new apps)
- 64-bit binaries: Required (React Native + Expo handle this)
- Privacy policy: Required (biometrics and camera permissions)
- Data safety form: Complete the "Data collected" section:
  - No data transmitted off-device
  - Data encrypted in transit: N/A (no network)
  - Data can be deleted: Yes (via app uninstall)

---

## 5. Android Security Hardening for Production

In your bare workflow (if ejected), add to `android/app/src/main/AndroidManifest.xml`:

```xml
<application
    android:allowBackup="false"
    android:fullBackupContent="false"
    ...>
```

This prevents TOTP secrets from being included in Android backups.

---

## 6. iOS App Store Review Notes

Prepare the following for App Review:
- **Demo video** showing: add account via manual entry (QR scanning may be hard to demo), generated codes, PIN lock
- **Review credentials**: Create a test account with a known TOTP secret for reviewers
- **Justification for camera use**: "Camera is used exclusively to scan QR codes for adding two-factor authentication accounts."
- **Justification for Face ID**: "Face ID is used to protect access to authentication codes."

---

## 7. Over-the-Air Updates (EAS Update)

For JS-only updates (no native changes), use EAS Update to push without App Store review:

```bash
# Install expo-updates
npx expo install expo-updates

# Publish an update
eas update --branch production --message "Fix token display bug"
```

> OTA updates cannot change native code (permissions, native modules). For native changes, a full store build is required.

---

## 8. Version Management

```bash
# Bump version for a new release
# In app.json: increment "version" and "buildNumber"/"versionCode"

# iOS buildNumber must be monotonically increasing
# Android versionCode must be monotonically increasing (integer)
```

Semantic versioning recommendation:
- **Patch** (1.0.1): Bug fixes, no new features
- **Minor** (1.1.0): New features (new algorithm support, UI improvements)
- **Major** (2.0.0): Breaking changes (data migration required)

---

## 9. CI/CD with GitHub Actions

Create `.github/workflows/build.yml`:

```yaml
name: EAS Build
on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: eas build --platform all --non-interactive --profile production
```

Store `EXPO_TOKEN` as a GitHub repository secret (generate at expo.dev → Account Settings → Access Tokens).

# Setup & Installation Guide

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18 LTS or 20 LTS | https://nodejs.org |
| npm | 9+ (bundled with Node) | — |
| Expo CLI | Latest | `npm install -g expo-cli` |
| iOS Simulator | Xcode 15+ | Mac App Store (macOS only) |
| Android Emulator | Android Studio | https://developer.android.com/studio |
| EAS CLI (build) | Latest | `npm install -g eas-cli` |

---

## Quick Start

```bash
# 1. Clone / enter the project
cd d:/Apps/Auth

# 2. Install dependencies
npm install

# 3. Start the Expo development server
npm start

# Press 'i' for iOS Simulator, 'a' for Android Emulator,
# or scan the QR code with Expo Go on a physical device.
```

---

## Environment Setup by Platform

### macOS (iOS + Android)
```bash
# Install Homebrew
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Install Watchman (required for Metro bundler)
brew install watchman

# Install Xcode from App Store, then:
xcode-select --install

# Install CocoaPods (needed for bare workflow / EAS build)
sudo gem install cocoapods

# For Android: Install Android Studio, then:
# Configure ANDROID_HOME in ~/.zshrc or ~/.bash_profile:
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

### Windows (Android only — iOS requires macOS)
```powershell
# Install Node.js via winget
winget install OpenJS.NodeJS.LTS

# Install Android Studio from https://developer.android.com/studio
# Configure system environment variables:
# ANDROID_HOME = C:\Users\<user>\AppData\Local\Android\Sdk
# Add to PATH: %ANDROID_HOME%\emulator
# Add to PATH: %ANDROID_HOME%\platform-tools
```

### Linux (Android only)
```bash
# Install Node.js via nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
nvm install --lts

# Install Android Studio from https://developer.android.com/studio
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
```

---

## Running on Physical Devices

### iOS Physical Device (macOS only)
1. Install **Expo Go** from the App Store
2. Run `npm start`
3. Scan the QR code in the terminal with your iPhone camera

> **Note:** Camera and biometrics require a physical device — iOS Simulator does not support them.

### Android Physical Device
1. Enable **Developer Mode**: Settings → About Phone → tap "Build Number" 7 times
2. Enable **USB Debugging**: Developer Options → USB Debugging
3. Connect device via USB
4. Run `npm run android`

---

## Running Tests

```bash
# Run all tests (single pass)
npm test

# Watch mode (re-runs on file change)
npm run test:watch

# Coverage report (outputs to ./coverage/)
npm run test:coverage

# Type checking only
npm run type-check

# Lint
npm run lint
```

---

## Common Issues

### Metro bundler port conflict
```bash
# Kill the process on port 8081
npx kill-port 8081
npm start
```

### Module resolution errors after npm install
```bash
# Clear Metro cache
npx expo start --clear
```

### Android build fails (INSTALL_FAILED_INSUFFICIENT_STORAGE)
- Open Android Studio → AVD Manager → increase internal storage for the emulator

### iOS Simulator: "Could not find iPhone Simulator"
```bash
xcrun simctl list devices
# Then open Xcode → Simulator and boot a device
```

### SecureStore not available in Expo Go
- `expo-secure-store` requires a development build or a device with a compatible OS.
- For Expo Go testing, storage will gracefully degrade.

---

## Development Build (recommended for full feature testing)

For biometrics and SecureStore to work fully, build a **development client**:

```bash
# Install EAS CLI
npm install -g eas-cli

# Log in to Expo account
eas login

# Configure EAS project
eas build:configure

# Build dev client for iOS Simulator
eas build --profile development-simulator --platform ios

# Build dev client for Android
eas build --profile development --platform android

# After build completes, install on device and run:
npm start
```

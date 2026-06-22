# Google Drive Backup Setup

## Overview

The backup feature uses Google OAuth 2.0 to let users sign in with their Google account (no password input). Backups are stored in the **App Data** folder of their Google Drive — hidden from the user's regular file browser, accessible only by this app.

---

## Step 1 — Create a Google Cloud Project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **Select a project** → **New Project**
3. Name it (e.g. "Authenticator App") → **Create**

---

## Step 2 — Enable the Google Drive API

1. Go to **APIs & Services → Library**
2. Search for **"Google Drive API"**
3. Click it → **Enable**

---

## Step 3 — Create OAuth Credentials

### For Android

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth client ID**
3. Application type: **Android**
4. Name: `Android Client`
5. Package name: `com.yourcompany.authenticator` (must match `app.json`)
6. SHA-1 fingerprint: run this command to get it:
   ```bash
   # Debug keystore (for development):
   keytool -keystore ~/.android/debug.keystore -list -v -alias androiddebugkey -storepass android
   
   # Production keystore:
   keytool -keystore your-release-key.jks -list -v
   ```
7. Click **Create** → copy the **Client ID**

### For iOS

1. Create another OAuth client ID
2. Application type: **iOS**
3. Bundle ID: `com.yourcompany.authenticator` (must match `app.json`)
4. Click **Create** → copy the **Client ID**

### For Web (required as a fallback)

1. Create another OAuth client ID
2. Application type: **Web application**
3. Authorized redirect URIs: add `https://auth.expo.io/@your-expo-username/authenticator-app`
4. Click **Create** → copy the **Client ID**

---

## Step 4 — Configure the App

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

> **Note:** The `EXPO_PUBLIC_` prefix makes variables available in the client bundle. Never put secret keys here — OAuth client IDs are public by design.

---

## Step 5 — Add OAuth Scope to app.json

Add the Google Sign-In plugin to your `app.json`:

```json
{
  "expo": {
    "plugins": [
      ["expo-auth-session"]
    ]
  }
}
```

---

## Step 6 — Configure OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**
2. User type: **External** → **Create**
3. App name: `Authenticator`
4. Support email: your email
5. Add scopes:
   - `https://www.googleapis.com/auth/drive.appdata` (App Data folder access)
   - `openid`, `email`, `profile`
6. Add test users (your Gmail) while in development
7. **Save and Continue**

> For production, you'll need to submit for Google verification to remove the "unverified app" warning.

---

## Testing in Development

While in **Testing** mode on the OAuth consent screen, only accounts you add as test users can sign in. Add your own Gmail account to test.

During development with Expo Go, you may see a warning that the app is unverified — this is expected. Tap **Continue** to proceed.

---

## How the Encryption Works

```
Google User ID (stable, from OAuth)
         │
         ▼
SHA-256("user_id:authenticator-backup-v1:do-not-share")
         │
         ▼
256-bit encryption key
         │
         ▼
XOR-encrypt account data ──► Encrypted blob ──► Google Drive App Data
```

- Same Google account on any device → same key → can decrypt
- Different Google account → different key → cannot decrypt
- Google itself cannot read the account data (it's encrypted)
- Key never leaves the device (derived locally each time)

---

## Troubleshooting

**"App not verified" warning:** Expected during development. Click "Continue" to proceed.

**"Error 403: access_denied":** Make sure your test email is added to the OAuth consent screen's test users list.

**"redirect_uri_mismatch":** The web client's authorized redirect URI must exactly match your Expo project's auth callback URL. Check your Expo username and slug in `app.json`.

**Sign-in works but upload fails:** Make sure the Google Drive API is enabled in your Cloud Console project.

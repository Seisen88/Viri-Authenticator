import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import Svg, { Path, Circle, Ellipse } from 'react-native-svg';
import { BiometricType } from '../hooks/useBiometric';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';

interface BiometricLockProps {
  biometricType: BiometricType;
  isAuthenticating: boolean;
  error: string | null;
  onAuthenticate: () => void;
  onUsePIN: () => void;
  pinEnabled: boolean;
}

function getBiometricLabel(type: BiometricType): string {
  switch (type) {
    case 'faceId': return 'Face ID';
    case 'fingerprint': return 'Touch ID';
    case 'iris': return 'Iris Scan';
    default: return 'Biometrics';
  }
}

const FingerprintIcon: React.FC<{ size?: number; color?: string }> = ({ size = 44, color = Colors.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 1C9.2 1 6.8 2.1 5 3.9" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M19 3.9C17.2 2.1 14.8 1 12 1" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M1 12c0-1.9.4-3.7 1.2-5.3" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M21.8 6.7C22.6 8.3 23 10.1 23 12" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M5 19.1C3.1 17.2 2 14.7 2 12" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M12 7c-2.8 0-5 2.2-5 5 0 3.9 1.8 7.4 4.5 9.7" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M16.5 8.5C15.7 7.6 14.4 7 13 7" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M17 12c0 1.7-.4 3.4-1 4.8" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M9 12c0-1.7 1.3-3 3-3s3 1.3 3 3c0 2.4-.7 4.7-1.9 6.6" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
    <Path d="M12 12v.01" stroke={color} strokeWidth="2" strokeLinecap="round"/>
  </Svg>
);

const FaceIdIcon: React.FC<{ size?: number; color?: string }> = ({ size = 44, color = Colors.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v2M16 20h2a2 2 0 0 0 2-2v-2" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M9 10h.01M15 10h.01" stroke={color} strokeWidth="2" strokeLinecap="round"/>
    <Path d="M9.5 15a3.5 3.5 0 0 0 5 0" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
  </Svg>
);

const LockIcon: React.FC<{ size?: number; color?: string }> = ({ size = 44, color = Colors.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 11V7a5 5 0 0 1 10 0v4" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M5 11h14v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V11Z" stroke={color} strokeWidth="1.5" strokeLinejoin="round"/>
    <Circle cx="12" cy="16" r="1.5" fill={color}/>
  </Svg>
);

function BiometricIcon({ type, size, color }: { type: BiometricType; size?: number; color?: string }) {
  if (type === 'faceId') return <FaceIdIcon size={size} color={color} />;
  if (type === 'fingerprint') return <FingerprintIcon size={size} color={color} />;
  return <LockIcon size={size} color={color} />;
}

export const BiometricLock: React.FC<BiometricLockProps> = ({
  biometricType,
  isAuthenticating,
  error,
  onAuthenticate,
  onUsePIN,
  pinEnabled,
}) => {
  const label = getBiometricLabel(biometricType);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.iconButton, isAuthenticating && styles.iconButtonActive]}
        onPress={onAuthenticate}
        disabled={isAuthenticating}
        activeOpacity={0.7}
      >
        {isAuthenticating ? (
          <ActivityIndicator size="large" color={Colors.white} />
        ) : (
          <BiometricIcon type={biometricType} size={44} color={Colors.white} />
        )}
      </TouchableOpacity>

      <Text style={styles.title}>
        {isAuthenticating ? 'Authenticating…' : `Unlock with ${label}`}
      </Text>

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <Text style={styles.hint}>Tap to authenticate</Text>
      )}

      {pinEnabled && (
        <>
          <View style={styles.divider} />
          <TouchableOpacity
            style={styles.pinButton}
            onPress={onUsePIN}
            disabled={isAuthenticating}
          >
            <Text style={styles.pinButtonText}>Use PIN Instead</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
  },
  iconButton: {
    width: 96,
    height: 96,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.gray900,
    borderWidth: 2,
    borderColor: Colors.gray700,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  iconButtonActive: {
    borderColor: Colors.gray500,
    backgroundColor: Colors.gray800,
  },
  title: {
    fontSize: Typography.fontSizeXl,
    fontWeight: Typography.fontWeightSemibold,
    color: Colors.white,
    marginBottom: Spacing.sm,
  },
  hint: {
    fontSize: Typography.fontSizeSm,
    color: Colors.gray500,
    marginBottom: Spacing.xl,
  },
  error: {
    fontSize: Typography.fontSizeSm,
    color: Colors.expiring,
    marginBottom: Spacing.xl,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  divider: {
    width: 48,
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xl,
  },
  pinButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  pinButtonText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray300,
    fontWeight: Typography.fontWeightMedium,
  },
});

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { loadAccounts } from '../utils/storage';
import { buildGoogleAuthMigrationUrls } from '../utils/googleAuthMigration';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const QR_SIZE = Math.min(SCREEN_WIDTH - Spacing.xxxl * 2, 280);

export const ExportToGAScreen: React.FC = () => {
  const [urls, setUrls] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function generate() {
      try {
        const accounts = await loadAccounts();
        if (accounts.length === 0) {
          setError('No accounts to export.');
          return;
        }
        const migrationUrls = buildGoogleAuthMigrationUrls(accounts);
        setUrls(migrationUrls);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to generate QR codes.');
      } finally {
        setIsLoading(false);
      }
    }
    generate();
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((i) => Math.min(urls.length - 1, i + 1));
  }, [urls.length]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.white} />
          <Text style={styles.loadingText}>Generating QR codes…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <View style={styles.centered}>
          <Text style={styles.errorIcon}>⚠</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const totalBatches = urls.length;
  const isMultiBatch = totalBatches > 1;

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.content}>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>Open Google Authenticator</Text>
          <Text style={styles.instructionsText}>
            Tap <Text style={styles.bold}>⋮ → Transfer accounts → Import accounts</Text>
            {' '}then scan {isMultiBatch ? 'each QR code below in order' : 'the QR code below'}.
          </Text>
        </View>

        {/* QR Code */}
        <View style={styles.qrContainer}>
          <View style={styles.qrFrame}>
            <QRCode
              value={urls[currentIndex]}
              size={QR_SIZE}
              backgroundColor="#FFFFFF"
              color="#000000"
            />
          </View>

          {isMultiBatch && (
            <Text style={styles.batchLabel}>
              QR Code {currentIndex + 1} of {totalBatches}
            </Text>
          )}
        </View>

        {/* Navigation (only shown when multiple QR codes needed) */}
        {isMultiBatch && (
          <View style={styles.navigation}>
            <TouchableOpacity
              style={[styles.navBtn, currentIndex === 0 && styles.navBtnDisabled]}
              onPress={handlePrev}
              disabled={currentIndex === 0}
            >
              <Text style={styles.navBtnText}>← Previous</Text>
            </TouchableOpacity>

            {/* Dots */}
            <View style={styles.dots}>
              {urls.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === currentIndex && styles.dotActive]}
                />
              ))}
            </View>

            <TouchableOpacity
              style={[styles.navBtn, currentIndex === urls.length - 1 && styles.navBtnDisabled]}
              onPress={handleNext}
              disabled={currentIndex === urls.length - 1}
            >
              <Text style={styles.navBtnText}>Next →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Warning */}
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            ⚠ Keep this screen private. These QR codes contain all your account secrets.
          </Text>
        </View>

        {/* Progress indicator for multi-batch */}
        {isMultiBatch && currentIndex === urls.length - 1 && (
          <View style={styles.doneBox}>
            <Text style={styles.doneText}>
              ✓ All QR codes scanned — your accounts are now in Google Authenticator.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.black },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray400,
  },
  errorIcon: { fontSize: 40, marginBottom: Spacing.md },
  errorText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.expiring,
    textAlign: 'center',
  },
  instructions: {
    width: '100%',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xl,
  },
  instructionsTitle: {
    fontSize: Typography.fontSizeMd,
    fontWeight: '600',
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  instructionsText: {
    fontSize: Typography.fontSizeSm,
    color: Colors.gray400,
    lineHeight: 20,
  },
  bold: { fontWeight: '600', color: Colors.gray200 },
  qrContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  qrFrame: {
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  batchLabel: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray400,
    fontWeight: '500',
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: Spacing.xl,
  },
  navBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  navBtnDisabled: {
    opacity: 0.3,
  },
  navBtnText: {
    fontSize: Typography.fontSizeSm,
    color: Colors.white,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gray700,
  },
  dotActive: {
    backgroundColor: Colors.white,
    width: 18,
  },
  warningBox: {
    width: '100%',
    backgroundColor: '#1A1200',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#3A2E00',
    marginBottom: Spacing.md,
  },
  warningText: {
    fontSize: Typography.fontSizeXs,
    color: '#F59E0B',
    lineHeight: 18,
  },
  doneBox: {
    width: '100%',
    backgroundColor: '#0F2E1A',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#1A4D2E',
  },
  doneText: {
    fontSize: Typography.fontSizeXs,
    color: '#4ADE80',
    lineHeight: 18,
  },
});

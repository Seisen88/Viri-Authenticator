import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { Dialog } from '../components/Dialog';
import Svg, { Path, Circle, Polyline, Line } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { usePremium, FREE_ACCOUNT_LIMIT } from '../contexts/PremiumContext';
import { useTheme } from '../contexts/ThemeContext';
import { Typography, Spacing, BorderRadius } from '../theme';

const CrownIcon: React.FC<{ size?: number; color?: string }> = ({ size = 32, color = '#FFD54F' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 19h20M3 9l4 5 5-8 5 8 4-5v10H3V9z"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      fill={color} fillOpacity="0.15"
    />
  </Svg>
);

const CheckIcon: React.FC<{ size?: number; color?: string }> = ({ size = 18, color = '#66BB6A' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline points="20 6 9 17 4 12" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CloseIcon: React.FC<{ size?: number; color?: string }> = ({ size = 20, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="18" y1="6" x2="6" y2="18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Line x1="6" y1="6" x2="18" y2="18" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

const FEATURES = [
  {
    title: 'Unlimited Accounts',
    sub: `Free plan is limited to ${FREE_ACCOUNT_LIMIT} accounts`,
  },
  {
    title: 'Google Drive Backup',
    sub: 'Encrypted cloud backup & restore',
  },
  {
    title: 'Exclusive App Icons',
    sub: '20 premium icon themes for your home screen',
  },
];

export const PremiumScreen: React.FC = () => {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { offerings, purchase, restore, isPremium } = usePremium();
  const [buying, setBuying] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; message: string } | null>(null);

  const pkg = offerings?.current?.availablePackages?.[0] ?? null;

  const handlePurchase = async () => {
    if (!pkg) {
      setDialog({ title: 'Not Available', message: 'Purchases are not configured yet. Check back soon.' });
      return;
    }
    setBuying(true);
    try {
      await purchase(pkg);
      setDialog({ title: 'Welcome to Premium!', message: 'All features are now unlocked.' });
    } catch (e: any) {
      if (!e?.userCancelled) {
        setDialog({ title: 'Purchase Failed', message: e?.message ?? 'Something went wrong.' });
      }
    } finally {
      setBuying(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      await restore();
      setDialog({ title: 'Restored', message: isPremium ? 'Your premium access has been restored.' : 'No active subscription found.' });
    } catch {
      setDialog({ title: 'Restore Failed', message: 'Could not restore purchases. Try again later.' });
    } finally {
      setRestoring(false);
    }
  };

  const priceLabel = pkg
    ? `${pkg.product.priceString} / ${pkg.packageType === 'ANNUAL' ? 'year' : 'month'}`
    : 'Loading…';

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
      <Dialog
        visible={!!dialog}
        title={dialog?.title ?? ''}
        message={dialog?.message}
        onDismiss={() => { setDialog(null); if (dialog?.title === 'Welcome to Premium!') navigation.goBack(); }}
        buttons={[{ text: 'OK', onPress: () => { if (dialog?.title === 'Welcome to Premium!') navigation.goBack(); } }]}
      />
      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <CloseIcon size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={[styles.crownBadge, { backgroundColor: '#1A1200', borderColor: '#FFD54F30' }]}>
            <CrownIcon size={36} color="#FFD54F" />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Viri Premium</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Unlock the full Viri experience
          </Text>
        </View>

        {/* Features */}
        <View style={[styles.featuresCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          {FEATURES.map((f, i) => (
            <React.Fragment key={f.title}>
              {i > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
              <View style={styles.featureRow}>
                <View style={styles.checkCircle}>
                  <CheckIcon size={16} color="#66BB6A" />
                </View>
                <View style={styles.featureText}>
                  <Text style={[styles.featureTitle, { color: colors.text }]}>{f.title}</Text>
                  <Text style={[styles.featureSub, { color: colors.textMuted }]}>{f.sub}</Text>
                </View>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* Price note */}
        <Text style={[styles.priceNote, { color: colors.textMuted }]}>
          One-time purchase · No subscription · Yours forever
        </Text>

        {/* Purchase button */}
        <TouchableOpacity
          style={[styles.purchaseBtn, buying && styles.purchaseBtnDisabled]}
          onPress={handlePurchase}
          disabled={buying || restoring}
          activeOpacity={0.85}
        >
          {buying ? (
            <ActivityIndicator color="#000" />
          ) : (
            <>
              <CrownIcon size={18} color="#000" />
              <Text style={styles.purchaseBtnText}>
                {isPremium ? 'Already Unlocked' : `Unlock Premium  ·  ${priceLabel}`}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Restore */}
        <TouchableOpacity onPress={handleRestore} disabled={buying || restoring} style={styles.restoreBtn}>
          {restoring
            ? <ActivityIndicator size="small" color={colors.textMuted} />
            : <Text style={[styles.restoreText, { color: colors.textMuted }]}>Restore Purchases</Text>
          }
        </TouchableOpacity>

        <Text style={[styles.legalText, { color: colors.textMuted }]}>
          Payment will be charged to your Google Play account. All sales are final.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  closeBtn: {
    alignSelf: 'flex-end',
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.huge,
    alignItems: 'center',
  },
  hero: { alignItems: 'center', marginBottom: Spacing.xxxl },
  crownBadge: {
    width: 80, height: 80, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.fontSize3xl,
    fontWeight: '700',
    marginBottom: Spacing.sm,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.fontSizeMd,
    textAlign: 'center',
  },
  featuresCard: {
    width: '100%',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  checkCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#0F2E1A',
    alignItems: 'center', justifyContent: 'center',
  },
  featureText: { flex: 1 },
  featureTitle: { fontSize: Typography.fontSizeMd, fontWeight: '600' },
  featureSub: { fontSize: Typography.fontSizeXs, marginTop: 2 },
  divider: { height: 1, marginLeft: Spacing.lg + 32 + Spacing.md },
  priceNote: {
    fontSize: Typography.fontSizeXs,
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  purchaseBtn: {
    width: '100%',
    backgroundColor: '#FFD54F',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  purchaseBtnDisabled: { opacity: 0.6 },
  purchaseBtnText: {
    fontSize: Typography.fontSizeMd,
    fontWeight: '700',
    color: '#000',
  },
  restoreBtn: {
    paddingVertical: Spacing.md,
    marginBottom: Spacing.xl,
  },
  restoreText: { fontSize: Typography.fontSizeSm },
  legalText: {
    fontSize: Typography.fontSizeXs,
    textAlign: 'center',
    lineHeight: 18,
  },
});

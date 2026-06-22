import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Dialog } from './Dialog';
import Svg, { Circle, Path } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Account, RootStackParamList } from '../types';
import { useTOTP } from '../hooks/useTOTP';
import { ServiceIcon } from './ServiceIcon';
import { hapticSuccess, hapticError } from '../utils/haptics';
import { formatToken } from '../utils/totp';
import { useTheme } from '../contexts/ThemeContext';
import { Spacing, Typography, BorderRadius } from '../theme';

type CardNavProp = StackNavigationProp<RootStackParamList>;

interface AccountCardProps {
  account: Account;
  onDelete: (id: string) => void;
  onToggleFavorite?: (id: string) => void;
  onCounterIncrement?: (id: string, newCounter: number) => void;
  compact?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
}

const ICON_SIZE = 68;
const RING_STROKE = 3;
const RING_GAP = 4;
const RING_TOTAL = ICON_SIZE + (RING_STROKE + RING_GAP) * 2;

export const AccountCard: React.FC<AccountCardProps> = ({
  account,
  onDelete,
  onToggleFavorite,
  onCounterIncrement,
  compact = false,
  selectable = false,
  selected = false,
  onSelect,
}) => {
  const navigation = useNavigation<CardNavProp>();
  const { colors } = useTheme();
  const isHOTP = account.type === 'hotp';

  const { token, nextToken, progress, isExpiring, error, incrementCounter } = useTOTP({
    secret: account.secret,
    algorithm: account.algorithm,
    digits: account.digits,
    period: account.period,
    type: account.type ?? 'totp',
    counter: account.counter ?? 0,
    onCounterIncrement: (n) => onCounterIncrement?.(account.id, n),
  });

  const [copied, setCopied] = useState(false);
  const [dialog, setDialog] = useState<'options' | 'delete' | null>(null);

  const handleCopy = useCallback(async () => {
    if (!token || token === '------') return;
    if (selectable && onSelect) { onSelect(account.id); return; }
    await Clipboard.setStringAsync(token);
    await hapticSuccess();
    setCopied(true);
    // Auto-clear clipboard after 30s
    setTimeout(async () => {
      setCopied(false);
      const current = await Clipboard.getStringAsync();
      if (current === token) await Clipboard.setStringAsync('');
    }, 30000);
    setTimeout(() => setCopied(false), 1500);
  }, [token, selectable, onSelect, account.id]);

  const handleLongPress = useCallback(() => {
    if (selectable && onSelect) { onSelect(account.id); return; }
    hapticError();
    setDialog('options');
  }, [account, navigation, onDelete, selectable, onSelect]);

  const dialogs = (
    <>
      <Dialog
        visible={dialog === 'options'}
        title={account.issuer}
        message={account.label}
        onDismiss={() => setDialog(null)}
        buttons={[
          { text: 'Edit', onPress: () => navigation.navigate('EditAccount', { account }) },
          { text: 'Remove', style: 'destructive', onPress: () => setDialog('delete') },
          { text: 'Cancel', style: 'cancel' },
        ]}
      />
      <Dialog
        visible={dialog === 'delete'}
        title="Remove Account"
        message={`Remove "${account.issuer}"? This cannot be undone.`}
        onDismiss={() => setDialog(null)}
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: () => onDelete(account.id) },
        ]}
      />
    </>
  );

  // ── Compact / grid mode ──────────────────────────────────────────────────
  if (compact) {
    return (
      <>
        {dialogs}
        <TouchableOpacity
          style={[s.gridItem, selected && { opacity: 0.6 }]}
          onPress={selectable ? () => onSelect?.(account.id) : handleCopy}
          onLongPress={handleLongPress}
          delayLongPress={500}
          activeOpacity={0.7}
        >
          {selectable && (
            <View style={[s.checkbox, selected && { backgroundColor: colors.white, borderColor: colors.white }]}>
              {selected && <Text style={{ color: colors.black, fontSize: 10, fontWeight: '700' }}>✓</Text>}
            </View>
          )}
          <LogoRing issuer={account.issuer} progress={isHOTP ? 1 : progress} isExpiring={isExpiring} color={account.color} colors={colors} />
          <Text style={[s.gridLabel, { color: colors.text }]} numberOfLines={1}>{account.issuer}</Text>
          <Text style={[s.gridSub, { color: colors.textMuted }]} numberOfLines={1}>{account.label}</Text>
          {copied && <Text style={[s.gridCopied, { color: colors.textSecondary }]}>Copied</Text>}
        </TouchableOpacity>
      </>
    );
  }

  // ── Full / list mode ─────────────────────────────────────────────────────
  return (
    <>
      {dialogs}
    <TouchableOpacity
      style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }, selected && { borderColor: colors.gray400 }]}
      onPress={selectable ? () => onSelect?.(account.id) : handleCopy}
      onLongPress={handleLongPress}
      delayLongPress={500}
      activeOpacity={0.8}
    >
      <View style={s.row}>
        {selectable && (
          <View style={[s.checkbox, selected && { backgroundColor: colors.white, borderColor: colors.white }]}>
            {selected && <Text style={{ color: colors.black, fontSize: 10, fontWeight: '700' }}>✓</Text>}
          </View>
        )}

        <LogoRing issuer={account.issuer} progress={isHOTP ? 1 : progress} isExpiring={isExpiring} color={account.color} colors={colors} />

        <View style={s.info}>
          <View style={s.titleRow}>
            <Text style={[s.title, { color: colors.text }]} numberOfLines={1}>{account.issuer}</Text>
            {account.isFavorite && (
              <TouchableOpacity onPress={() => onToggleFavorite?.(account.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <StarIcon filled color="#F59E0B" size={13} />
              </TouchableOpacity>
            )}
          </View>
          <Text style={[s.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>{account.label}</Text>
          {account.notes ? (
            <Text style={[s.notes, { color: colors.textMuted }]} numberOfLines={1}>{account.notes}</Text>
          ) : (
            <Text style={[s.hint, copied && { color: colors.textSecondary }]}>
              {copied ? '✓ Copied · clears in 30s' : 'Tap to copy · Hold for options'}
            </Text>
          )}
        </View>

        <View style={s.tokenSection}>
          {error ? (
            <Text style={s.errorText}>Error</Text>
          ) : isHOTP ? (
            <>
              <Text style={[s.token, { color: colors.text }]}>{formatToken(token)}</Text>
              <TouchableOpacity style={[s.nextBtn, { borderColor: colors.border }]} onPress={incrementCounter}>
                <Text style={[s.nextBtnText, { color: colors.textSecondary }]}>Next</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={[s.token, { color: colors.text }, isExpiring && s.tokenExpiring]}>{formatToken(token)}</Text>
              <Text style={[s.nextToken, { color: colors.textMuted }]}>{formatToken(nextToken)}</Text>
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
    </>
  );
};

// ── LogoRing ──────────────────────────────────────────────────────────────────

const LogoRing: React.FC<{
  issuer: string;
  progress: number;
  isExpiring: boolean;
  color?: string;
  colors: ReturnType<typeof useTheme>['colors'];
}> = ({ issuer, progress, isExpiring, color, colors }) => {
  const center = RING_TOTAL / 2;
  const radius = center - RING_STROKE / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const trackColor = isExpiring ? colors.expiring + '30' : color ? color + '30' : colors.gray800;
  const progressColor = isExpiring ? colors.expiring : color ?? colors.gray500;

  return (
    <View style={[lr.wrapper, { width: RING_TOTAL, height: RING_TOTAL }]}>
      <Svg width={RING_TOTAL} height={RING_TOTAL} style={StyleSheet.absoluteFill}>
        <Circle cx={center} cy={center} r={radius} stroke={trackColor} strokeWidth={RING_STROKE} fill="none" />
        <Circle
          cx={center} cy={center} r={radius}
          stroke={progressColor} strokeWidth={RING_STROKE} fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <ServiceIcon issuer={issuer} size={ICON_SIZE} borderRadius={ICON_SIZE / 2} colorOverride={color} />
    </View>
  );
};

const lr = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
});

// ── StarIcon ──────────────────────────────────────────────────────────────────

const StarIcon: React.FC<{ filled?: boolean; color?: string; size?: number }> = ({
  filled = false, color = '#F59E0B', size = 14,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <Path
      d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    />
  </Svg>
);

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.xs + 1,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  info: { flex: 1, justifyContent: 'center', gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  title: { fontSize: Typography.fontSizeMd, fontWeight: '700', lineHeight: 20, flexShrink: 1 },
  subtitle: { fontSize: Typography.fontSizeXs, lineHeight: 16 },
  notes: { fontSize: 10, lineHeight: 14, fontStyle: 'italic' },
  hint: { fontSize: 10, color: '#525252', marginTop: 2 },
  tokenSection: { alignItems: 'flex-end', justifyContent: 'center', minWidth: 100 },
  token: { fontSize: Typography.fontSize2xl, fontWeight: '800', letterSpacing: 2, lineHeight: 30 },
  tokenExpiring: { color: '#DC2626' },
  nextToken: { fontSize: Typography.fontSizeSm, letterSpacing: 1.5, fontWeight: '500', lineHeight: 18 },
  nextBtn: {
    marginTop: Spacing.xs,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
  },
  nextBtnText: { fontSize: Typography.fontSizeXs, fontWeight: '600' },
  errorText: { fontSize: Typography.fontSizeSm, color: '#DC2626', fontStyle: 'italic' },
  // Grid
  gridItem: { width: '48%', alignItems: 'center', paddingVertical: Spacing.lg, gap: 3 },
  gridLabel: { fontSize: Typography.fontSizeSm, fontWeight: '600', textAlign: 'center', maxWidth: 100 },
  gridSub: { fontSize: 10, textAlign: 'center', maxWidth: 100 },
  gridCopied: { fontSize: 10, fontWeight: '500' },
  // Selection
  checkbox: {
    width: 20, height: 20,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: '#525252',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { useAccountsContext } from '../contexts/AccountsContext';
import { useTheme } from '../contexts/ThemeContext';
import { Typography, Spacing, BorderRadius } from '../theme';

type EditNavProp = StackNavigationProp<RootStackParamList, 'EditAccount'>;
type EditRouteProp = RouteProp<RootStackParamList, 'EditAccount'>;

const PALETTE = [
  '#6366F1', '#8B5CF6', '#EC4899', '#F59E0B',
  '#10B981', '#3B82F6', '#EF4444', '#14B8A6',
  '#F97316', '#84CC16', '#06B6D4', '#A855F7',
];

export const EditAccountScreen: React.FC = () => {
  const navigation = useNavigation<EditNavProp>();
  const route = useRoute<EditRouteProp>();
  const { account } = route.params;
  const { editAccount } = useAccountsContext();
  const { colors } = useTheme();

  const [issuer, setIssuer] = useState(account.issuer);
  const [label, setLabel] = useState(account.label);
  const [notes, setNotes] = useState(account.notes ?? '');
  const [isFavorite, setIsFavorite] = useState(account.isFavorite ?? false);
  const [color, setColor] = useState<string | undefined>(account.color);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ issuer?: string; label?: string }>({});

  const validate = useCallback((): boolean => {
    const e: { issuer?: string; label?: string } = {};
    if (!issuer.trim()) e.issuer = 'Service name is required.';
    if (!label.trim()) e.label = 'Account label is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [issuer, label]);

  const handleSave = useCallback(async () => {
    if (!validate() || saving) return;
    setSaving(true);
    try {
      await editAccount({
        ...account,
        issuer: issuer.trim(),
        label: label.trim(),
        notes: notes.trim() || undefined,
        isFavorite,
        color,
      });
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [validate, saving, account, issuer, label, notes, isFavorite, color, editAccount, navigation]);

  const s = makeStyles(colors);

  return (
    <SafeAreaView style={s.screen} edges={['bottom']}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">

          {/* Favorite */}
          <TouchableOpacity style={s.favoriteRow} onPress={() => setIsFavorite((v) => !v)} activeOpacity={0.7}>
            <StarIcon filled={isFavorite} color={isFavorite ? '#F59E0B' : colors.textMuted} size={20} />
            <Text style={[s.favoriteLabel, isFavorite && { color: '#F59E0B' }]}>
              {isFavorite ? 'Pinned to top' : 'Pin to top'}
            </Text>
          </TouchableOpacity>

          {/* Service name */}
          <View style={s.field}>
            <Text style={s.label}>Service Name</Text>
            <TextInput
              style={[s.input, errors.issuer && s.inputError]}
              value={issuer}
              onChangeText={setIssuer}
              placeholder="e.g. GitHub"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
            />
            {errors.issuer && <Text style={s.error}>{errors.issuer}</Text>}
          </View>

          {/* Account */}
          <View style={s.field}>
            <Text style={s.label}>Account</Text>
            <TextInput
              style={[s.input, errors.label && s.inputError]}
              value={label}
              onChangeText={setLabel}
              placeholder="e.g. user@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {errors.label && <Text style={s.error}>{errors.label}</Text>}
          </View>

          {/* Notes */}
          <View style={s.field}>
            <Text style={s.label}>Notes</Text>
            <TextInput
              style={[s.input, { height: 80, textAlignVertical: 'top', paddingTop: Spacing.md }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional notes…"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={200}
            />
          </View>

          {/* Color */}
          <View style={s.field}>
            <Text style={s.label}>Icon Color</Text>
            <View style={s.palette}>
              <TouchableOpacity
                style={[s.colorSwatch, s.colorSwatchClear, !color && s.colorSwatchSelected]}
                onPress={() => setColor(undefined)}
              >
                <Text style={{ color: colors.textMuted, fontSize: 10 }}>Auto</Text>
              </TouchableOpacity>
              {PALETTE.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[s.colorSwatch, { backgroundColor: c }, color === c && s.colorSwatchSelected]}
                  onPress={() => setColor(c)}
                />
              ))}
            </View>
          </View>

          {/* Secret note */}
          <View style={s.secretBox}>
            <Text style={s.secretLabel}>2FA Key</Text>
            <Text style={s.secretNote}>
              The key cannot be changed. Delete and re-add to use a new key.
            </Text>
          </View>

          <TouchableOpacity
            style={[s.saveBtn, saving && s.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator size="small" color={colors.black} />
              : <Text style={[s.saveBtnText, { color: colors.black }]}>Save Changes</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const StarIcon: React.FC<{ filled?: boolean; color?: string; size?: number }> = ({ filled = false, color = '#F59E0B', size = 14 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <Path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    content: { padding: Spacing.lg, paddingBottom: Spacing.huge },
    favoriteRow: {
      flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
      paddingVertical: Spacing.md, marginBottom: Spacing.md,
    },
    favoriteLabel: { fontSize: Typography.fontSizeMd, color: colors.textSecondary, fontWeight: '500' },
    field: { marginBottom: Spacing.xl },
    label: {
      fontSize: Typography.fontSizeSm, fontWeight: '600', color: colors.textSecondary,
      marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.8,
    },
    input: {
      backgroundColor: colors.surfaceElevated, borderWidth: 1, borderColor: colors.border,
      borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
      fontSize: Typography.fontSizeMd, color: colors.text,
    },
    inputError: { borderColor: colors.expiring },
    error: { fontSize: Typography.fontSizeXs, color: colors.expiring, marginTop: Spacing.xs },
    palette: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
    colorSwatch: { width: 36, height: 36, borderRadius: BorderRadius.full, alignItems: 'center', justifyContent: 'center' },
    colorSwatchClear: { backgroundColor: colors.surfaceElevated, borderWidth: 1, borderColor: colors.border },
    colorSwatchSelected: { borderWidth: 3, borderColor: colors.white },
    secretBox: {
      backgroundColor: colors.surfaceElevated, borderRadius: BorderRadius.md,
      borderWidth: 1, borderColor: colors.border, padding: Spacing.md, marginBottom: Spacing.xxxl,
    },
    secretLabel: { fontSize: Typography.fontSizeSm, fontWeight: '600', color: colors.textMuted, marginBottom: 4 },
    secretNote: { fontSize: Typography.fontSizeXs, color: colors.textMuted, lineHeight: 18 },
    saveBtn: { backgroundColor: colors.white, borderRadius: BorderRadius.md, paddingVertical: Spacing.lg, alignItems: 'center' },
    saveBtnDisabled: { opacity: 0.5 },
    saveBtnText: { fontSize: Typography.fontSizeMd, fontWeight: '700' },
  });
}

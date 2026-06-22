import React, { useCallback, useLayoutEffect, useState, useMemo, useRef } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, TextInput, LayoutAnimation, RefreshControl,
} from 'react-native';
import { Dialog } from '../components/Dialog';
import Svg, { Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAccountsContext } from '../contexts/AccountsContext';
import { useTheme } from '../contexts/ThemeContext';
import { AccountCard } from '../components/AccountCard';
import {
  SearchIcon, SettingsIcon, PlusIcon, ArrowLeftIcon,
  CloseIcon, ListViewIcon, GridViewIcon,
} from '../components/Icons';
import { Account, RootStackParamList } from '../types';
import { Typography, Spacing, BorderRadius } from '../theme';
import { usePremium, FREE_ACCOUNT_LIMIT } from '../contexts/PremiumContext';

type HomeNavProp = StackNavigationProp<RootStackParamList, 'Home'>;
type ViewMode = 'list' | 'grid';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const { colors } = useTheme();
  const { accounts, isLoading, error, removeAccounts, toggleFavorite, editAccount, reorder, refreshAccounts } = useAccountsContext();
  const { isPremium } = usePremium();

  const [search, setSearch] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const searchRef = useRef<TextInput>(null);

  const openSearch = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSearchActive(true);
    setTimeout(() => searchRef.current?.focus(), 50);
  }, []);

  const closeSearch = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSearchActive(false);
    setSearch('');
  }, []);

  const switchViewMode = useCallback((mode: ViewMode) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setViewMode(mode);
  }, []);

  const enterSelectMode = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectMode(true);
    setSelected(new Set());
  }, []);

  const exitSelectMode = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectMode(false);
    setSelected(new Set());
  }, []);

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelected(new Set(accounts.map((a) => a.id)));
  }, [accounts]);

  const handleBatchDelete = useCallback(() => {
    if (selected.size === 0) return;
    setShowDeleteDialog(true);
  }, [selected]);

  const handleCounterIncrement = useCallback(async (id: string, newCounter: number) => {
    const account = accounts.find((a) => a.id === id);
    if (account) await editAccount({ ...account, counter: newCounter });
  }, [accounts, editAccount]);

  const moveAccount = useCallback(async (id: string, direction: 'up' | 'down') => {
    const sorted = [...accounts].sort((a, b) => (a.sortOrder ?? a.createdAt) - (b.sortOrder ?? b.createdAt));
    const idx = sorted.findIndex((a) => a.id === id);
    if (direction === 'up' && idx <= 0) return;
    if (direction === 'down' && idx >= sorted.length - 1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    [sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]];
    await reorder(sorted.map((a) => a.id));
  }, [accounts, reorder]);

  useLayoutEffect(() => {
    if (selectMode) {
      navigation.setOptions({
        headerTitle: () => (
          <Text style={[styles.selectTitle, { color: colors.text }]}>
            {selected.size} selected
          </Text>
        ),
        headerRight: () => (
          <View style={styles.selectActions}>
            <TouchableOpacity onPress={selectAll} style={styles.selectActionBtn}>
              <Text style={[styles.selectActionText, { color: colors.text }]}>All</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleBatchDelete} style={styles.selectActionBtn} disabled={selected.size === 0}>
              <Text style={[styles.selectActionText, { color: selected.size > 0 ? colors.expiring : colors.textMuted }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        ),
        headerLeft: () => (
          <TouchableOpacity style={styles.settingsBtn} onPress={exitSelectMode}>
            <Text style={[styles.selectActionText, { color: colors.text }]}>Cancel</Text>
          </TouchableOpacity>
        ),
      });
    } else {
      navigation.setOptions({
        headerTitle: undefined,
        headerRight: () => (
          <TouchableOpacity
            style={[styles.headerBtn, { backgroundColor: colors.gray900, borderColor: colors.border }]}
            onPress={() => {
              if (!isPremium && accounts.length >= FREE_ACCOUNT_LIMIT) {
                navigation.navigate('Premium');
              } else {
                navigation.navigate('AddAccount');
              }
            }}
          >
            <PlusIcon size={20} color={colors.text} />
          </TouchableOpacity>
        ),
        headerLeft: () => (
          <TouchableOpacity style={styles.settingsBtn} onPress={() => navigation.navigate('Settings')}>
            <SettingsIcon size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        ),
      });
    }
  }, [navigation, selectMode, selected, colors, selectAll, handleBatchDelete, exitSelectMode]);

  // Favorites first, then sortOrder
  const sorted = useMemo(() => {
    return [...accounts].sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
      return (a.sortOrder ?? a.createdAt) - (b.sortOrder ?? b.createdAt);
    });
  }, [accounts]);

  const filtered = useMemo(() => {
    if (!search.trim()) return sorted;
    const q = search.toLowerCase();
    return sorted.filter((a) =>
      a.issuer.toLowerCase().includes(q) || a.label.toLowerCase().includes(q),
    );
  }, [sorted, search]);

  const renderAccount = useCallback(({ item }: { item: Account }) => (
    <AccountCard
      account={item}
      onDelete={(id) => removeAccounts([id])}
      onToggleFavorite={toggleFavorite}
      onCounterIncrement={handleCounterIncrement}
      compact={viewMode === 'grid'}
      selectable={selectMode}
      selected={selected.has(item.id)}
      onSelect={toggleSelect}
    />
  ), [viewMode, selectMode, selected, toggleSelect, toggleFavorite, handleCounterIncrement, removeAccounts]);

  const keyExtractor = useCallback((item: Account) => item.id, []);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.text} />
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.centered}>
          <Text style={[styles.errorTitle, { color: colors.text }]}>Failed to Load</Text>
          <Text style={[styles.errorSub, { color: colors.textSecondary }]}>{error}</Text>
          <TouchableOpacity style={[styles.retryBtn, { borderColor: colors.borderLight }]} onPress={refreshAccounts}>
            <Text style={[styles.retryBtnText, { color: colors.text }]}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
      <Dialog
        visible={showDeleteDialog}
        title="Remove Accounts"
        message={`Remove ${selected.size} account${selected.size !== 1 ? 's' : ''}? This cannot be undone.`}
        onDismiss={() => setShowDeleteDialog(false)}
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: async () => { await removeAccounts(Array.from(selected)); exitSelectMode(); } },
        ]}
      />
      {accounts.length > 0 && !selectMode && (
        <View style={styles.toolbar}>
          {searchActive ? (
            <View style={[styles.searchRow, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight }]}>
              <TouchableOpacity onPress={closeSearch} style={styles.searchBackBtn}>
                <ArrowLeftIcon size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <TextInput
                ref={searchRef}
                style={[styles.searchInput, { color: colors.text }]}
                value={search}
                onChangeText={setSearch}
                placeholder="Search accounts…"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')} style={[styles.searchClearBtn, { backgroundColor: colors.gray700 }]}>
                  <CloseIcon size={12} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <>
              <View style={styles.toolbarLeft}>
                <TouchableOpacity onPress={openSearch} style={[styles.iconBtn, { backgroundColor: colors.gray900, borderColor: colors.border }]}>
                  <SearchIcon size={17} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={enterSelectMode} style={[styles.iconBtn, { backgroundColor: colors.gray900, borderColor: colors.border }]}>
                  <SelectIcon size={17} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <View style={[styles.viewToggle, { backgroundColor: colors.gray900, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.toggleBtn, viewMode === 'list' && { backgroundColor: colors.gray700 }]}
                  onPress={() => switchViewMode('list')}>
                  <ListViewIcon size={15} color={viewMode === 'list' ? colors.text : colors.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleBtn, viewMode === 'grid' && { backgroundColor: colors.gray700 }]}
                  onPress={() => switchViewMode('grid')}>
                  <GridViewIcon size={15} color={viewMode === 'grid' ? colors.text : colors.textMuted} />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}

      <FlatList
        key={viewMode}
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderAccount}
        numColumns={viewMode === 'grid' ? 2 : 1}
        columnWrapperStyle={viewMode === 'grid' ? styles.gridRow : undefined}
        contentContainerStyle={[
          viewMode === 'grid' ? styles.gridList : styles.list,
          filtered.length === 0 && styles.listEmpty,
        ]}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refreshAccounts} tintColor={colors.textSecondary} />}
        ListHeaderComponent={accounts.length > 0 && !searchActive ? (
          <View>
            {!isPremium && accounts.length >= FREE_ACCOUNT_LIMIT && (
              <TouchableOpacity
                style={[styles.limitBanner, { backgroundColor: '#1A1200', borderColor: '#FFD54F40' }]}
                onPress={() => navigation.navigate('Premium')}
              >
                <Text style={styles.limitBannerText}>
                  Free limit reached ({FREE_ACCOUNT_LIMIT} accounts) · Upgrade to add more
                </Text>
              </TouchableOpacity>
            )}
            {accounts.length > 1 && (
              <Text style={[styles.count, { color: colors.textMuted }]}>
                {filtered.length} of {accounts.length} account{accounts.length !== 1 ? 's' : ''}
              </Text>
            )}
          </View>
        ) : null}
        ListEmptyComponent={search
          ? <NoResults query={search} onClear={closeSearch} colors={colors} />
          : <EmptyState onAdd={() => navigation.navigate('AddAccount')} colors={colors} />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

// ── Inline SVG icons ──────────────────────────────────────────────────────────

const SelectIcon: React.FC<{ size?: number; color?: string }> = ({ size = 18, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth="2" />
    <Rect x="14" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth="2" />
    <Rect x="3" y="14" width="7" height="7" rx="1" stroke={color} strokeWidth="2" />
    <Rect x="14" y="14" width="7" height="7" rx="1" stroke={color} strokeWidth="2" />
  </Svg>
);

// ── Empty states ──────────────────────────────────────────────────────────────

type Colors = ReturnType<typeof useTheme>['colors'];

const EmptyState: React.FC<{ onAdd: () => void; colors: Colors }> = ({ onAdd, colors }) => (
  <View style={styles.emptyContainer}>
    <Text style={[styles.emptyTitle, { color: colors.text }]}>No Accounts Yet</Text>
    <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
      Add your first account by scanning a QR code or entering a key manually.
    </Text>
    <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: colors.white }]} onPress={onAdd}>
      <Text style={[styles.emptyBtnText, { color: colors.black }]}>Add Account</Text>
    </TouchableOpacity>
  </View>
);

const NoResults: React.FC<{ query: string; onClear: () => void; colors: Colors }> = ({ query, onClear, colors }) => (
  <View style={styles.emptyContainer}>
    <Text style={[styles.emptyTitle, { color: colors.text }]}>No Results</Text>
    <Text style={[styles.emptySub, { color: colors.textSecondary }]}>No accounts match "{query}"</Text>
    <TouchableOpacity style={[styles.retryBtn, { borderColor: colors.borderLight }]} onPress={onClear}>
      <Text style={[styles.retryBtnText, { color: colors.text }]}>Clear Search</Text>
    </TouchableOpacity>
  </View>
);

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  toolbarLeft: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: {
    width: 38, height: 38,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    borderRadius: BorderRadius.md, borderWidth: 1,
    paddingHorizontal: Spacing.sm, height: 42, gap: Spacing.xs,
  },
  searchBackBtn: { padding: Spacing.xs },
  searchInput: { flex: 1, fontSize: Typography.fontSizeMd, padding: 0 },
  searchClearBtn: { width: 22, height: 22, borderRadius: BorderRadius.full, alignItems: 'center', justifyContent: 'center' },
  viewToggle: {
    flexDirection: 'row',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    padding: 3, gap: 2,
  },
  toggleBtn: { width: 34, height: 34, borderRadius: BorderRadius.full, alignItems: 'center', justifyContent: 'center' },
  list: { paddingTop: Spacing.xs, paddingBottom: Spacing.xxxl },
  gridList: { paddingTop: Spacing.xs, paddingBottom: Spacing.xxxl, paddingHorizontal: Spacing.lg },
  gridRow: { gap: Spacing.sm, justifyContent: 'flex-start' },
  listEmpty: { flexGrow: 1 },
  count: {
    fontSize: Typography.fontSizeXs,
    paddingHorizontal: Spacing.lg + Spacing.md,
    paddingBottom: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  headerBtn: {
    width: 38, height: 38,
    borderRadius: BorderRadius.full,
    alignItems: 'center', justifyContent: 'center',
    marginRight: Spacing.md, borderWidth: 1,
  },
  settingsBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, marginLeft: Spacing.xs },
  // Select mode
  selectTitle: { fontSize: Typography.fontSizeLg, fontWeight: '600' },
  selectActions: { flexDirection: 'row', gap: Spacing.md, marginRight: Spacing.md },
  selectActionBtn: { paddingHorizontal: Spacing.sm },
  selectActionText: { fontSize: Typography.fontSizeMd, fontWeight: '500' },
  // States
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxxl },
  errorTitle: { fontSize: Typography.fontSizeLg, fontWeight: '600', marginBottom: Spacing.sm },
  errorSub: { fontSize: Typography.fontSizeMd, textAlign: 'center', marginBottom: Spacing.xl },
  retryBtn: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1 },
  retryBtnText: { fontSize: Typography.fontSizeMd },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xxxl },
  emptyTitle: { fontSize: Typography.fontSizeXl, fontWeight: '600', marginBottom: Spacing.md },
  emptySub: { fontSize: Typography.fontSizeMd, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xxxl },
  emptyBtn: { paddingHorizontal: Spacing.xxxl, paddingVertical: Spacing.md, borderRadius: BorderRadius.md },
  emptyBtnText: { fontWeight: '600', fontSize: Typography.fontSizeMd },
  limitBanner: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  limitBannerText: { fontSize: Typography.fontSizeXs, color: '#FFD54F', textAlign: 'center' },
});

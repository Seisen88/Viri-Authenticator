import React, { useCallback } from 'react';
import { StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { AddAccount } from '../components/AddAccount';
import { useAccountsContext } from '../contexts/AccountsContext';
import { Account, RootStackParamList } from '../types';
import { Colors } from '../theme';

type AddAccountNavigationProp = StackNavigationProp<RootStackParamList, 'AddAccount'>;

export const AddAccountScreen: React.FC = () => {
  const navigation = useNavigation<AddAccountNavigationProp>();
  const { addAccount, addMultipleAccounts } = useAccountsContext();

  const handleAdd = useCallback(
    async (params: Omit<Account, 'id' | 'createdAt'>) => {
      try {
        await addAccount(params);
        Alert.alert(
          'Account Added',
          `${params.issuer} has been added to your authenticator.`,
          [{ text: 'Done', onPress: () => navigation.goBack() }],
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to save account.';
        throw new Error(message);
      }
    },
    [addAccount, navigation],
  );

  const handleAddMultiple = useCallback(
    async (params: Omit<Account, 'id' | 'createdAt'>[]): Promise<number> => {
      return addMultipleAccounts(params);
    },
    [addMultipleAccounts],
  );

  const handleCancel = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <AddAccount
        onAdd={handleAdd}
        onCancel={handleCancel}
        onAddMultiple={handleAddMultiple}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.black },
});

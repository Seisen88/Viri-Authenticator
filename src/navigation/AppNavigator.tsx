import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { HomeScreen } from '../screens/HomeScreen';
import { AddAccountScreen } from '../screens/AddAccountScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SetupPINScreen } from '../screens/SetupPINScreen';
import { EditAccountScreen } from '../screens/EditAccountScreen';
import { BackupScreen } from '../screens/BackupScreen';
import { ExportToGAScreen } from '../screens/ExportToGAScreen';
import { PremiumScreen } from '../screens/PremiumScreen';
import { AppIconScreen } from '../screens/AppIconScreen';
import { RootStackParamList } from '../types';
import { Typography } from '../theme';
import { useTheme } from '../contexts/ThemeContext';

const Stack = createStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { colors, isDark } = useTheme();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      primary: colors.text,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.expiring,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontSize: Typography.fontSizeXl, fontWeight: '700', color: colors.text },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Viri' }} />
        <Stack.Screen
          name="AddAccount"
          component={AddAccountScreen}
          options={({ navigation }) => ({
            title: 'Add Account',
            headerLeft: () => (
              <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
                <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
            ),
          })}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
        <Stack.Screen
          name="SetupPIN"
          component={SetupPINScreen}
          options={({ route }) => ({
            title: route.params.mode === 'create' ? 'Create PIN' : route.params.mode === 'change' ? 'Change PIN' : 'Disable PIN',
          })}
        />
        <Stack.Screen name="EditAccount" component={EditAccountScreen} options={{ title: 'Edit Account' }} />
        <Stack.Screen name="Backup" component={BackupScreen} options={{ title: 'Backup & Restore' }} />
        <Stack.Screen name="ExportToGA" component={ExportToGAScreen} options={{ title: 'Export to Google Authenticator' }} />
        <Stack.Screen name="Premium" component={PremiumScreen} options={{ title: 'Premium', headerShown: false }} />
        <Stack.Screen name="AppIcon" component={AppIconScreen} options={{ title: 'App Icon' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  cancelBtnText: { fontSize: Typography.fontSizeMd },
});

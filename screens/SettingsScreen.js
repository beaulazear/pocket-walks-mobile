import React, { useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { LogOut, Bell, Info, ChevronRight, Users } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { APP_NAME, IS_PRODUCTION } from '../config';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

export const SettingsScreen = ({ navigation }) => {
  const { user, logout } = useContext(UserContext);
  const insets = useSafeAreaInsets();

  const handleNavigate = (screenName) => {
    if (screenName === 'Settings') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const SettingsItem = ({ icon: Icon, title, subtitle, onPress, danger }) => (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
    >
      <View style={styles.settingsItemLeft}>
        <View style={[styles.iconContainer, danger && styles.iconContainerDanger]}>
          <Icon
            size={20}
            color={danger ? colors.error : colors.primary}
            strokeWidth={2}
          />
        </View>
        <View style={styles.settingsItemText}>
          <Text style={[styles.settingsItemTitle, danger && styles.textDanger]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={styles.settingsItemSubtitle}>{subtitle}</Text>
          )}
        </View>
      </View>
      <ChevronRight size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Management</Text>
          <SettingsItem
            icon={Users}
            title="Clients"
            subtitle="Manage client accounts and associations"
            onPress={() => navigation.navigate('Clients')}
          />
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <SettingsItem
            icon={Bell}
            title="Notifications"
            subtitle="Manage notification preferences"
            onPress={() => Alert.alert('Coming Soon', 'Notification settings will be available soon')}
          />
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>About</Text>
          <SettingsItem
            icon={Info}
            title="App Version"
            subtitle={IS_PRODUCTION ? 'Production' : 'Development'}
            onPress={() => Alert.alert(APP_NAME, `Version 1.0.0\n${IS_PRODUCTION ? 'Production' : 'Development'} Build`)}
          />
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Account</Text>
          <SettingsItem
            icon={LogOut}
            title="Sign Out"
            subtitle="Sign out of your account"
            onPress={handleLogout}
            danger
          />
        </View>

        <Text style={styles.footer}>
          Logged in as {user?.email}
        </Text>
      </ScrollView>

      <TabBar currentRoute="Settings" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.text,
  },
  content: {
    padding: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingsItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  iconContainerDanger: {
    backgroundColor: `${colors.error}15`,
  },
  settingsItemText: {
    flex: 1,
  },
  settingsItemTitle: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.text,
  },
  textDanger: {
    color: colors.error,
  },
  settingsItemSubtitle: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  footer: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});

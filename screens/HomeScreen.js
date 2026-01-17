import React, { useContext, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Home as HomeIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

export const HomeScreen = ({ navigation }) => {
  const { user, refreshUser } = useContext(UserContext);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  const handleNavigate = (screenName) => {
    navigation.navigate(screenName);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Home</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.welcomeCard}>
          <HomeIcon size={48} color={colors.primary} strokeWidth={2} />
          <Text style={styles.welcomeTitle}>
            Welcome, {user?.name || 'User'}!
          </Text>
          <Text style={styles.welcomeText}>
            This is your home screen. Start building your app by customizing this template.
          </Text>
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.cardTitle}>Quick Actions</Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate('Profile');
            }}
          >
            <Text style={styles.actionButtonText}>View Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate('Settings');
            }}
          >
            <Text style={styles.actionButtonText}>Open Settings</Text>
          </TouchableOpacity>
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.cardTitle}>App Information</Text>
          <Text style={commonStyles.body}>
            This is a React Native starter template with authentication, navigation, and essential utilities built in.
          </Text>
          <Text style={[commonStyles.caption, { marginTop: spacing.sm }]}>
            Customize this template to build your iOS app.
          </Text>
        </View>
      </ScrollView>

      <TabBar currentRoute="Home" onNavigate={handleNavigate} />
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
    paddingVertical: spacing.md,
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
  welcomeCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  welcomeTitle: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  welcomeText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardTitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  actionButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    alignItems: 'center',
  },
  actionButtonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
  },
});

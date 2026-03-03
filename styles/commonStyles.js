import { StyleSheet, Platform } from 'react-native';
import { colors, spacing, borderRadius, typography, shadows } from './theme';

export const commonStyles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  contentContainer: {
    padding: spacing.md,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },

  // Card styles
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },

  // Button styles
  button: {
    backgroundColor: colors.green,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  buttonSecondaryText: {
    color: colors.primary,
  },
  buttonDisabled: {
    backgroundColor: colors.border,
  },

  // Input styles
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    fontFamily: 'DMSans_400Regular',
    color: colors.dark,
  },
  inputFocused: {
    borderColor: colors.green,
    borderWidth: 2,
  },
  inputError: {
    borderColor: colors.error,
  },
  label: {
    fontSize: 14,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.dark,
    marginBottom: spacing.xs,
  },
  errorText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.error,
    marginTop: spacing.xs,
  },

  // Text styles
  title: {
    fontSize: typography.sizes.xxl,
    fontFamily: typography.families.bold,
    color: colors.text,
  },
  subtitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
  },
  body: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.text,
  },
  caption: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  // Row layouts
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

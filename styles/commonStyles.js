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
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  buttonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.text,
  },
  inputFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  inputError: {
    borderColor: colors.error,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.medium,
    color: colors.text,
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

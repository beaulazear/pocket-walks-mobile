import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DollarSign,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Calendar,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { EmptyState } from '../components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

export const EarningsScreen = ({ navigation }) => {
  const { user, refreshUser, markInvoicesPaid } = useContext(UserContext);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [expandedPets, setExpandedPets] = useState({}); // Track which pets are expanded
  const [expandedPaidSections, setExpandedPaidSections] = useState({}); // Track which paid sections are expanded
  const [processingIds, setProcessingIds] = useState([]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  // Navigate to previous month
  const handlePreviousMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setSelectedDate(newDate);
  };

  // Navigate to next month
  const handleNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setSelectedDate(newDate);
  };

  // Format month and year
  const formatMonthYear = (date) => {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  // Format currency amount for display
  const formatCurrency = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Filter invoices by selected month and group by pet
  const getInvoicesByPet = () => {
    if (!user?.invoices || !user?.pets) return [];

    const selectedMonth = selectedDate.getMonth();
    const selectedYear = selectedDate.getFullYear();

    // Filter invoices for selected month
    const monthInvoices = user.invoices.filter(invoice => {
      if (!invoice.date_completed || invoice.cancelled) return false;
      const invoiceDate = new Date(invoice.date_completed);
      return invoiceDate.getMonth() === selectedMonth &&
             invoiceDate.getFullYear() === selectedYear;
    });

    // Group invoices by pet
    const invoicesByPet = {};

    monthInvoices.forEach(invoice => {
      const petId = invoice.pet_id;
      if (!invoicesByPet[petId]) {
        invoicesByPet[petId] = {
          unpaid: [],
          paid: [],
        };
      }

      if (invoice.paid) {
        invoicesByPet[petId].paid.push(invoice);
      } else {
        invoicesByPet[petId].unpaid.push(invoice);
      }
    });

    // Sort invoices within each pet by date descending
    Object.keys(invoicesByPet).forEach(petId => {
      const sortByDate = (a, b) => new Date(b.date_completed) - new Date(a.date_completed);
      invoicesByPet[petId].unpaid.sort(sortByDate);
      invoicesByPet[petId].paid.sort(sortByDate);
    });

    // Convert to array with pet info, only include pets that have invoices
    return Object.entries(invoicesByPet)
      .map(([petId, invoices]) => {
        const pet = user.pets.find(p => p.id === parseInt(petId));
        return {
          petId: parseInt(petId),
          petName: pet?.name || 'Unknown Pet',
          unpaid: invoices.unpaid,
          paid: invoices.paid,
        };
      })
      .filter(petData => petData.unpaid.length > 0 || petData.paid.length > 0)
      .sort((a, b) => a.petName.localeCompare(b.petName)); // Sort pets alphabetically
  };

  // Calculate overall summary across all pets
  const calculateSummary = () => {
    const petGroups = getInvoicesByPet();

    let totalUnpaid = 0;
    let totalPaid = 0;

    petGroups.forEach(petGroup => {
      totalUnpaid += petGroup.unpaid.reduce((sum, inv) => sum + (inv.compensation || 0), 0);
      totalPaid += petGroup.paid.reduce((sum, inv) => sum + (inv.compensation || 0), 0);
    });

    return {
      total: totalUnpaid + totalPaid,
      paid: totalPaid,
      unpaid: totalUnpaid,
    };
  };

  // Toggle pet section expanded/collapsed
  const togglePetSection = (petId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedPets(prev => ({
      ...prev,
      [petId]: !prev[petId],
    }));
  };

  // Toggle paid section for a specific pet
  const togglePaidSection = (petId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedPaidSections(prev => ({
      ...prev,
      [petId]: !prev[petId],
    }));
  };

  // Handle marking invoice as paid
  const handleMarkPaid = async (invoice, petName) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Mark as Paid',
      `Mark invoice for ${petName} (${formatCurrency(invoice.compensation)}) as paid?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Mark Paid',
          onPress: async () => {
            setProcessingIds(prev => [...prev, invoice.id]);

            console.log('=== Marking invoice as paid:', invoice.id);
            const result = await markInvoicesPaid(invoice.id);
            console.log('=== Mark paid result:', result);

            setProcessingIds(prev => prev.filter(id => id !== invoice.id));

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              // Refresh user data to ensure we have the latest state
              await refreshUser();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              console.error('=== Error marking invoice as paid:', result.error);
              Alert.alert('Error', result.error || 'Failed to mark invoice as paid');
            }
          },
        },
      ]
    );
  };

  const petGroups = getInvoicesByPet();
  const summary = calculateSummary();

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Month Selector */}
        <View style={styles.monthSelector}>
          <TouchableOpacity
            onPress={handlePreviousMonth}
            style={styles.monthButton}
          >
            <ChevronLeft size={24} color={colors.primary} />
          </TouchableOpacity>

          <View style={styles.monthDisplay}>
            <Calendar size={20} color={colors.primary} style={{ marginRight: spacing.xs }} />
            <Text style={styles.monthText}>{formatMonthYear(selectedDate)}</Text>
          </View>

          <TouchableOpacity
            onPress={handleNextMonth}
            style={styles.monthButton}
          >
            <ChevronRight size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Summary Card */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Total Earnings</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <DollarSign size={24} color={colors.primary} />
              </View>
              <Text style={styles.statValue}>{formatCurrency(summary.total)}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.success}15` }]}>
                <CheckCircle size={24} color={colors.success} />
              </View>
              <Text style={styles.statValue}>{formatCurrency(summary.paid)}</Text>
              <Text style={styles.statLabel}>Paid</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.warning}15` }]}>
                <DollarSign size={24} color={colors.warning} />
              </View>
              <Text style={styles.statValue}>{formatCurrency(summary.unpaid)}</Text>
              <Text style={styles.statLabel}>Unpaid</Text>
            </View>
          </View>
        </View>

        {/* Empty State */}
        {petGroups.length === 0 && (
          <View style={commonStyles.card}>
            <EmptyState
              icon={DollarSign}
              title="No Invoices"
              message="No invoices for this month"
            />
          </View>
        )}

        {/* Invoices Grouped by Pet */}
        {petGroups.map((petGroup) => {
          const isPetExpanded = expandedPets[petGroup.petId] !== false; // Default to expanded
          const isPaidExpanded = expandedPaidSections[petGroup.petId] || false;
          const petTotalUnpaid = petGroup.unpaid.reduce((sum, inv) => sum + (inv.compensation || 0), 0);

          return (
            <View key={petGroup.petId} style={commonStyles.card}>
              {/* Pet Header */}
              <TouchableOpacity
                style={styles.petHeader}
                onPress={() => togglePetSection(petGroup.petId)}
              >
                <View style={styles.petHeaderLeft}>
                  <Text style={styles.petName}>{petGroup.petName}</Text>
                  <Text style={styles.petSubtitle}>
                    {petGroup.unpaid.length} unpaid • {petGroup.paid.length} paid
                  </Text>
                </View>
                <View style={styles.petHeaderRight}>
                  {petTotalUnpaid > 0 && (
                    <Text style={styles.petUnpaidAmount}>{formatCurrency(petTotalUnpaid)}</Text>
                  )}
                  {isPetExpanded ? (
                    <ChevronUp size={24} color={colors.textSecondary} />
                  ) : (
                    <ChevronDown size={24} color={colors.textSecondary} />
                  )}
                </View>
              </TouchableOpacity>

              {/* Pet's Invoices (when expanded) */}
              {isPetExpanded && (
                <>
                  {/* Unpaid Invoices */}
                  {petGroup.unpaid.length > 0 && (
                    <View style={styles.invoiceSection}>
                      <Text style={styles.subsectionTitle}>Unpaid</Text>
                      {petGroup.unpaid.map((invoice) => (
                        <View key={invoice.id} style={styles.invoiceCard}>
                          <View style={styles.invoiceHeader}>
                            <View style={styles.invoiceInfo}>
                              <Text style={styles.invoiceTitle}>{invoice.title || 'Walk'}</Text>
                              <Text style={styles.invoiceDate}>{formatDate(invoice.date_completed)}</Text>
                            </View>
                            <Text style={styles.invoiceAmount}>{formatCurrency(invoice.compensation)}</Text>
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.markPaidButton,
                              processingIds.includes(invoice.id) && styles.markPaidButtonDisabled
                            ]}
                            onPress={() => handleMarkPaid(invoice, petGroup.petName)}
                            disabled={processingIds.includes(invoice.id)}
                          >
                            <CheckCircle size={18} color={colors.surface} />
                            <Text style={styles.markPaidButtonText}>
                              {processingIds.includes(invoice.id) ? 'Processing...' : 'Mark as Paid'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Paid Invoices (Collapsible) */}
                  {petGroup.paid.length > 0 && (
                    <View style={styles.invoiceSection}>
                      <TouchableOpacity
                        style={styles.subsectionHeader}
                        onPress={() => togglePaidSection(petGroup.petId)}
                      >
                        <Text style={styles.subsectionTitle}>Paid ({petGroup.paid.length})</Text>
                        {isPaidExpanded ? (
                          <ChevronUp size={20} color={colors.textSecondary} />
                        ) : (
                          <ChevronDown size={20} color={colors.textSecondary} />
                        )}
                      </TouchableOpacity>

                      {isPaidExpanded && (
                        <>
                          {petGroup.paid.map((invoice) => (
                            <View key={invoice.id} style={styles.paidInvoiceCard}>
                              <View style={styles.paidIconContainer}>
                                <CheckCircle size={20} color={colors.success} />
                              </View>
                              <View style={styles.paidInvoiceInfo}>
                                <Text style={styles.paidInvoiceTitle}>{invoice.title || 'Walk'}</Text>
                                <Text style={styles.paidInvoiceDate}>{formatDate(invoice.date_completed)}</Text>
                              </View>
                              <Text style={styles.paidInvoiceAmount}>{formatCurrency(invoice.compensation)}</Text>
                            </View>
                          ))}
                        </>
                      )}
                    </View>
                  )}

                  {/* Empty state for pet with no invoices */}
                  {petGroup.unpaid.length === 0 && petGroup.paid.length === 0 && (
                    <View style={styles.emptyPetState}>
                      <Text style={styles.emptyPetText}>No invoices for this pet this month</Text>
                    </View>
                  )}
                </>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  monthButton: {
    padding: spacing.sm,
  },
  monthDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthText: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  petHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  petHeaderLeft: {
    flex: 1,
  },
  petName: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  petSubtitle: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  petHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  petUnpaidAmount: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: colors.warning,
  },
  invoiceSection: {
    marginTop: spacing.md,
  },
  subsectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  subsectionTitle: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  invoiceCard: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceTitle: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  invoiceDate: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  invoiceAmount: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: colors.primary,
  },
  markPaidButton: {
    backgroundColor: colors.success,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  markPaidButtonDisabled: {
    backgroundColor: colors.textSecondary,
  },
  markPaidButtonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
  },
  paidInvoiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: `${colors.success}08`,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.xs,
  },
  paidIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.success}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  paidInvoiceInfo: {
    flex: 1,
  },
  paidInvoiceTitle: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.text,
    marginBottom: 2,
  },
  paidInvoiceDate: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  paidInvoiceAmount: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.success,
  },
  emptyPetState: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyPetText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

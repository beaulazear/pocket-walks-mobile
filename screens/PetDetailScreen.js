import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import {
  Dog,
  Calendar,
  MapPin,
  AlertCircle,
  Heart,
  Cake,
  Info,
  DollarSign,
  CheckCircle,
  FileText,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { EmptyState } from '../components/EmptyState';
import { theme } from '../styles/theme';

export const PetDetailScreen = ({ route, navigation }) => {
  const { pet } = route.params;
  const { user, refreshUser, fetchAppointments, markInvoicesPaid } = useContext(UserContext);
  const [activeTab, setActiveTab] = useState('info');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paidSectionExpanded, setPaidSectionExpanded] = useState(false);
  const [processingIds, setProcessingIds] = useState([]);

  useEffect(() => {
    navigation.setOptions({
      title: pet.name,
      headerBackTitle: 'Pets',
    });
    loadPetAppointments();
  }, [pet]);

  const loadPetAppointments = async () => {
    setLoading(true);
    const result = await fetchAppointments({ pet_id: pet.id });
    if (result.success) {
      // Filter for upcoming appointments only
      const upcoming = result.data.filter(apt => {
        const aptDate = new Date(apt.date || apt.start_date);
        return aptDate >= new Date();
      });
      setAppointments(upcoming);
    }
    setLoading(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    await loadPetAppointments();
    setRefreshing(false);
  };

  const handleTabChange = (tab) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatCurrency = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  const calculateAge = (birthdate) => {
    if (!birthdate) return 'Unknown';
    const birth = new Date(birthdate);
    const today = new Date();
    const years = today.getFullYear() - birth.getFullYear();
    const months = today.getMonth() - birth.getMonth();

    if (years === 0) {
      return months === 1 ? '1 month old' : `${months} months old`;
    } else if (years === 1) {
      return '1 year old';
    } else {
      return `${years} years old`;
    }
  };

  // Get invoices for this pet
  const getPetInvoices = () => {
    if (!user?.invoices) return { unpaid: [], paid: [] };

    const petInvoices = user.invoices.filter(invoice =>
      invoice.pet_id === pet.id && !invoice.cancelled
    );

    // Sort by date descending
    const sorted = petInvoices.sort((a, b) =>
      new Date(b.date_completed) - new Date(a.date_completed)
    );

    return {
      unpaid: sorted.filter(inv => !inv.paid),
      paid: sorted.filter(inv => inv.paid),
    };
  };

  // Calculate totals for this pet
  const calculateTotals = () => {
    const { unpaid, paid } = getPetInvoices();
    const totalUnpaid = unpaid.reduce((sum, inv) => sum + (inv.compensation || 0), 0);
    const totalPaid = paid.reduce((sum, inv) => sum + (inv.compensation || 0), 0);

    return {
      total: totalUnpaid + totalPaid,
      paid: totalPaid,
      unpaid: totalUnpaid,
    };
  };

  // Handle marking invoice as paid
  const handleMarkPaid = async (invoice) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Mark as Paid',
      `Mark invoice for ${pet.name} (${formatCurrency(invoice.compensation)}) as paid?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Mark Paid',
          onPress: async () => {
            setProcessingIds(prev => [...prev, invoice.id]);

            const result = await markInvoicesPaid(invoice.id);

            setProcessingIds(prev => prev.filter(id => id !== invoice.id));

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await refreshUser(); // Refresh to update invoices
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to mark invoice as paid');
            }
          },
        },
      ]
    );
  };

  const InfoRow = ({ icon: Icon, label, value, valueColor }) => (
    <View style={styles.infoRow}>
      <View style={styles.infoLabel}>
        <Icon size={20} color={theme.colors.textSecondary} />
        <Text style={styles.infoLabelText}>{label}</Text>
      </View>
      <Text style={[styles.infoValue, valueColor && { color: valueColor }]}>
        {value || 'Not specified'}
      </Text>
    </View>
  );

  const Section = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );

  const { unpaid, paid } = getPetInvoices();
  const totals = calculateTotals();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.iconContainer}>
          <Dog size={48} color={theme.colors.primary} />
        </View>
        <Text style={styles.petName}>{pet.name}</Text>
        <Text style={styles.petAge}>{calculateAge(pet.birthdate)}</Text>
        {pet.active === false && (
          <View style={styles.inactiveBadge}>
            <Text style={styles.inactiveBadgeText}>Inactive</Text>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'info' && styles.activeTab]}
          onPress={() => handleTabChange('info')}
        >
          <Info size={18} color={activeTab === 'info' ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>Info</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'appointments' && styles.activeTab]}
          onPress={() => handleTabChange('appointments')}
        >
          <Calendar size={18} color={activeTab === 'appointments' ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, activeTab === 'appointments' && styles.activeTabText]}>Appointments</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'invoices' && styles.activeTab]}
          onPress={() => handleTabChange('invoices')}
        >
          <FileText size={18} color={activeTab === 'invoices' ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, activeTab === 'invoices' && styles.activeTabText]}>
            Invoices
            {unpaid.length > 0 && (
              <Text style={styles.badgeText}> ({unpaid.length})</Text>
            )}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Info Tab */}
        {activeTab === 'info' && (
          <>
            {/* Basic Info */}
            <Section title="Basic Information">
              <InfoRow
                icon={Cake}
                label="Birthday"
                value={formatDate(pet.birthdate)}
              />
              <InfoRow
                icon={Heart}
                label="Sex"
                value={pet.sex === 'male' ? 'Male' : pet.sex === 'female' ? 'Female' : 'Not specified'}
              />
              <InfoRow
                icon={Info}
                label="Spayed/Neutered"
                value={pet.spayed_neutered ? 'Yes' : 'No'}
              />
            </Section>

            {/* Address */}
            {pet.address && (
              <Section title="Primary Address">
                <View style={styles.addressCard}>
                  <MapPin size={20} color={theme.colors.primary} />
                  <Text style={styles.addressText}>{pet.address}</Text>
                </View>
              </Section>
            )}

            {/* Behavioral Notes */}
            {pet.behavioral_notes && (
              <Section title="Behavioral Notes">
                <View style={styles.noteCard}>
                  <Text style={styles.noteText}>{pet.behavioral_notes}</Text>
                </View>
              </Section>
            )}

            {/* Supplies Location */}
            {pet.supplies_location_note && (
              <Section title="Supplies Location">
                <View style={styles.noteCard}>
                  <Text style={styles.noteText}>{pet.supplies_location_note}</Text>
                </View>
              </Section>
            )}

            {/* Allergies */}
            {pet.allergies && (
              <Section title="Allergies">
                <View style={[styles.noteCard, styles.allergyCard]}>
                  <AlertCircle size={20} color={theme.colors.error} />
                  <Text style={[styles.noteText, styles.allergyText]}>
                    {pet.allergies}
                  </Text>
                </View>
              </Section>
            )}
          </>
        )}

        {/* Appointments Tab */}
        {activeTab === 'appointments' && (
          <Section title="Upcoming Appointments">
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
              </View>
            ) : appointments.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No Appointments"
                message="No upcoming appointments for this pet"
              />
            ) : (
              appointments.slice(0, 10).map((apt, index) => (
                <View key={index} style={styles.appointmentRow}>
                  <Calendar size={16} color={theme.colors.textSecondary} />
                  <Text style={styles.appointmentText}>
                    {formatDate(apt.date || apt.start_date)} • {apt.duration || 30} min
                  </Text>
                </View>
              ))
            )}
          </Section>
        )}

        {/* Invoices Tab */}
        {activeTab === 'invoices' && (
          <>
            {/* Summary Stats */}
            <View style={styles.summaryCard}>
              <Text style={styles.sectionTitle}>Total Earnings</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{formatCurrency(totals.total)}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.success }]}>
                    {formatCurrency(totals.paid)}
                  </Text>
                  <Text style={styles.statLabel}>Paid</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.warning }]}>
                    {formatCurrency(totals.unpaid)}
                  </Text>
                  <Text style={styles.statLabel}>Unpaid</Text>
                </View>
              </View>
            </View>

            {/* Unpaid Invoices */}
            <Section title="Unpaid Invoices">
              {unpaid.length === 0 ? (
                <EmptyState
                  icon={CheckCircle}
                  title="All Caught Up!"
                  message="No unpaid invoices for this pet"
                />
              ) : (
                unpaid.map((invoice) => (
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
                      onPress={() => handleMarkPaid(invoice)}
                      disabled={processingIds.includes(invoice.id)}
                    >
                      <CheckCircle size={18} color={theme.colors.surface} />
                      <Text style={styles.markPaidButtonText}>
                        {processingIds.includes(invoice.id) ? 'Processing...' : 'Mark as Paid'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </Section>

            {/* Paid Invoices (Collapsible) */}
            {paid.length > 0 && (
              <Section title="">
                <TouchableOpacity
                  style={styles.collapsibleHeader}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setPaidSectionExpanded(!paidSectionExpanded);
                  }}
                >
                  <Text style={styles.sectionTitle}>Paid Invoices ({paid.length})</Text>
                  <Text style={styles.chevron}>{paidSectionExpanded ? '▼' : '▶'}</Text>
                </TouchableOpacity>

                {paidSectionExpanded && (
                  <>
                    {paid.map((invoice) => (
                      <View key={invoice.id} style={styles.paidInvoiceCard}>
                        <View style={styles.paidIconContainer}>
                          <CheckCircle size={20} color={theme.colors.success} />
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
              </Section>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${theme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  petName: {
    fontSize: 22,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  petAge: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  inactiveBadge: {
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.textSecondary,
    borderRadius: theme.borderRadius.full,
  },
  inactiveBadgeText: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.surface,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.textSecondary,
  },
  activeTabText: {
    color: theme.colors.primary,
    fontFamily: 'Montserrat-SemiBold',
  },
  badgeText: {
    fontSize: 12,
    color: theme.colors.warning,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  summaryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  infoLabelText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  addressText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
    lineHeight: 20,
  },
  noteCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  noteText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
    lineHeight: 20,
  },
  allergyCard: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    backgroundColor: '#FEE',
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  allergyText: {
    flex: 1,
    color: theme.colors.error,
  },
  loadingContainer: {
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  appointmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  appointmentText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
  },
  invoiceCard: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceTitle: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  invoiceDate: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  invoiceAmount: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.primary,
  },
  markPaidButton: {
    backgroundColor: theme.colors.success,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  markPaidButtonDisabled: {
    backgroundColor: theme.colors.textSecondary,
  },
  markPaidButtonText: {
    color: theme.colors.surface,
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  chevron: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  paidInvoiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: `${theme.colors.success}08`,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.xs,
  },
  paidIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${theme.colors.success}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  paidInvoiceInfo: {
    flex: 1,
  },
  paidInvoiceTitle: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.text,
    marginBottom: 2,
  },
  paidInvoiceDate: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  paidInvoiceAmount: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.success,
  },
});

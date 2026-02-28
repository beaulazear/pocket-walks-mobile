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
  Clock,
  Edit2,
  Trash2,
  Repeat,
  User,
  Mail,
  Phone,
  Plus,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { EmptyState } from '../components/EmptyState';
import { theme } from '../styles/theme';

export const PetDetailScreen = ({ route, navigation }) => {
  const { pet } = route.params;
  const { user, refreshUser, fetchAppointments, markInvoicesPaid, deleteAppointment, deletePetSit } = useContext(UserContext);
  const [activeTab, setActiveTab] = useState('info');
  const [appointments, setAppointments] = useState([]);
  const [petSits, setPetSits] = useState([]);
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
    loadPetSits();
  }, [pet, user?.appointments, user?.pet_sits]);

  const loadPetAppointments = async () => {
    setLoading(true);

    console.log('=== Loading appointments for pet:', pet.name, '(ID:', pet.id, ')');
    console.log('Total user appointments:', user?.appointments?.length || 0);

    // Use appointments from user context instead of fetching separately
    if (user?.appointments) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Filter appointments for this pet
      const petAppointments = user.appointments.filter(apt => {
        // Filter by pet ID
        if (apt.pet_id !== pet.id) return false;

        // Skip cancelled appointments
        if (apt.canceled) return false;

        // Include all recurring appointments (they don't have an end date)
        if (apt.recurring) return true;

        // For one-time appointments, check if they're in the future
        if (apt.appointment_date) {
          const [year, month, day] = apt.appointment_date.split('T')[0].split('-');
          const aptDate = new Date(year, month - 1, day);
          return aptDate >= today;
        }

        return false;
      });

      console.log('Found appointments for this pet:', petAppointments.length);
      if (petAppointments.length > 0) {
        console.log('Appointments:', petAppointments.map(apt => ({
          id: apt.id,
          recurring: apt.recurring,
          date: apt.appointment_date,
          duration: apt.duration
        })));
      }

      // Sort by start_time
      petAppointments.sort((a, b) => {
        const timeA = a.start_time || '';
        const timeB = b.start_time || '';
        return timeA.localeCompare(timeB);
      });

      setAppointments(petAppointments);
    } else {
      console.log('No user appointments available');
      setAppointments([]);
    }

    setLoading(false);
  };

  const loadPetSits = () => {
    if (user?.pet_sits) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Filter pet sits for this pet
      const petPetSits = user.pet_sits.filter(sit => {
        // Filter by pet ID
        if (sit.pet_id !== pet.id) return false;

        // Skip cancelled pet sits
        if (sit.canceled) return false;

        // Only show current and future pet sits
        const endDate = new Date(sit.end_date);
        endDate.setHours(23, 59, 59, 999); // End of end date
        return endDate >= today;
      });

      // Sort by start_date (soonest first)
      petPetSits.sort((a, b) => {
        return a.start_date.localeCompare(b.start_date);
      });

      setPetSits(petPetSits);
    } else {
      setPetSits([]);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    await loadPetAppointments();
    loadPetSits();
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

  // Handle editing appointment
  const handleEditAppointment = (appointment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('AppointmentForm', {
      appointment,
      petId: pet.id,
      mode: 'edit'
    });
  };

  // Handle deleting appointment
  const handleDeleteAppointment = async (appointment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Delete Appointment',
      `Are you sure you want to delete this appointment? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteAppointment(appointment.id);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Deleted', 'Appointment has been deleted');
              await refreshUser();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to delete appointment');
            }
          },
        },
      ]
    );
  };

  // Handle editing pet sit
  const handleEditPetSit = (petSit) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('PetSitForm', {
      petSit,
      petId: pet.id,
      mode: 'edit',
    });
  };

  // Handle deleting pet sit
  const handleDeletePetSit = async (petSit) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Delete Pet Sit',
      `Are you sure you want to delete this pet sit? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deletePetSit(petSit.id);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Deleted', 'Pet sit has been deleted');
              await refreshUser();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to delete pet sit');
            }
          },
        },
      ]
    );
  };

  // Format time from API format
  const formatTime = (timeString) => {
    if (!timeString) return '';
    try {
      // Handle both ISO datetime and time-only formats
      if (timeString.includes('T')) {
        const date = new Date(timeString);
        return date.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
      }
      // If it's just HH:MM:SS or HH:MM
      const [hours, minutes] = timeString.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return timeString;
    }
  };

  // Get walk type display
  const getWalkTypeDisplay = (walkType) => {
    const types = {
      group: 'Group Walk',
      solo: 'Solo Walk',
      training: 'Training',
      sibling: 'Sibling Walk',
    };
    return types[walkType] || 'Walk';
  };

  // Get walk type color
  const getWalkTypeColor = (walkType) => {
    const colors = {
      group: theme.colors.primary,
      solo: theme.colors.info,
      training: theme.colors.warning,
      sibling: theme.colors.success,
    };
    return colors[walkType] || theme.colors.primary;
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
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            navigation.navigate('PetForm', { pet, mode: 'edit' });
          }}
        >
          <Edit2 size={20} color={theme.colors.primary} />
        </TouchableOpacity>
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

            {/* Client (Owner) Information */}
            {pet.client ? (
              <Section title="Owner">
                <View style={styles.clientCard}>
                  <View style={styles.clientHeader}>
                    <View style={styles.clientAvatar}>
                      <User size={24} color={theme.colors.primary} />
                    </View>
                    <View style={styles.clientInfo}>
                      <Text style={styles.clientName}>{pet.client.full_name}</Text>
                      {pet.client.email && (
                        <View style={styles.clientContactRow}>
                          <Mail size={12} color={theme.colors.textSecondary} />
                          <Text style={styles.clientContactText}>{pet.client.email}</Text>
                        </View>
                      )}
                      {pet.client.phone_number && (
                        <View style={styles.clientContactRow}>
                          <Phone size={12} color={theme.colors.textSecondary} />
                          <Text style={styles.clientContactText}>{pet.client.phone_number}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </Section>
            ) : (
              <Section title="Owner">
                <View style={styles.noClientCard}>
                  <User size={32} color={theme.colors.textSecondary} />
                  <Text style={styles.noClientText}>No owner assigned</Text>
                  <TouchableOpacity
                    style={styles.assignClientButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      navigation.navigate('Clients');
                    }}
                  >
                    <Text style={styles.assignClientButtonText}>Assign Owner</Text>
                  </TouchableOpacity>
                </View>
              </Section>
            )}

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
          <>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[styles.newAppointmentButton, { flex: 1, marginRight: theme.spacing.sm }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  navigation.navigate('AppointmentForm', { petId: pet.id, mode: 'create' });
                }}
              >
                <Calendar size={20} color={theme.colors.surface} />
                <Text style={styles.newAppointmentButtonText}>New Walk</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.newAppointmentButton, styles.newPetSitButton, { flex: 1 }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  navigation.navigate('PetSitForm', { petId: pet.id, mode: 'create' });
                }}
              >
                <Dog size={20} color={theme.colors.surface} />
                <Text style={styles.newAppointmentButtonText}>New Pet Sit</Text>
              </TouchableOpacity>
            </View>

            {/* Pet Sits Section */}
            {petSits.length > 0 && (
              <Section title="Pet Sits">
                {petSits.map((petSit, index) => (
                  <View key={petSit.id || index} style={styles.petSitCard}>
                    <View style={[styles.appointmentTypeIndicator, { backgroundColor: theme.colors.warning }]} />

                    <View style={styles.appointmentContent}>
                      {/* Header */}
                      <View style={styles.appointmentHeader}>
                        <View style={styles.appointmentTypeContainer}>
                          <Dog size={16} color={theme.colors.warning} />
                          <Text style={[styles.appointmentTypeBadge, { color: theme.colors.warning }]}>
                            Pet Sit
                          </Text>
                        </View>
                      </View>

                      {/* Date Range */}
                      <View style={styles.appointmentDetails}>
                        <View style={styles.appointmentDetailRow}>
                          <Calendar size={16} color={theme.colors.textSecondary} />
                          <Text style={styles.appointmentDetailText}>
                            {formatDate(petSit.start_date)} - {formatDate(petSit.end_date)}
                          </Text>
                        </View>

                        <View style={styles.appointmentDetailRow}>
                          <DollarSign size={16} color={theme.colors.textSecondary} />
                          <Text style={styles.appointmentDetailText}>
                            ${petSit.daily_rate}/day
                          </Text>
                        </View>

                        {petSit.description && (
                          <View style={styles.appointmentDetailRow}>
                            <FileText size={16} color={theme.colors.textSecondary} />
                            <Text style={styles.appointmentDetailText} numberOfLines={2}>
                              {petSit.description}
                            </Text>
                          </View>
                        )}
                      </View>

                      {/* Actions */}
                      <View style={styles.appointmentActions}>
                        <TouchableOpacity
                          style={styles.appointmentActionButton}
                          onPress={() => handleEditPetSit(petSit)}
                        >
                          <Edit2 size={18} color={theme.colors.warning} />
                          <Text style={styles.appointmentActionText}>Edit</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.appointmentActionButton, styles.appointmentDeleteButton]}
                          onPress={() => handleDeletePetSit(petSit)}
                        >
                          <Trash2 size={18} color={theme.colors.error} />
                          <Text style={[styles.appointmentActionText, styles.appointmentDeleteText]}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </Section>
            )}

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
                appointments.map((apt, index) => {
                  const walkTypeColor = getWalkTypeColor(apt.walk_type);

                  return (
                    <View key={apt.id || index} style={styles.appointmentCard}>
                      {/* Type Indicator */}
                      <View style={[styles.appointmentTypeIndicator, { backgroundColor: walkTypeColor }]} />

                      <View style={styles.appointmentContent}>
                        {/* Header */}
                        <View style={styles.appointmentHeader}>
                          <View style={styles.appointmentTypeContainer}>
                            {apt.recurring ? (
                              <Repeat size={16} color={theme.colors.primary} />
                            ) : (
                              <Calendar size={16} color={theme.colors.primary} />
                            )}
                            <Text style={[styles.appointmentTypeBadge, { color: walkTypeColor }]}>
                              {getWalkTypeDisplay(apt.walk_type)}
                            </Text>
                          </View>
                        </View>

                        {/* Schedule Info */}
                        <View style={styles.appointmentDetails}>
                          {apt.recurring ? (
                            <View style={styles.appointmentDetailRow}>
                              <Repeat size={16} color={theme.colors.textSecondary} />
                              <Text style={styles.appointmentDetailText}>
                                {(() => {
                                  const days = [];
                                  if (apt.monday) days.push('Mon');
                                  if (apt.tuesday) days.push('Tue');
                                  if (apt.wednesday) days.push('Wed');
                                  if (apt.thursday) days.push('Thu');
                                  if (apt.friday) days.push('Fri');
                                  if (apt.saturday) days.push('Sat');
                                  if (apt.sunday) days.push('Sun');
                                  return `Recurring: ${days.join(', ')}`;
                                })()}
                              </Text>
                            </View>
                          ) : (
                            <View style={styles.appointmentDetailRow}>
                              <Calendar size={16} color={theme.colors.textSecondary} />
                              <Text style={styles.appointmentDetailText}>
                                {formatDate(apt.appointment_date)}
                              </Text>
                            </View>
                          )}

                          <View style={styles.appointmentDetailRow}>
                            <Clock size={16} color={theme.colors.textSecondary} />
                            <Text style={styles.appointmentDetailText}>
                              {formatTime(apt.start_time)} - {formatTime(apt.end_time)} ({apt.duration} min)
                            </Text>
                          </View>
                        </View>

                        {/* Actions */}
                        <View style={styles.appointmentActions}>
                          <TouchableOpacity
                            style={styles.appointmentActionButton}
                            onPress={() => handleEditAppointment(apt)}
                          >
                            <Edit2 size={18} color={theme.colors.primary} />
                            <Text style={styles.appointmentActionText}>Edit</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.appointmentActionButton, styles.appointmentDeleteButton]}
                            onPress={() => handleDeleteAppointment(apt)}
                          >
                            <Trash2 size={18} color={theme.colors.error} />
                            <Text style={[styles.appointmentActionText, styles.appointmentDeleteText]}>
                              Delete
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </Section>
          </>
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

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          navigation.navigate('AppointmentForm', { petId: pet.id });
        }}
      >
        <Plus size={28} color={theme.colors.surface} />
      </TouchableOpacity>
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
  editButton: {
    position: 'absolute',
    top: theme.spacing.md,
    right: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: `${theme.colors.primary}15`,
    borderRadius: theme.borderRadius.md,
    zIndex: 1,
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
  appointmentCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
    overflow: 'hidden',
  },
  appointmentTypeIndicator: {
    width: 4,
  },
  appointmentContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  appointmentTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  appointmentTypeBadge: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
  },
  appointmentDetails: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  appointmentDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  appointmentDetailText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    flex: 1,
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  appointmentActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
  },
  appointmentActionText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.primary,
  },
  appointmentDeleteButton: {
    marginLeft: 'auto',
  },
  appointmentDeleteText: {
    color: theme.colors.error,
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
  newAppointmentButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  newAppointmentButtonText: {
    color: theme.colors.surface,
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  newPetSitButton: {
    backgroundColor: theme.colors.warning,
  },
  petSitCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    flexDirection: 'row',
    overflow: 'hidden',
    ...theme.shadows.sm,
  },
  clientCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.shadows.sm,
  },
  clientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${theme.colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  clientContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  clientContactText: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  noClientCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xl,
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  noClientText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  assignClientButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
  },
  assignClientButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.surface,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 999,
  },
});

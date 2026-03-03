import React, { useContext, useEffect, useState, useMemo } from 'react';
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
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Clipboard,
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
  X,
  UserPlus,
  Copy,
  CheckCheck,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { EmptyState } from '../components/EmptyState';
import { InvoiceFormModal } from '../components/InvoiceFormModal';
import { CancellationModal } from '../components/CancellationModal';
import { theme } from '../styles/theme';

export const PetDetailScreen = ({ route, navigation }) => {
  const { pet: initialPet } = route.params;
  const { user, refreshUser, fetchAppointments, markInvoicesPaid, deleteAppointment, deletePetSit, updatePet, createClient, fetchClients, createInvoice, deleteInvoice, updateAppointmentInState } = useContext(UserContext);

  // Always use the latest pet data from user.pets to ensure UI updates after changes
  const pet = useMemo(() => {
    return user?.pets?.find(p => p.id === initialPet.id) || initialPet;
  }, [user?.pets, initialPet.id]);
  const [activeTab, setActiveTab] = useState('appointments');
  const [appointments, setAppointments] = useState([]);
  const [petSits, setPetSits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paidSectionExpanded, setPaidSectionExpanded] = useState(false);
  const [processingIds, setProcessingIds] = useState([]);

  // Client management state
  const [clientPickerVisible, setClientPickerVisible] = useState(false);
  const [createClientModalVisible, setCreateClientModalVisible] = useState(false);
  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [updatingClient, setUpdatingClient] = useState(false);

  // New client form state
  const [newClientFirstName, setNewClientFirstName] = useState('');
  const [newClientLastName, setNewClientLastName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [creatingClient, setCreatingClient] = useState(false);

  // Invoice management state
  const [createInvoiceModalVisible, setCreateInvoiceModalVisible] = useState(false);
  const [deletingInvoiceId, setDeletingInvoiceId] = useState(null);

  // Cancellation management state
  const [cancellationModalVisible, setCancellationModalVisible] = useState(false);
  const [selectedAppointmentForCancellation, setSelectedAppointmentForCancellation] = useState(null);

  useEffect(() => {
    navigation.setOptions({
      title: pet.name,
      headerBackTitle: 'Pets',
    });
    loadPetAppointments();
    loadPetSits();
    loadClients();
  }, [pet, user?.appointments, user?.pet_sits]);

  const loadClients = async () => {
    setLoadingClients(true);
    const result = await fetchClients();
    if (result.success) {
      setClients(result.data || []);
    }
    setLoadingClients(false);
  };

  const loadPetAppointments = async () => {
    setLoading(true);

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

      // Sort by start_time
      petAppointments.sort((a, b) => {
        const timeA = a.start_time || '';
        const timeB = b.start_time || '';
        return timeA.localeCompare(timeB);
      });

      setAppointments(petAppointments);
    } else {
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

  // Handle marking all unpaid invoices as paid
  const handleMarkAllPaid = async () => {
    if (unpaid.length === 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Mark All as Paid',
      `Mark ${unpaid.length} invoice${unpaid.length === 1 ? '' : 's'} (${formatCurrency(totals.unpaid)}) as paid?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Mark All Paid',
          onPress: async () => {
            // Mark all unpaid invoices as processing
            setProcessingIds(unpaid.map(inv => inv.id));

            // Call markInvoicesPaid with array of IDs
            const invoiceIds = unpaid.map(inv => inv.id);
            const result = await markInvoicesPaid(invoiceIds);

            setProcessingIds([]);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Success', `${unpaid.length} invoice${unpaid.length === 1 ? '' : 's'} marked as paid`);
              await refreshUser();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to mark invoices as paid');
            }
          },
        },
      ]
    );
  };

  // Handle copying invoices to clipboard
  const handleCopyInvoices = () => {
    if (unpaid.length === 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Format invoices as text
    const invoiceText = unpaid.map(invoice => {
      const title = invoice.title || 'Walk';
      const date = formatDate(invoice.date_completed);
      const amount = formatCurrency(invoice.compensation);
      return `${title} | ${date} | ${amount}`;
    }).join('\n');

    // Add header and total
    const fullText = `Unpaid Invoices for ${pet.name}\n${'='.repeat(40)}\n\n${invoiceText}\n\n${'='.repeat(40)}\nTotal: ${formatCurrency(totals.unpaid)}`;

    try {
      Clipboard.setString(fullText);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Copied!', 'Invoice details copied to clipboard');
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to copy to clipboard');
    }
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

  // Handle opening client picker
  const handleOpenClientPicker = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setClientPickerVisible(true);
  };

  // Handle selecting a client (immediate update)
  const handleSelectClient = async (clientId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setUpdatingClient(true);

    const result = await updatePet(pet.id, { client_id: clientId });

    setUpdatingClient(false);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setClientPickerVisible(false);
      await refreshUser();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to update client');
    }
  };

  // Handle creating new client
  const handleCreateClient = async () => {
    if (!newClientFirstName.trim() || !newClientLastName.trim() || !newClientEmail.trim()) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newClientEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setCreatingClient(true);

    const result = await createClient({
      first_name: newClientFirstName,
      last_name: newClientLastName,
      email: newClientEmail,
    });

    setCreatingClient(false);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Show temp password
      Alert.alert(
        'Client Created',
        `Temporary password: ${result.data.temp_password}\n\nPlease share this with the client.`,
        [{ text: 'OK' }]
      );

      // Refresh clients list
      await loadClients();

      // Clear form
      setNewClientFirstName('');
      setNewClientLastName('');
      setNewClientEmail('');

      // Close create modal and assign the new client to this pet
      setCreateClientModalVisible(false);

      // Automatically assign the newly created client to this pet
      await handleSelectClient(result.data.id);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to create client');
    }
  };

  // Handle deleting invoice
  const handleDeleteInvoice = async (invoice) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Delete Invoice',
      `Are you sure you want to delete this invoice for ${formatCurrency(invoice.compensation)}? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingInvoiceId(invoice.id);

            const result = await deleteInvoice(invoice.id);

            setDeletingInvoiceId(null);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Deleted', 'Invoice has been deleted');
              await refreshUser();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to delete invoice');
            }
          },
        },
      ]
    );
  };

  // Handle creating invoice
  const handleCreateInvoice = async (invoiceData) => {
    const result = await createInvoice(invoiceData);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Invoice created successfully');
      setCreateInvoiceModalVisible(false);
      await refreshUser();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to create invoice');
    }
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
    <>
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
          <Edit2 size={20} color={theme.colors.primary} pointerEvents="none" />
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
          style={[styles.tab, activeTab === 'appointments' && styles.activeTab]}
          onPress={() => handleTabChange('appointments')}
        >
          <Calendar size={18} color={activeTab === 'appointments' ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, activeTab === 'appointments' && styles.activeTabText]}>Apts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'invoices' && styles.activeTab]}
          onPress={() => handleTabChange('invoices')}
        >
          <DollarSign size={18} color={activeTab === 'invoices' ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, activeTab === 'invoices' && styles.activeTabText]}>
            Invoices
            {unpaid.length > 0 && (
              <Text style={styles.badgeText}> ({unpaid.length})</Text>
            )}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'info' && styles.activeTab]}
          onPress={() => handleTabChange('info')}
        >
          <Info size={18} color={activeTab === 'info' ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>Details</Text>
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
                  <TouchableOpacity
                    style={styles.changeClientButton}
                    onPress={handleOpenClientPicker}
                  >
                    <Text style={styles.changeClientButtonText}>Change Owner</Text>
                  </TouchableOpacity>
                </View>
              </Section>
            ) : (
              <Section title="Owner">
                <View style={styles.noClientCard}>
                  <User size={32} color={theme.colors.textSecondary} />
                  <Text style={styles.noClientText}>No owner assigned</Text>
                  <TouchableOpacity
                    style={styles.assignClientButton}
                    onPress={handleOpenClientPicker}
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
                          <Edit2 size={18} color={theme.colors.warning} pointerEvents="none" />
                          <Text style={styles.appointmentActionText} pointerEvents="none">Edit</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.appointmentActionButton, styles.appointmentDeleteButton]}
                          onPress={() => handleDeletePetSit(petSit)}
                        >
                          <Trash2 size={18} color={theme.colors.error} pointerEvents="none" />
                          <Text style={[styles.appointmentActionText, styles.appointmentDeleteText]} pointerEvents="none">Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </Section>
            )}

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
              </View>
            ) : appointments.length === 0 ? (
              <View style={styles.emptyStateContainer}>
                <EmptyState
                  icon={Calendar}
                  title="No Appointments"
                  message="No upcoming appointments for this pet"
                />
              </View>
            ) : (
              <View style={styles.appointmentsSection}>
                <Text style={styles.appointmentsSectionTitle}>Upcoming Appointments</Text>
                {appointments.map((apt, index) => {
                  const walkTypeColor = getWalkTypeColor(apt.walk_type);

                  return (
                    <TouchableOpacity
                      key={apt.id || index}
                      style={styles.appointmentCard}
                      activeOpacity={0.7}
                      onPress={() => {
                        if (apt.recurring) {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                          setSelectedAppointmentForCancellation(apt);
                          setCancellationModalVisible(true);
                        }
                      }}
                    >
                      {/* Main Info Row */}
                      <View style={styles.appointmentMainRow}>
                        <View style={styles.appointmentInfo}>
                          {/* Type Badge */}
                          <View style={styles.appointmentTypeBadgeContainer}>
                            {apt.recurring ? (
                              <Repeat size={14} color={walkTypeColor} />
                            ) : (
                              <Calendar size={14} color={walkTypeColor} />
                            )}
                            <Text style={[styles.appointmentType, { color: walkTypeColor }]}>
                              {getWalkTypeDisplay(apt.walk_type)}
                            </Text>
                          </View>

                          {/* Schedule Details */}
                          <View style={styles.appointmentSchedule}>
                            {apt.recurring ? (
                              <Text style={styles.appointmentScheduleText}>
                                {(() => {
                                  const days = [];
                                  if (apt.monday) days.push('Mon');
                                  if (apt.tuesday) days.push('Tue');
                                  if (apt.wednesday) days.push('Wed');
                                  if (apt.thursday) days.push('Thu');
                                  if (apt.friday) days.push('Fri');
                                  if (apt.saturday) days.push('Sat');
                                  if (apt.sunday) days.push('Sun');
                                  return days.join(', ');
                                })()}
                              </Text>
                            ) : (
                              <Text style={styles.appointmentScheduleText}>
                                {formatDate(apt.appointment_date)}
                              </Text>
                            )}
                            <Text style={styles.appointmentSeparator}>•</Text>
                            <Text style={styles.appointmentScheduleText}>
                              {formatTime(apt.start_time)} - {formatTime(apt.end_time)}
                            </Text>
                          </View>

                          {/* Cancellations Preview */}
                          {apt.recurring && apt.cancellations && apt.cancellations.length > 0 && (
                            <View style={styles.cancellationsPreview}>
                              <X size={12} color={theme.colors.warning} />
                              <Text style={styles.cancellationsPreviewText}>
                                {apt.cancellations.length} cancelled date{apt.cancellations.length !== 1 ? 's' : ''}: {' '}
                                {apt.cancellations.slice(0, 3).map((c, idx) =>
                                  new Date(c.date.split('T')[0] + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                ).join(', ')}
                                {apt.cancellations.length > 3 && ` +${apt.cancellations.length - 3}`}
                              </Text>
                            </View>
                          )}
                        </View>

                        {/* Action Buttons */}
                        <View style={styles.appointmentQuickActions}>
                          <TouchableOpacity
                            style={styles.quickActionButton}
                            onPress={(e) => {
                              e.stopPropagation();
                              handleEditAppointment(apt);
                            }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Edit2 size={18} color={theme.colors.primary} pointerEvents="none" />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.quickActionButton}
                            onPress={(e) => {
                              e.stopPropagation();
                              handleDeleteAppointment(apt);
                            }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Trash2 size={18} color={theme.colors.error} pointerEvents="none" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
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
              <View style={styles.invoiceActionsRow}>
                <TouchableOpacity
                  style={styles.createInvoiceButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setCreateInvoiceModalVisible(true);
                  }}
                >
                  <Plus size={18} color={theme.colors.surface} pointerEvents="none" />
                  <Text style={styles.createInvoiceButtonText} pointerEvents="none">New Invoice</Text>
                </TouchableOpacity>

                {unpaid.length > 0 && (
                  <View style={styles.invoiceSecondaryActions}>
                    <TouchableOpacity
                      style={styles.secondaryActionButton}
                      onPress={handleCopyInvoices}
                    >
                      <Copy size={16} color={theme.colors.primary} pointerEvents="none" />
                      <Text style={styles.secondaryActionText} pointerEvents="none">Copy All</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.secondaryActionButton}
                      onPress={handleMarkAllPaid}
                      disabled={processingIds.length > 0}
                    >
                      <CheckCheck size={16} color={theme.colors.success} pointerEvents="none" />
                      <Text style={styles.secondaryActionText} pointerEvents="none">Mark All Paid</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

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
                      <View style={styles.invoiceRightActions}>
                        <Text style={styles.invoiceAmount}>{formatCurrency(invoice.compensation)}</Text>
                        {!invoice.is_shared && (
                          <TouchableOpacity
                            style={styles.deleteInvoiceButton}
                            onPress={() => handleDeleteInvoice(invoice)}
                            disabled={deletingInvoiceId === invoice.id}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            {deletingInvoiceId === invoice.id ? (
                              <ActivityIndicator size="small" color={theme.colors.error} />
                            ) : (
                              <Trash2 size={16} color={theme.colors.error} pointerEvents="none" />
                            )}
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.markPaidButton}
                      onPress={() => handleMarkPaid(invoice)}
                      disabled={processingIds.includes(invoice.id)}
                    >
                      <CheckCircle size={14} color={theme.colors.success} />
                      <Text style={styles.markPaidButtonText}>
                        {processingIds.includes(invoice.id) ? 'Processing...' : 'Mark Paid'}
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

    {/* Client Picker Modal - Outside SafeAreaView for proper touch handling */}
    <Modal
        visible={clientPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setClientPickerVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setClientPickerVisible(false)}
          />
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Owner</Text>
              <TouchableOpacity
                onPress={() => setClientPickerVisible(false)}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              >
                <X size={24} color={theme.colors.text} pointerEvents="none" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {/* Create New Client Button */}
              <TouchableOpacity
                style={styles.createClientModalButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setCreateClientModalVisible(true);
                }}
                disabled={updatingClient}
              >
                <UserPlus size={20} color={theme.colors.primary} pointerEvents="none" />
                <Text style={styles.createClientModalButtonText} pointerEvents="none">Create New Client</Text>
              </TouchableOpacity>

              {/* No Client Option */}
              <TouchableOpacity
                style={[
                  styles.clientOption,
                  pet?.client_id === null && styles.clientOptionSelected
                ]}
                onPress={() => handleSelectClient(null)}
                disabled={updatingClient}
              >
                <View style={styles.clientOptionContent} pointerEvents="none">
                  <User size={20} color={theme.colors.textSecondary} />
                  <Text style={styles.clientOptionText}>No Owner</Text>
                </View>
                {pet?.client_id === null && (
                  <CheckCircle size={20} color={theme.colors.primary} pointerEvents="none" />
                )}
              </TouchableOpacity>

              {/* Client List */}
              {loadingClients ? (
                <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginTop: 20 }} />
              ) : (
                clients.map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    style={[
                      styles.clientOption,
                      pet?.client_id === client.id && styles.clientOptionSelected
                    ]}
                    onPress={() => handleSelectClient(client.id)}
                    disabled={updatingClient}
                  >
                    <View style={styles.clientOptionContent} pointerEvents="none">
                      <User size={20} color={theme.colors.text} />
                      <View>
                        <Text style={styles.clientOptionText}>
                          {client.full_name || `${client.first_name} ${client.last_name}`}
                        </Text>
                        {client.email && (
                          <Text style={styles.clientOptionEmail}>{client.email}</Text>
                        )}
                      </View>
                    </View>
                    {pet?.client_id === client.id && (
                      <CheckCircle size={20} color={theme.colors.primary} pointerEvents="none" />
                    )}
                  </TouchableOpacity>
                ))
              )}

              {updatingClient && (
                <View style={styles.updatingOverlay}>
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                  <Text style={styles.updatingText}>Updating...</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Create Client Modal - Outside SafeAreaView for proper touch handling */}
      <Modal
        visible={createClientModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCreateClientModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setCreateClientModalVisible(false)}
          />
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Client</Text>
              <TouchableOpacity
                onPress={() => setCreateClientModalVisible(false)}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              >
                <X size={24} color={theme.colors.text} pointerEvents="none" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {/* Form */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>First Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter first name"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={newClientFirstName}
                  onChangeText={setNewClientFirstName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Last Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter last name"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={newClientLastName}
                  onChangeText={setNewClientLastName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Email *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter email address"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={newClientEmail}
                  onChangeText={setNewClientEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>

              {/* Actions */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => {
                    setCreateClientModalVisible(false);
                    setNewClientFirstName('');
                    setNewClientLastName('');
                    setNewClientEmail('');
                  }}
                >
                  <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary, creatingClient && styles.modalButtonDisabled]}
                  onPress={handleCreateClient}
                  disabled={creatingClient}
                >
                  <Text style={styles.modalButtonTextPrimary}>
                    {creatingClient ? 'Creating...' : 'Create'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Invoice Form Modal */}
      <InvoiceFormModal
        visible={createInvoiceModalVisible}
        pet={pet}
        user={user}
        appointments={user?.appointments || []}
        onCreateInvoice={handleCreateInvoice}
        onClose={() => setCreateInvoiceModalVisible(false)}
      />

      {/* Cancellation Modal */}
      <CancellationModal
        visible={cancellationModalVisible}
        appointment={selectedAppointmentForCancellation}
        onClose={() => {
          setCancellationModalVisible(false);
          setSelectedAppointmentForCancellation(null);
        }}
        onUpdate={(updatedAppointment) => {
          updateAppointmentInState(updatedAppointment);
        }}
      />
    </>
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
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'space-around',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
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
  appointmentsSection: {
    marginTop: theme.spacing.md,
  },
  appointmentsSectionTitle: {
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  emptyStateContainer: {
    paddingHorizontal: theme.spacing.lg,
  },
  appointmentCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.sm,
  },
  appointmentMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  appointmentInfo: {
    flex: 1,
    gap: 6,
  },
  appointmentTypeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appointmentType: {
    fontSize: 17,
    fontFamily: 'Montserrat-SemiBold',
    lineHeight: 22,
  },
  appointmentSchedule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  appointmentScheduleText: {
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
    lineHeight: 19,
  },
  appointmentSeparator: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  cancellationsPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 2,
  },
  cancellationsPreviewText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.warning,
    lineHeight: 16,
  },
  appointmentQuickActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  quickActionButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: theme.colors.background,
  },
  invoiceCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.warning,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceTitle: {
    fontSize: 15,
    fontFamily: 'DMSans_600SemiBold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  invoiceDate: {
    fontSize: 12,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
  },
  invoiceRightActions: {
    alignItems: 'flex-end',
    gap: theme.spacing.xs,
  },
  invoiceAmount: {
    fontSize: 17,
    fontFamily: 'DMSans_700Bold',
    color: theme.colors.green,
  },
  markPaidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.success,
    alignSelf: 'flex-start',
  },
  markPaidButtonText: {
    color: theme.colors.success,
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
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
  changeClientButton: {
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  changeClientButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.surface,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '70%',
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
  },
  modalScrollView: {
    flex: 1,
  },
  modalScrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  createClientModalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: `${theme.colors.primary}15`,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.lg,
    justifyContent: 'center',
  },
  createClientModalButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.primary,
  },
  clientOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  clientOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  clientOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flex: 1,
  },
  clientOptionText: {
    fontSize: 15,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
  clientOptionEmail: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  updatingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  updatingText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.text,
  },
  formGroup: {
    marginBottom: theme.spacing.md,
  },
  formLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  formInput: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
  },
  modalButton: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalButtonPrimary: {
    backgroundColor: theme.colors.primary,
  },
  modalButtonDisabled: {
    opacity: 0.6,
  },
  modalButtonTextSecondary: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.surface,
  },
  invoiceActionsRow: {
    marginBottom: theme.spacing.md,
  },
  createInvoiceButton: {
    backgroundColor: theme.colors.green,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: theme.spacing.sm,
    shadowColor: theme.colors.green,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  createInvoiceButtonText: {
    color: theme.colors.surface,
    fontSize: 14,
    fontFamily: 'DMSans_600SemiBold',
  },
  invoiceSecondaryActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  secondaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  secondaryActionText: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.text,
  },
  deleteInvoiceButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: theme.colors.error + '15',
  },
});

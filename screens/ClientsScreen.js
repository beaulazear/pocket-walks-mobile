import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography } from '../styles/theme';
import { User, Plus, X, Mail, Phone, Bell, Edit2, Trash2, Dog } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export const ClientsScreen = ({ navigation }) => {
  const { fetchClients, createClient, updateClient, deleteClient, refreshUser } = useContext(UserContext);

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notificationPreferences, setNotificationPreferences] = useState('email');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    setLoading(true);
    const result = await fetchClients();
    if (result.success) {
      setClients(result.data);
    } else {
      Alert.alert('Error', result.error || 'Failed to load clients');
    }
    setLoading(false);
  };

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await loadClients();
    setRefreshing(false);
  };

  const handleNavigate = (screenName) => {
    if (screenName === 'Clients') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const openCreateModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setEditingClient(null);
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhoneNumber('');
    setNotificationPreferences('email');
    setModalVisible(true);
  };

  const openEditModal = (client) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setEditingClient(client);
    setFirstName(client.first_name);
    setLastName(client.last_name);
    setEmail(client.email);
    setPhoneNumber(client.phone_number || '');
    setNotificationPreferences(client.notification_preferences || 'email');
    setModalVisible(true);
  };

  const closeModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setModalVisible(false);
    setEditingClient(null);
  };

  const handleSubmit = async () => {
    // Validation
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Validation Error', 'Please enter a valid email address');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSubmitting(true);

    const clientData = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone_number: phoneNumber.trim() || null,
      notification_preferences: notificationPreferences,
    };

    let result;
    if (editingClient) {
      // Update existing client
      result = await updateClient(editingClient.id, clientData);
    } else {
      // Create new client
      result = await createClient(clientData);
    }

    setSubmitting(false);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      if (!editingClient && result.data.temporary_password) {
        // Show the temporary password for new clients
        Alert.alert(
          'Client Created!',
          `Share these credentials with ${firstName} ${lastName}:\n\nEmail: ${email}\nPassword: ${result.data.temporary_password}`,
          [
            {
              text: 'OK',
              onPress: () => {
                closeModal();
                loadClients();
              }
            }
          ]
        );
      } else {
        Alert.alert('Success', 'Client updated successfully');
        closeModal();
        loadClients();
      }
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to save client');
    }
  };

  const handleDelete = (client) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Delete Client',
      `Are you sure you want to remove ${client.full_name}? Their pets will be unassigned but not deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteClient(client.id);
            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Success', 'Client removed successfully');
              loadClients();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to delete client');
            }
          },
        },
      ]
    );
  };

  const renderNotificationBadge = (preferences) => {
    const config = {
      email: { icon: Mail, color: colors.primary, label: 'Email' },
      sms: { icon: Bell, color: colors.warning, label: 'SMS' },
      both: { icon: Bell, color: colors.success, label: 'Email & SMS' },
      none: { icon: Bell, color: colors.textSecondary, label: 'None' },
    };

    const { icon: Icon, color, label } = config[preferences] || config.none;

    return (
      <View style={[styles.notificationBadge, { backgroundColor: color + '20' }]}>
        <Icon size={12} color={color} />
        <Text style={[styles.notificationBadgeText, { color }]}>{label}</Text>
      </View>
    );
  };

  const renderClientCard = ({ item: client }) => (
    <TouchableOpacity
      style={styles.clientCard}
      onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      activeOpacity={0.7}
    >
      <View style={styles.clientHeader}>
        <View style={styles.clientAvatar}>
          <User size={24} color={colors.primary} />
        </View>
        <View style={styles.clientInfo}>
          <Text style={styles.clientName}>{client.full_name}</Text>
          <Text style={styles.clientEmail}>{client.email}</Text>
          {client.phone_number && (
            <View style={styles.phoneRow}>
              <Phone size={12} color={colors.textSecondary} />
              <Text style={styles.clientPhone}>{client.phone_number}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.clientDetails}>
        {renderNotificationBadge(client.notification_preferences)}

        {client.pets && client.pets.length > 0 && (
          <View style={styles.petsInfo}>
            <Dog size={14} color={colors.textSecondary} />
            <Text style={styles.petsCount}>
              {client.pet_count} {client.pet_count === 1 ? 'pet' : 'pets'}
            </Text>
          </View>
        )}
      </View>

      {client.pets && client.pets.length > 0 && (
        <View style={styles.petsList}>
          {client.pets.map((pet) => (
            <View key={pet.id} style={styles.petChip}>
              <Text style={styles.petChipText}>{pet.name}</Text>
              {!pet.active && <Text style={styles.petInactive}>(Inactive)</Text>}
            </View>
          ))}
        </View>
      )}

      <View style={styles.clientActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => openEditModal(client)}
        >
          <Edit2 size={16} color={colors.primary} />
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDelete(client)}
        >
          <Trash2 size={16} color={colors.error} />
          <Text style={styles.deleteButtonText}>Remove</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <User size={64} color={colors.textSecondary} />
      <Text style={styles.emptyStateTitle}>No Clients Yet</Text>
      <Text style={styles.emptyStateText}>
        Create client accounts for pet owners to give them access to their pets' information
      </Text>
      <TouchableOpacity style={styles.emptyStateButton} onPress={openCreateModal}>
        <Plus size={20} color={colors.white} />
        <Text style={styles.emptyStateButtonText}>Create First Client</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Clients</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Clients</Text>
        <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
          <Plus size={24} color={colors.white} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={clients}
        renderItem={renderClientCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[
          styles.listContent,
          clients.length === 0 && styles.emptyListContent
        ]}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      />

      {/* Create/Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={closeModal}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingClient ? 'Edit Client' : 'New Client'}
            </Text>
            <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>First Name *</Text>
              <TextInput
                style={styles.input}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Enter first name"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Last Name *</Text>
              <TextInput
                style={styles.input}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Enter last name"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Email *</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="client@example.com"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!editingClient} // Can't change email after creation
              />
              {editingClient && (
                <Text style={styles.fieldNote}>Email cannot be changed</Text>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholder="555-123-4567"
                placeholderTextColor={colors.textSecondary}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Notification Preferences</Text>
              <View style={styles.radioGroup}>
                {[
                  { value: 'email', label: 'Email Only' },
                  { value: 'sms', label: 'SMS Only' },
                  { value: 'both', label: 'Email & SMS' },
                  { value: 'none', label: 'None' },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.radioButton,
                      notificationPreferences === option.value && styles.radioButtonActive
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setNotificationPreferences(option.value);
                    }}
                  >
                    <Text
                      style={[
                        styles.radioButtonText,
                        notificationPreferences === option.value && styles.radioButtonTextActive
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {!editingClient && (
              <View style={styles.infoBox}>
                <Text style={styles.infoBoxText}>
                  A temporary password will be generated. Share the login credentials with your client so they can access their pets' information.
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.submitButtonText}>
                  {editingClient ? 'Update Client' : 'Create Client'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <TabBar currentRoute="Clients" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  addButton: {
    backgroundColor: colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.md,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  clientCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  clientHeader: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: 2,
  },
  clientEmail: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clientPhone: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  clientDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  notificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  notificationBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
  petsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  petsCount: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  petsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  petChip: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    gap: 4,
  },
  petChipText: {
    fontSize: typography.sizes.sm,
    color: colors.text,
  },
  petInactive: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  clientActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  editButton: {
    backgroundColor: colors.primary + '15',
  },
  editButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.primary,
  },
  deleteButton: {
    backgroundColor: colors.error + '15',
  },
  deleteButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.error,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyStateTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  emptyStateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  closeButton: {
    padding: spacing.sm,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.md,
    fontSize: typography.sizes.md,
    color: colors.text,
    backgroundColor: colors.white,
  },
  fieldNote: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  radioGroup: {
    gap: spacing.sm,
  },
  radioButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.md,
    backgroundColor: colors.white,
  },
  radioButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '10',
  },
  radioButtonText: {
    fontSize: typography.sizes.md,
    color: colors.text,
  },
  radioButtonTextActive: {
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },
  infoBox: {
    backgroundColor: colors.primary + '10',
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  infoBoxText: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
});

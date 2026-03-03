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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography } from '../styles/theme';
import { User, Plus, X, Trash2, Dog } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export const ClientsScreen = ({ navigation }) => {
  const { fetchClients, createClient, updateClient, deleteClient, refreshUser, pets, updatePet } = useContext(UserContext);
  const insets = useSafeAreaInsets();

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
  const [clientPets, setClientPets] = useState([]);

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
    setClientPets(client.pets || []);
    setModalVisible(true);
  };

  const closeModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setModalVisible(false);
    setEditingClient(null);
    setClientPets([]);
  };

  const handleAssignPet = async (petId) => {
    if (!editingClient) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = await updatePet(petId, { client_id: editingClient.id });

    if (result.success) {
      // Add pet to clientPets state
      const pet = pets.find(p => p.id === petId);
      if (pet) {
        setClientPets([...clientPets, result.data]);
      }
      await loadClients(); // Refresh to get updated pet counts
    } else {
      Alert.alert('Error', result.error || 'Failed to assign pet');
    }
  };

  const handleUnassignPet = async (petId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Unassign Pet',
      'Remove this pet from the client?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unassign',
          style: 'destructive',
          onPress: async () => {
            const result = await updatePet(petId, { client_id: null });

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              // Remove pet from clientPets state
              setClientPets(clientPets.filter(p => p.id !== petId));
              await loadClients(); // Refresh to get updated pet counts
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to unassign pet');
            }
          },
        },
      ]
    );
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

  const renderClientCard = ({ item: client }) => (
    <TouchableOpacity
      style={styles.clientCard}
      onPress={() => openEditModal(client)}
      activeOpacity={0.7}
    >
      <View style={styles.clientMainInfo}>
        <View style={styles.clientTextInfo}>
          <View style={styles.clientNameRow}>
            <Text style={styles.clientName}>{client.full_name}</Text>
            {client.pets && client.pets.length > 0 && (
              <View style={styles.petsBadge}>
                <Dog size={12} color={colors.textSecondary} />
                <Text style={styles.petsBadgeText}>{client.pet_count}</Text>
              </View>
            )}
          </View>

          <View style={styles.clientMetaRow}>
            <Text style={styles.clientEmail} numberOfLines={1}>{client.email}</Text>
            {client.phone_number && (
              <>
                <Text style={styles.metaSeparator}>•</Text>
                <Text style={styles.clientPhone} numberOfLines={1}>{client.phone_number}</Text>
              </>
            )}
          </View>

          {client.pets && client.pets.length > 0 && (
            <View style={styles.petsRow}>
              {client.pets.slice(0, 3).map((pet, index) => (
                <Text key={pet.id} style={styles.petName}>
                  {pet.name}{index < Math.min(client.pets.length - 1, 2) ? ',' : ''}
                </Text>
              ))}
              {client.pets.length > 3 && (
                <Text style={styles.petName}>+{client.pets.length - 3} more</Text>
              )}
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.deleteIconButton}
          onPress={(e) => {
            e.stopPropagation();
            handleDelete(client);
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Trash2 size={18} color={colors.error} />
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
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.green} />
        </View>
        <TabBar currentRoute="Clients" onNavigate={handleNavigate} />
      </SafeAreaView>
    );
  }

  return (
    <>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.headerContainer}>
          <View style={styles.screenHeader}>
            <Text style={styles.logo}>CLIENTS</Text>
            <View style={styles.countChip}>
              <Text style={styles.countAmount}>{clients.length}</Text>
              <Text style={styles.countLabel}>{clients.length === 1 ? 'client' : 'clients'}</Text>
            </View>
          </View>
        </View>

        <FlatList
          data={clients}
          renderItem={renderClientCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[
            styles.listContent,
            clients.length === 0 && styles.emptyListContent
          ]}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              {renderEmptyState()}
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
        />

        {/* Floating Action Button */}
        <TouchableOpacity
          style={styles.fab}
          onPress={openCreateModal}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          activeOpacity={0.7}
        >
          <Plus size={28} color={colors.white} pointerEvents="none" />
        </TouchableOpacity>

        <TabBar currentRoute="Clients" onNavigate={handleNavigate} />
      </SafeAreaView>

      {/* Create/Edit Modal - Outside SafeAreaView for proper touch handling */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={closeModal}
      >
        <SafeAreaView style={styles.modalContainer} edges={[]}>
          <View style={[styles.modalHeader, { paddingTop: insets.top + 12 }]}>
            <Text style={styles.modalTitle}>
              {editingClient ? 'Edit Client' : 'New Client'}
            </Text>
            <TouchableOpacity
              onPress={closeModal}
              style={styles.closeButton}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            >
              <X size={20} color={colors.textSecondary} pointerEvents="none" />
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

            {editingClient && (
              <View style={styles.formGroup}>
                <Text style={styles.label}>Pets</Text>

                {/* Current Pets */}
                {clientPets.length > 0 && (
                  <View style={styles.currentPetsList}>
                    {clientPets.map((pet) => (
                      <View key={pet.id} style={styles.currentPetItem}>
                        <Dog size={16} color={colors.green} />
                        <Text style={styles.currentPetName}>{pet.name}</Text>
                        {!pet.active && <Text style={styles.petInactiveTag}>(Inactive)</Text>}
                        <TouchableOpacity
                          style={styles.removePetButton}
                          onPress={() => handleUnassignPet(pet.id)}
                        >
                          <X size={16} color={colors.error} pointerEvents="none" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}

                {/* Add Pet Dropdown */}
                {(() => {
                  // Get pets that aren't already assigned to this client
                  const availablePets = pets.filter(
                    p => !clientPets.some(cp => cp.id === p.id)
                  );

                  if (availablePets.length > 0) {
                    return (
                      <View style={styles.addPetSection}>
                        <Text style={styles.addPetLabel}>Add Pet:</Text>
                        <View style={styles.addPetList}>
                          {availablePets.map((pet) => (
                            <TouchableOpacity
                              key={pet.id}
                              style={styles.addPetButton}
                              onPress={() => handleAssignPet(pet.id)}
                            >
                              <Plus size={14} color={colors.green} pointerEvents="none" />
                              <Text style={styles.addPetButtonText}>{pet.name}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    );
                  } else if (clientPets.length === 0) {
                    return (
                      <Text style={styles.noPetsText}>No pets available. Create pets first to assign them to this client.</Text>
                    );
                  }
                  return null;
                })()}
              </View>
            )}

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
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    backgroundColor: colors.background,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  listContent: {
    paddingBottom: 100,
  },
  emptyContainer: {
    paddingHorizontal: spacing.lg,
  },
  logo: {
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 24,
    color: colors.green,
    letterSpacing: -0.5,
  },
  countChip: {
    backgroundColor: colors.greenLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countAmount: {
    fontSize: 18,
    fontFamily: 'DMSans_800ExtraBold',
    color: colors.green,
  },
  countLabel: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: colors.green,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyListContent: {
    flexGrow: 1,
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.green,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: colors.green,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 999,
  },
  clientCard: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  clientMainInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  clientTextInfo: {
    flex: 1,
    gap: 6,
  },
  clientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  clientName: {
    fontSize: 16,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.text,
  },
  petsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.greenLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  petsBadgeText: {
    fontSize: 11,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.green,
  },
  clientMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clientEmail: {
    fontSize: 12,
    fontFamily: 'DMSans_400Regular',
    color: colors.textSecondary,
    flexShrink: 1,
  },
  metaSeparator: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  clientPhone: {
    fontSize: 12,
    fontFamily: 'DMSans_400Regular',
    color: colors.textSecondary,
    flexShrink: 1,
  },
  petsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  petName: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: colors.green,
  },
  deleteIconButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.error + '15',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontFamily: 'DMSans_700Bold',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  emptyStateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.green,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderRadius: 8,
    shadowColor: colors.green,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyStateButtonText: {
    fontSize: 15,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.white,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  modalTitle: {
    fontSize: 24,
    fontFamily: 'DMSans_800ExtraBold',
    color: colors.green,
    letterSpacing: -0.5,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 12,
    fontFamily: 'DMSans_700Bold',
    color: colors.text,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'DMSans_400Regular',
    color: colors.text,
    backgroundColor: colors.surface,
  },
  fieldNote: {
    fontSize: 12,
    fontFamily: 'DMSans_400Regular',
    color: colors.textSecondary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  radioGroup: {
    gap: spacing.sm,
  },
  radioButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  radioButtonActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenLight,
  },
  radioButtonText: {
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
    color: colors.text,
  },
  radioButtonTextActive: {
    color: colors.green,
    fontFamily: 'DMSans_600SemiBold',
  },
  infoBox: {
    backgroundColor: colors.greenLight,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
  },
  infoBoxText: {
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
    color: colors.text,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: colors.green,
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xl,
    shadowColor: colors.green,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 15,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.white,
  },
  currentPetsList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  currentPetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.greenLight,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
  },
  currentPetName: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
    color: colors.text,
  },
  petInactiveTag: {
    fontSize: 11,
    fontFamily: 'DMSans_400Regular',
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  removePetButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.error + '20',
  },
  addPetSection: {
    marginTop: spacing.sm,
  },
  addPetLabel: {
    fontSize: 13,
    fontFamily: 'DMSans_500Medium',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  addPetList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  addPetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  addPetButtonText: {
    fontSize: 13,
    fontFamily: 'DMSans_500Medium',
    color: colors.green,
  },
  noPetsText: {
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
    color: colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
});

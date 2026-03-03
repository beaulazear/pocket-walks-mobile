import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  Modal,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { UserContext } from '../context/UserContext';
import { theme } from '../styles/theme';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Calendar, Plus, X, ChevronDown } from 'lucide-react-native';

export const PetFormScreen = ({ route, navigation }) => {
  const { createPet, updatePet, fetchClients, createClient } = useContext(UserContext);
  const { pet, mode = 'create' } = route.params || {};

  const isEditMode = mode === 'edit' && pet;

  // Form state
  const [formData, setFormData] = useState({
    name: pet?.name || '',
    birthdate: pet?.birthdate || '',
    sex: pet?.sex || 'Male',
    spayed_neutered: pet?.spayed_neutered || false,
    address: pet?.address || '',
    behavioral_notes: pet?.behavioral_notes || '',
    supplies_location: pet?.supplies_location || '',
    allergies: pet?.allergies || '',
    active: pet?.active !== undefined ? pet.active : true,
    client_id: pet?.client_id || null,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Client management
  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [showClientModal, setShowClientModal] = useState(false);
  const [creatingClient, setCreatingClient] = useState(false);

  // New client form
  const [newClientFirstName, setNewClientFirstName] = useState('');
  const [newClientLastName, setNewClientLastName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    setLoadingClients(true);
    const result = await fetchClients();
    if (result.success) {
      setClients(result.data || []);
    }
    setLoadingClients(false);
  };

  const handleFieldChange = (field, value) => {
    Haptics.selectionAsync();
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCreateClient = async () => {
    if (!newClientFirstName.trim() || !newClientLastName.trim() || !newClientEmail.trim()) {
      Alert.alert('Validation Error', 'Please fill in all client fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newClientEmail)) {
      Alert.alert('Validation Error', 'Please enter a valid email address');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCreatingClient(true);

    const clientData = {
      first_name: newClientFirstName.trim(),
      last_name: newClientLastName.trim(),
      email: newClientEmail.trim().toLowerCase(),
      phone_number: null,
      notification_preferences: 'email',
    };

    const result = await createClient(clientData);
    setCreatingClient(false);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Show temporary password
      if (result.data.temporary_password) {
        Alert.alert(
          'Client Created!',
          `Share these credentials with ${newClientFirstName} ${newClientLastName}:\n\nEmail: ${newClientEmail}\nPassword: ${result.data.temporary_password}`,
          [{ text: 'OK' }]
        );
      }

      // Refresh clients list and select the new client
      await loadClients();
      if (result.data.client) {
        setFormData(prev => ({ ...prev, client_id: result.data.client.id }));
      }

      // Close modal and reset form
      setShowClientModal(false);
      setNewClientFirstName('');
      setNewClientLastName('');
      setNewClientEmail('');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to create client');
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      // Format date as YYYY-MM-DD
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      setFormData(prev => ({ ...prev, birthdate: dateString }));
    }
  };

  // Convert date string to Date object for picker
  const parseBirthdate = () => {
    if (!formData.birthdate) {
      return new Date();
    }
    const [year, month, day] = formData.birthdate.split('-');
    return new Date(year, month - 1, day);
  };

  // Format date for display
  const formatDateDisplay = (dateString) => {
    if (!dateString) return 'Select birthdate';
    const date = new Date(dateString + 'T00:00:00'); // Add time to avoid timezone issues
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Validation Error', 'Please enter a pet name');
      return false;
    }

    if (!formData.birthdate) {
      Alert.alert('Validation Error', 'Please select a birthdate');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSubmitting(true);

    try {
      let result;
      if (isEditMode) {
        result = await updatePet(pet.id, formData);
      } else {
        result = await createPet(formData);
      }

      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Success',
          `Pet ${isEditMode ? 'updated' : 'created'} successfully!`,
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert('Error', result.error || `Failed to ${isEditMode ? 'update' : 'create'} pet`);
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          activeOpacity={0.6}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{isEditMode ? 'Edit Pet' : 'Add New Pet'}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Pet Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Pet Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(value) => handleFieldChange('name', value)}
            placeholder="Enter pet's name"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </View>

        {/* Birthdate */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Birthdate *</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowDatePicker(true);
            }}
          >
            <Calendar size={20} color={theme.colors.primary} />
            <Text style={styles.dateButtonText}>
              {formatDateDisplay(formData.birthdate)}
            </Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={parseBirthdate()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            maximumDate={new Date()} // Can't be born in the future
          />
        )}

        {/* Client/Owner */}
        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Client/Owner</Text>
            <TouchableOpacity
              style={styles.createClientButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowClientModal(true);
              }}
            >
              <Plus size={16} color={theme.colors.primary} pointerEvents="none" />
              <Text style={styles.createClientButtonText} pointerEvents="none">Create Client</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.client_id}
              onValueChange={(value) => handleFieldChange('client_id', value)}
              style={styles.picker}
            >
              <Picker.Item label="No Client" value={null} />
              {clients.map((client) => (
                <Picker.Item
                  key={client.id}
                  label={client.full_name || `${client.first_name} ${client.last_name}`}
                  value={client.id}
                />
              ))}
            </Picker>
          </View>

          {loadingClients && (
            <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginTop: theme.spacing.xs }} />
          )}
        </View>

        {/* Sex */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Sex</Text>
          <View style={styles.segmentedControl}>
            <TouchableOpacity
              style={[
                styles.segmentButton,
                formData.sex === 'Male' && styles.segmentButtonActive,
              ]}
              onPress={() => handleFieldChange('sex', 'Male')}
            >
              <Text
                style={[
                  styles.segmentButtonText,
                  formData.sex === 'Male' && styles.segmentButtonTextActive,
                ]}
              >
                Male
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.segmentButton,
                formData.sex === 'Female' && styles.segmentButtonActive,
              ]}
              onPress={() => handleFieldChange('sex', 'Female')}
            >
              <Text
                style={[
                  styles.segmentButtonText,
                  formData.sex === 'Female' && styles.segmentButtonTextActive,
                ]}
              >
                Female
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Spayed/Neutered */}
        <View style={styles.inputGroup}>
          <View style={styles.switchRow}>
            <Text style={styles.label}>Spayed/Neutered</Text>
            <Switch
              value={formData.spayed_neutered}
              onValueChange={(value) => handleFieldChange('spayed_neutered', value)}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={theme.colors.surface}
            />
          </View>
        </View>

        {/* Address */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Address</Text>
          <TextInput
            style={styles.input}
            value={formData.address}
            onChangeText={(value) => handleFieldChange('address', value)}
            placeholder="Pet's primary address"
            placeholderTextColor={theme.colors.textSecondary}
            multiline
          />
        </View>

        {/* Behavioral Notes */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Behavioral Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.behavioral_notes}
            onChangeText={(value) => handleFieldChange('behavioral_notes', value)}
            placeholder="Any behavioral notes or special instructions..."
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Supplies Location */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Supplies Location</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.supplies_location}
            onChangeText={(value) => handleFieldChange('supplies_location', value)}
            placeholder="Where are leashes, treats, etc. located?"
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Allergies */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Allergies</Text>
          <TextInput
            style={styles.input}
            value={formData.allergies}
            onChangeText={(value) => handleFieldChange('allergies', value)}
            placeholder="Food allergies, medication allergies, etc."
            placeholderTextColor={theme.colors.textSecondary}
          />
        </View>

        {/* Active Status (only show in edit mode) */}
        {isEditMode && (
          <View style={styles.inputGroup}>
            <View style={styles.switchRow}>
              <Text style={styles.label}>Active</Text>
              <Switch
                value={formData.active}
                onValueChange={(value) => handleFieldChange('active', value)}
                trackColor={{ false: theme.colors.border, true: theme.colors.success }}
                thumbColor={theme.colors.surface}
              />
            </View>
          </View>
        )}

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={theme.colors.surface} />
          ) : (
            <Text style={styles.submitButtonText}>
              {isEditMode ? 'Update Pet' : 'Add Pet'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>

    {/* Create Client Modal - Outside SafeAreaView for proper touch handling */}
    <Modal
        visible={showClientModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowClientModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowClientModal(false)}
          />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Client</Text>
              <TouchableOpacity
                onPress={() => setShowClientModal(false)}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              >
                <X size={24} color={theme.colors.text} pointerEvents="none" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalContent}
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.inputGroup}>
                <Text style={styles.label}>First Name *</Text>
                <TextInput
                  style={styles.input}
                  value={newClientFirstName}
                  onChangeText={setNewClientFirstName}
                  placeholder="Enter first name"
                  placeholderTextColor={theme.colors.textSecondary}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Last Name *</Text>
                <TextInput
                  style={styles.input}
                  value={newClientLastName}
                  onChangeText={setNewClientLastName}
                  placeholder="Enter last name"
                  placeholderTextColor={theme.colors.textSecondary}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email *</Text>
                <TextInput
                  style={styles.input}
                  value={newClientEmail}
                  onChangeText={setNewClientEmail}
                  placeholder="Enter email"
                  placeholderTextColor={theme.colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <Text style={styles.modalNote}>
                A temporary password will be generated and shown after creation.
              </Text>

              <TouchableOpacity
                style={[styles.modalButton, creatingClient && styles.submitButtonDisabled]}
                onPress={handleCreateClient}
                disabled={creatingClient}
              >
                {creatingClient ? (
                  <ActivityIndicator size="small" color={theme.colors.surface} />
                ) : (
                  <Text style={styles.modalButtonText}>Create Client</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowClientModal(false)}
                disabled={creatingClient}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: theme.spacing.md,
    marginLeft: -theme.spacing.md,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  inputGroup: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dateButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  segmentButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  segmentButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.textSecondary,
  },
  segmentButtonTextActive: {
    color: theme.colors.surface,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.surface,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  createClientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  createClientButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.primary,
  },
  pickerContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  picker: {
    height: Platform.OS === 'ios' ? 180 : 50,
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
  modalContainer: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
    backgroundColor: theme.colors.background,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  modalNote: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    fontStyle: 'italic',
  },
  modalButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  modalButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.surface,
  },
  modalCancelButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xl,
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
});

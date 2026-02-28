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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { UserContext } from '../context/UserContext';
import { theme } from '../styles/theme';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Calendar } from 'lucide-react-native';

export const PetFormScreen = ({ route, navigation }) => {
  const { createPet, updatePet } = useContext(UserContext);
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
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleFieldChange = (field, value) => {
    Haptics.selectionAsync();
    setFormData(prev => ({ ...prev, [field]: value }));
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
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }}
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
    padding: theme.spacing.xs,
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
});

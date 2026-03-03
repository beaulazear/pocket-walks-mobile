/**
 * SweepFlowScreen - v5 Sweep Submission Flow
 * GPS check, sweep type, pickup counter, photo upload, and submit
 */

import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { UserContext } from '../../context/UserContext';
import { ScoopContext } from '../../context/ScoopContext';
import { PickupCounter } from '../../components/scoop/PickupCounter';
import { colors, typography, layout } from '../../styles/theme';

export function SweepFlowScreen({ route, navigation }) {
  const { blockId, block } = route.params;
  const { user } = useContext(UserContext);
  const { createSweep } = useContext(ScoopContext);

  const [sweepType, setSweepType] = useState('regular'); // 'assessment' or 'regular'
  const [pickupCount, setPickupCount] = useState(0);
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('checking'); // 'checking', 'verified', 'failed'
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    checkLocation();
  }, []);

  const checkLocation = async () => {
    try {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        setLocationStatus('failed');
        Alert.alert(
          'Location Required',
          'Please enable location services to verify you are at the block.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Get current location
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLocation({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      // For MVP, we'll accept any location (no geofencing yet)
      // TODO: Add geofencing check when we have real block polygons
      setLocationStatus('verified');
    } catch (error) {
      console.error('Location error:', error);
      setLocationStatus('failed');
      Alert.alert(
        'Location Error',
        'Could not get your location. Please try again.',
        [{ text: 'Retry', onPress: checkLocation }]
      );
    }
  };

  const handleIncrement = () => {
    setPickupCount(prev => prev + 1);
  };

  const handleDecrement = () => {
    setPickupCount(prev => Math.max(0, prev - 1));
  };

  const handleSubmit = async () => {
    if (!location) {
      Alert.alert('Location Required', 'Please enable location to submit a sweep.');
      return;
    }

    if (pickupCount === 0) {
      Alert.alert(
        'No Pickups?',
        'Are you sure there were 0 pickups? This will still count as a sweep.',
        [
          { text: 'Go Back', style: 'cancel' },
          { text: 'Submit Anyway', onPress: submitSweep },
        ]
      );
      return;
    }

    await submitSweep();
  };

  const submitSweep = async () => {
    setSubmitting(true);

    const result = await createSweep(
      blockId,
      sweepType,
      pickupCount,
      location.latitude,
      location.longitude,
      notes
    );

    setSubmitting(false);

    if (result.success) {
      Alert.alert(
        'Sweep Submitted! 🎉',
        `You recorded ${pickupCount} pickup${pickupCount !== 1 ? 's' : ''}. Great work!`,
        [
          {
            text: 'Done',
            onPress: () => navigation.navigate('Scoop'),
          },
        ]
      );
    } else {
      Alert.alert(
        'Submission Failed',
        result.error || 'Could not submit sweep. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Sweep Flow</Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Block Info */}
        <View style={styles.blockInfo}>
          <Text style={styles.blockAddress}>
            {block?.address || 'Loading...'}
          </Text>
          <Text style={styles.blockMeta}>
            🏠 {block?.subscriber_count || 0} subscriber{block?.subscriber_count !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Location Status */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>LOCATION CHECK</Text>
          <View style={[
            styles.statusCard,
            locationStatus === 'verified' && styles.statusCardSuccess,
            locationStatus === 'failed' && styles.statusCardError,
          ]}>
            {locationStatus === 'checking' && (
              <>
                <ActivityIndicator size="small" color={colors.green} />
                <Text style={styles.statusText}>Checking your location...</Text>
              </>
            )}
            {locationStatus === 'verified' && (
              <>
                <Text style={styles.statusEmoji}>✓</Text>
                <Text style={styles.statusText}>Location verified</Text>
              </>
            )}
            {locationStatus === 'failed' && (
              <>
                <Text style={styles.statusEmoji}>⚠️</Text>
                <Text style={styles.statusText}>Location check failed</Text>
                <TouchableOpacity onPress={checkLocation}>
                  <Text style={styles.retryLink}>Retry</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Sweep Type */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SWEEP TYPE</Text>
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[
                styles.typeOption,
                sweepType === 'regular' && styles.typeOptionActive,
              ]}
              onPress={() => setSweepType('regular')}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.typeLabel,
                sweepType === 'regular' && styles.typeLabelActive,
              ]}>
                Regular
              </Text>
              <Text style={styles.typeDescription}>Daily sweep</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeOption,
                sweepType === 'assessment' && styles.typeOptionActive,
              ]}
              onPress={() => setSweepType('assessment')}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.typeLabel,
                sweepType === 'assessment' && styles.typeLabelActive,
              ]}>
                Assessment
              </Text>
              <Text style={styles.typeDescription}>First check</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pickup Counter */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PICKUP COUNT</Text>
          <View style={styles.counterCard}>
            <PickupCounter
              count={pickupCount}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
            />
          </View>
        </View>

        {/* Photo Upload (Placeholder) */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PHOTO (OPTIONAL)</Text>
          <TouchableOpacity
            style={styles.photoButton}
            onPress={() => Alert.alert('Coming Soon', 'Photo upload will be available in the next update.')}
            activeOpacity={0.7}
          >
            <Text style={styles.photoEmoji}>📸</Text>
            <Text style={styles.photoButtonText}>Take Photo</Text>
            <Text style={styles.photoSubtext}>Document the sweep</Text>
          </TouchableOpacity>
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>NOTES (OPTIONAL)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Any issues or observations?"
            placeholderTextColor={colors.grayLight}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            (locationStatus !== 'verified' || submitting) && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={locationStatus !== 'verified' || submitting}
          activeOpacity={0.7}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.submitButtonText}>
              Submit Sweep ({pickupCount} pickup{pickupCount !== 1 ? 's' : ''})
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.pageBg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: layout.screenPadding,
    paddingBottom: 40,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    fontSize: 16,
    fontFamily: typography.families.medium,
    color: colors.green,
  },
  title: {
    fontSize: 18,
    fontFamily: typography.families.bold,
    color: colors.dark,
  },

  // Block Info
  blockInfo: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  blockAddress: {
    fontSize: 16,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 4,
  },
  blockMeta: {
    fontSize: 13,
    fontFamily: typography.families.regular,
    color: colors.gray,
  },

  // Sections
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    ...typography.styles.sectionLabel,
    color: colors.grayLight,
    marginBottom: 12,
  },

  // Status Card
  statusCard: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  statusCardSuccess: {
    backgroundColor: colors.greenLight,
    borderColor: colors.green,
  },
  statusCardError: {
    backgroundColor: colors.orangeLight,
    borderColor: colors.orange,
  },
  statusEmoji: {
    fontSize: 20,
  },
  statusText: {
    flex: 1,
    fontSize: 14,
    fontFamily: typography.families.medium,
    color: colors.dark,
  },
  retryLink: {
    fontSize: 14,
    fontFamily: typography.families.bold,
    color: colors.green,
  },

  // Type Selector
  typeSelector: {
    flexDirection: 'row',
    gap: 10,
  },
  typeOption: {
    flex: 1,
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#F0F0F0',
    alignItems: 'center',
  },
  typeOptionActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenLight,
  },
  typeLabel: {
    fontSize: 15,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 4,
  },
  typeLabelActive: {
    color: colors.green,
  },
  typeDescription: {
    fontSize: 12,
    fontFamily: typography.families.regular,
    color: colors.gray,
  },

  // Counter Card
  counterCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  // Photo Button
  photoButton: {
    backgroundColor: colors.white,
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.grayLight,
  },
  photoEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  photoButtonText: {
    fontSize: 15,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 4,
  },
  photoSubtext: {
    fontSize: 12,
    fontFamily: typography.families.regular,
    color: colors.gray,
  },

  // Notes Input
  notesInput: {
    backgroundColor: colors.white,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    fontSize: 14,
    fontFamily: typography.families.regular,
    color: colors.dark,
    minHeight: 80,
  },

  // Submit Button
  submitButton: {
    backgroundColor: colors.green,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: colors.grayLight,
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: typography.families.bold,
    color: colors.white,
  },
});

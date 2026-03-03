import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Clock, MapPin, DollarSign, CheckCircle, XCircle } from 'lucide-react-native';
import { theme } from '../styles/theme';
import { getTodayLocalString } from '../utils/dateHelpers';

export const WalkCard = ({ appointment, onComplete, onCancel, onEdit, onDelete, onPress, userInvoices }) => {
  // Check if walk is completed (has invoice for today)
  const today = getTodayLocalString();

  const todayInvoice = userInvoices?.find(invoice => {
    if (!invoice.date_completed) return false;
    const invoiceDate = invoice.date_completed.slice(0, 10);
    return invoiceDate === today && invoice.appointment_id === appointment.id && !invoice.cancelled;
  });

  const isCompleted = !!todayInvoice;
  const isCancelled = userInvoices?.some(invoice => {
    if (!invoice.date_completed) return false;
    const invoiceDate = invoice.date_completed.slice(0, 10);
    return invoiceDate === today && invoice.appointment_id === appointment.id && invoice.cancelled;
  });

  // Format time (assuming time is in "HH:MM" format)
  const formatTime = (time) => {
    if (!time) return '';
    return time;
  };

  // Format price - use invoice compensation if completed, otherwise show 0
  const formatPrice = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  // Get walk type label
  const getWalkTypeLabel = (type) => {
    const types = {
      group: 'Group Walk',
      solo: 'Solo Walk',
      training: 'Training',
      sibling: 'Sibling Walk',
    };
    return types[type] || 'Walk';
  };

  // Get walk type color
  const getWalkTypeColor = (type) => {
    const colors = {
      group: theme.colors.primary,
      solo: theme.colors.info,
      training: theme.colors.warning,
      sibling: theme.colors.success,
    };
    return colors[type] || theme.colors.primary;
  };

  const walkTypeColor = getWalkTypeColor(appointment.walk_type);

  // Handle different pet data structures from API
  let petNames = 'Unknown Pet';
  if (appointment.pet) {
    petNames = appointment.pet.name;
  } else if (Array.isArray(appointment.pets) && appointment.pets.length > 0) {
    petNames = appointment.pets.map(p => p.name).join(', ');
  } else if (appointment.pet_name) {
    petNames = appointment.pet_name;
  }

  // Handle time formatting - start_time might be a full datetime or just time
  const formatTimeFromAPI = (time) => {
    if (!time) return '';
    // If it's a full datetime, extract just the time
    if (time.includes('T')) {
      const date = new Date(time);
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    }
    return time;
  };

  return (
    <TouchableOpacity
      style={[styles.card, isCompleted && styles.completedCard, isCancelled && styles.cancelledCard]}
      onPress={() => {
        // Only allow editing non-completed appointments
        if (!isCompleted && !isCancelled && onEdit) {
          onEdit();
        }
      }}
      activeOpacity={isCompleted || isCancelled ? 1 : 0.7}
      disabled={isCompleted || isCancelled}
    >
      <View style={[styles.typeIndicator, { backgroundColor: walkTypeColor }]} />

      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.petName}>{petNames}</Text>
          <View style={styles.headerRight}>
            {isCompleted && (
              <View style={styles.completedBadge}>
                <CheckCircle size={16} color={theme.colors.success} />
                <Text style={styles.completedText}>Completed</Text>
              </View>
            )}
            {isCancelled && (
              <View style={styles.cancelledBadge}>
                <Text style={styles.cancelledText}>Cancelled</Text>
              </View>
            )}
            {!isCompleted && !isCancelled && appointment.walk_type && (
              <Text style={[styles.typeBadge, { color: walkTypeColor }]}>
                {getWalkTypeLabel(appointment.walk_type)}
              </Text>
            )}
          </View>
        </View>

        {/* Details */}
        <View style={styles.details}>
          <View style={styles.detailRow}>
            <Clock size={16} color={theme.colors.textSecondary} />
            <Text style={styles.detailText}>
              {formatTimeFromAPI(appointment.start_time)} • {appointment.duration} min
            </Text>
          </View>

          {(appointment.address || appointment.pet?.address) && (
            <View style={styles.detailRow}>
              <MapPin size={16} color={theme.colors.textSecondary} />
              <Text style={styles.detailText} numberOfLines={1}>
                {appointment.address || appointment.pet?.address}
              </Text>
            </View>
          )}

          {/* Only show price if walk is completed */}
          {isCompleted && todayInvoice && (
            <View style={styles.detailRow}>
              <DollarSign size={16} color={theme.colors.textSecondary} />
              <Text style={styles.detailText}>
                {formatPrice(todayInvoice.compensation)}
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons - only show if not completed or cancelled */}
        {!isCompleted && !isCancelled && (
          <View style={styles.actions}>
            {onComplete && (
              <TouchableOpacity
                style={[styles.button, styles.completeButton]}
                onPress={onComplete}
                activeOpacity={0.7}
              >
                <CheckCircle size={18} color={theme.colors.surface} />
                <Text style={styles.completeButtonText}>Complete</Text>
              </TouchableOpacity>
            )}

            {onCancel && (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onCancel}
                activeOpacity={0.7}
              >
                <XCircle size={18} color={theme.colors.error} />
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.95)', // Semi-transparent white
    borderRadius: 0, // No rounded corners for full-width design
    marginBottom: 0, // Cards touch each other
    marginHorizontal: 0, // Full width
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0, 0, 0, 0.08)',
    overflow: 'hidden',
  },
  typeIndicator: {
    width: 4,
  },
  content: {
    flex: 1,
    paddingVertical: 18, // Increased for touch-friendly spacing
    paddingHorizontal: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  petName: {
    fontSize: 17,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    flex: 1,
    lineHeight: 22,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeBadge: {
    fontSize: 12,
    fontFamily: 'Montserrat-Medium',
    marginLeft: theme.spacing.sm,
  },
  completedCard: {
    opacity: 0.92,
    backgroundColor: 'rgba(240, 249, 244, 0.95)', // Light green tint
    borderBottomColor: 'rgba(6, 182, 212, 0.5)', // Cyan border for completed
  },
  cancelledCard: {
    opacity: 0.7,
    backgroundColor: 'rgba(254, 242, 242, 0.95)', // Light red tint
    borderBottomColor: 'rgba(251, 146, 60, 0.5)', // Orange border for cancelled
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  completedText: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: '#06B6D4',
    letterSpacing: 0.3,
  },
  cancelledBadge: {
    backgroundColor: 'rgba(251, 146, 60, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(251, 146, 60, 0.3)',
  },
  cancelledText: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FB923C',
    letterSpacing: 0.3,
  },
  details: {
    marginBottom: theme.spacing.sm,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    flex: 1,
    lineHeight: 19,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44, // Touch-friendly height (iOS HIG standard)
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
    borderRadius: 12,
    gap: theme.spacing.xs,
  },
  completeButton: {
    backgroundColor: theme.colors.success,
  },
  completeButtonText: {
    fontSize: 15,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.surface,
  },
  cancelButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.error,
  },
  cancelButtonText: {
    fontSize: 15,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.error,
  },
});

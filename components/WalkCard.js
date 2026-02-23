import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Clock, MapPin, DollarSign, CheckCircle, XCircle, Edit2, Trash2 } from 'lucide-react-native';
import { theme } from '../styles/theme';
import { getTodayLocalString } from '../utils/dateHelpers';

export const WalkCard = ({ appointment, onComplete, onCancel, onEdit, onDelete, onPress, userInvoices }) => {
  // Check if walk is completed (has invoice for today)
  const today = getTodayLocalString();

  console.log('=== WalkCard checking completion for appointment:', appointment.id);
  console.log('=== Today date:', today);
  console.log('=== Total invoices received:', userInvoices?.length || 0);
  console.log('=== Invoices for this appointment:', userInvoices?.filter(inv => inv.appointment_id === appointment.id).length || 0);

  const todayInvoice = userInvoices?.find(invoice => {
    if (!invoice.date_completed) return false;
    const invoiceDate = invoice.date_completed.slice(0, 10);
    const matches = invoiceDate === today && invoice.appointment_id === appointment.id && !invoice.cancelled;
    if (matches) {
      console.log('=== FOUND MATCHING INVOICE:', invoice.id);
    }
    return matches;
  });

  const isCompleted = !!todayInvoice;
  console.log('=== Walk isCompleted:', isCompleted);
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
      onPress={onPress}
      activeOpacity={0.7}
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
            {!isCompleted && !isCancelled && (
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

          <View style={styles.detailRow}>
            <DollarSign size={16} color={theme.colors.textSecondary} />
            <Text style={styles.detailText}>
              {todayInvoice ? formatPrice(todayInvoice.compensation) : '$0.00'}
            </Text>
          </View>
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

        {/* Edit/Delete Buttons - always visible */}
        {(onEdit || onDelete) && (
          <View style={styles.manageActions}>
            {onEdit && (
              <TouchableOpacity
                style={styles.iconButton}
                onPress={onEdit}
                activeOpacity={0.7}
              >
                <Edit2 size={18} color={theme.colors.primary} />
                <Text style={styles.iconButtonText}>Edit</Text>
              </TouchableOpacity>
            )}

            {onDelete && (
              <TouchableOpacity
                style={styles.iconButton}
                onPress={onDelete}
                activeOpacity={0.7}
              >
                <Trash2 size={18} color={theme.colors.error} />
                <Text style={[styles.iconButtonText, { color: theme.colors.error }]}>Delete</Text>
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
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
    overflow: 'hidden',
  },
  typeIndicator: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  petName: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    flex: 1,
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
    opacity: 0.85,
    backgroundColor: '#f0f9f4',
  },
  cancelledCard: {
    opacity: 0.6,
    backgroundColor: '#fef2f2',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e9',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.md,
    gap: 4,
  },
  completedText: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.success,
  },
  cancelledBadge: {
    backgroundColor: '#ffebee',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.md,
  },
  cancelledText: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.error,
  },
  details: {
    marginBottom: theme.spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.xs,
  },
  completeButton: {
    backgroundColor: theme.colors.success,
  },
  completeButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.surface,
  },
  cancelButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  cancelButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.error,
  },
  manageActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.sm,
  },
  iconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
  },
  iconButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.primary,
  },
});

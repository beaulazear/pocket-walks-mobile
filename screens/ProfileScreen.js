import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  Switch,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import {
  User as UserIcon,
  Mail,
  Calendar,
  DollarSign,
  CalendarCheck,
  Award,
  Clock,
  Briefcase,
  Edit2,
  Check,
  X,
  LogOut,
  Users,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Camera,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

const API_URL = 'https://dog-walking-app.onrender.com';

export const ProfileScreen = ({ navigation }) => {
  const { user, refreshUser, logout, updateUser } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [isEditingRates, setIsEditingRates] = useState(false);
  const [isSavingRates, setIsSavingRates] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    username: '',
  });
  const [monthStats, setMonthStats] = useState({
    totalWalks: 0,
    totalEarnings: 0,
    trainingHours: 0,
  });
  const [totalTrainingHours, setTotalTrainingHours] = useState(0);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [yearStats, setYearStats] = useState({
    totalIncome: 0,
    weeklyRecurring: 0,
    yearlyRecurring: 0,
    monthlyAverage: 0,
    weeklyAverage: 0,
    estimatedYearlyTotal: 0,
  });
  const [rates, setRates] = useState({
    thirty: '',
    fortyfive: '',
    sixty: '',
    solo_rate: '',
    training_rate: '',
    sibling_rate: '',
    pet_sitting_rate: '',
  });
  const [isScooper, setIsScooper] = useState(false);

  useEffect(() => {
    if (user) {
      setRates({
        thirty: user.thirty?.toString() || '',
        fortyfive: user.fortyfive?.toString() || '',
        sixty: user.sixty?.toString() || '',
        solo_rate: user.solo_rate?.toString() || '',
        training_rate: user.training_rate?.toString() || '',
        sibling_rate: user.sibling_rate?.toString() || '',
        pet_sitting_rate: user.pet_sitting_rate?.toString() || '',
      });
      setProfileData({
        name: user.name || '',
        username: user.username || '',
      });
      setIsScooper(user.is_scooper || false);
    }
  }, [user]);

  useEffect(() => {
    calculateMonthStats();
    calculateTotalTrainingHours();
    calculateYearStats();
  }, [user?.appointments, user?.invoices, user?.training_sessions, selectedYear]);

  const calculateTotalTrainingHours = () => {
    if (!user?.training_sessions) {
      setTotalTrainingHours(0);
      return;
    }

    const totalHours = user.training_sessions.reduce((sum, session) => {
      return sum + ((session.duration_minutes || 0) / 60);
    }, 0);

    setTotalTrainingHours(totalHours);
  };

  // Calculate yearly financial stats (matching web app logic)
  const calculateYearStats = () => {
    if (!user?.invoices || !user?.appointments) {
      setYearStats({
        totalIncome: 0,
        weeklyRecurring: 0,
        yearlyRecurring: 0,
        monthlyAverage: 0,
        weeklyAverage: 0,
        estimatedYearlyTotal: 0,
      });
      return;
    }

    const currentYear = new Date().getFullYear();

    // Filter invoices for selected year
    const yearInvoices = user.invoices.filter(inv => {
      if (!inv.date_completed || inv.cancelled) return false;
      const invDate = new Date(inv.date_completed);
      return invDate.getFullYear() === selectedYear;
    });

    const totalIncome = yearInvoices.reduce((sum, inv) => sum + (inv.compensation || 0), 0);

    // Calculate daily average
    let dailyAverage;
    if (selectedYear < currentYear) {
      // For past years, divide by full year
      const isLeapYear = new Date(selectedYear, 1, 29).getMonth() === 1;
      const daysInYear = isLeapYear ? 366 : 365;
      dailyAverage = totalIncome / daysInYear;
    } else {
      // For current year, divide by days passed
      const startOfYear = new Date(selectedYear, 0, 1);
      const today = new Date();
      const daysPassed = Math.ceil((today - startOfYear) / (1000 * 60 * 60 * 24)) + 1;
      dailyAverage = daysPassed > 0 ? totalIncome / daysPassed : 0;
    }

    const weeklyAverage = Math.round(dailyAverage * 7);
    const monthlyAverage = Math.round(dailyAverage * 30.44);

    // Calculate estimated yearly total (based on actual performance)
    let estimatedYearlyTotal;
    if (selectedYear < currentYear) {
      // For past years, the total is final (not estimated)
      estimatedYearlyTotal = totalIncome;
    } else {
      // For current year, project based on daily average
      const isLeapYear = new Date(selectedYear, 1, 29).getMonth() === 1;
      const daysInYear = isLeapYear ? 366 : 365;
      estimatedYearlyTotal = Math.round(dailyAverage * daysInYear);
    }

    // Calculate recurring revenue - matching web app logic exactly
    let weeklyTotal = 0;
    const recurringAppointments = user.appointments.filter(apt =>
      apt.recurring && !apt.canceled
    );

    recurringAppointments.forEach(appointment => {
      // Calculate rate based on duration
      let rate = 0;
      const duration = appointment.duration;

      if (duration === 30) {
        rate = user.thirty || 0;
      } else if (duration === 45) {
        rate = user.fortyfive || 0;
      } else if (duration === 60) {
        rate = user.sixty || 0;
      }

      // Apply walk type upcharges (ADD to base rate, not replace)
      if (appointment.walk_type === 'solo') {
        rate += (user.solo_rate || 0);
      } else if (appointment.walk_type === 'training') {
        rate += (user.training_rate || 0);
      } else if (appointment.walk_type === 'sibling') {
        rate += (user.sibling_rate || 0);
      }
      // group walk type has no upcharge

      // Count days per week
      let daysPerWeek = 0;
      if (appointment.monday) daysPerWeek++;
      if (appointment.tuesday) daysPerWeek++;
      if (appointment.wednesday) daysPerWeek++;
      if (appointment.thursday) daysPerWeek++;
      if (appointment.friday) daysPerWeek++;
      if (appointment.saturday) daysPerWeek++;
      if (appointment.sunday) daysPerWeek++;

      // Add to weekly total
      weeklyTotal += rate * daysPerWeek;
    });

    const weeklyRecurring = Math.round(weeklyTotal);
    const yearlyRecurring = Math.round(weeklyTotal * 52);

    setYearStats({
      totalIncome,
      weeklyRecurring,
      yearlyRecurring,
      monthlyAverage,
      weeklyAverage,
      estimatedYearlyTotal,
    });
  };

  const handlePreviousYear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedYear(prev => prev - 1);
  };

  const handleNextYear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const currentYear = new Date().getFullYear();
    if (selectedYear < currentYear) {
      setSelectedYear(prev => prev + 1);
    }
  };

  const handleNavigate = (screenName) => {
    if (screenName === 'Profile') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  const handleEditRates = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsEditingRates(true);
  };

  const handleCancelEditRates = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Reset to original user values
    setRates({
      thirty: user.thirty?.toString() || '',
      fortyfive: user.fortyfive?.toString() || '',
      sixty: user.sixty?.toString() || '',
      solo_rate: user.solo_rate?.toString() || '',
      training_rate: user.training_rate?.toString() || '',
      sibling_rate: user.sibling_rate?.toString() || '',
      pet_sitting_rate: user.pet_sitting_rate?.toString() || '',
    });
    setIsEditingRates(false);
  };

  const handleSaveRates = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSavingRates(true);

    try {
      const token = user.token;
      const response = await fetch(`${API_URL}/change_rates`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          thirty: parseFloat(rates.thirty) || 0,
          fortyfive: parseFloat(rates.fortyfive) || 0,
          sixty: parseFloat(rates.sixty) || 0,
          solo_rate: parseFloat(rates.solo_rate) || 0,
          training_rate: parseFloat(rates.training_rate) || 0,
          sibling_rate: parseFloat(rates.sibling_rate) || 0,
          pet_sitting_rate: parseFloat(rates.pet_sitting_rate) || 0,
        }),
      });

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', 'Rates updated successfully!');
        await refreshUser();
        setIsEditingRates(false);
      } else {
        throw new Error('Failed to update rates');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to update rates. Please try again.');
      console.error('Error updating rates:', error);
    } finally {
      setIsSavingRates(false);
    }
  };

  const handleRateChange = (field, value) => {
    setRates(prev => ({ ...prev, [field]: value }));
  };

  const handleEditProfile = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsEditingProfile(true);
  };

  const handleCancelEditProfile = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Reset to original user values
    setProfileData({
      name: user.name || '',
      username: user.username || '',
    });
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSavingProfile(true);

    try {
      const token = user.token;
      const response = await fetch(`${API_URL}/update_profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileData.name,
          username: profileData.username,
        }),
      });

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', 'Profile updated successfully!');
        await refreshUser();
        setIsEditingProfile(false);
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
      console.error('Error updating profile:', error);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleProfileDataChange = (field, value) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  const handleChangeProfilePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Request permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need camera roll permissions to change your profile photo.');
      return;
    }

    // Pick image
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled) {
      return;
    }

    setIsUploadingPhoto(true);

    try {
      const token = user.token;
      const uri = result.assets[0].uri;

      // Create form data
      const formData = new FormData();
      formData.append('profile_pic', {
        uri,
        type: 'image/jpeg',
        name: 'profile.jpg',
      });

      const response = await fetch(`${API_URL}/users/upload_profile_photo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', 'Profile photo updated successfully!');
        await refreshUser();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload photo');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to upload photo. Please try again.');
      console.error('Error uploading photo:', error);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleToggleScooper = async (value) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Optimistically update UI
    setIsScooper(value);

    try {
      const response = await fetch(`${API_URL}/users/toggle_roles`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
        body: JSON.stringify({ is_scooper: value }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update setting');
      }

      const data = await response.json();

      // Update user context with new data
      await refreshUser();

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      // Revert on error
      setIsScooper(!value);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to update Scoop setting. Please try again.');
      console.error('Error updating is_scooper:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  // Calculate current month statistics
  const calculateMonthStats = () => {
    if (!user?.appointments || !user?.invoices) return;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Count completed walks this month (from invoices)
    const walksThisMonth = user.invoices.filter(invoice => {
      if (!invoice.date_completed) return false;
      const invoiceDate = new Date(invoice.date_completed);
      return invoiceDate.getMonth() === currentMonth &&
             invoiceDate.getFullYear() === currentYear;
    }).length;

    // Calculate earnings this month
    const earningsThisMonth = user.invoices
      .filter(invoice => {
        if (!invoice.date_completed) return false;
        const invoiceDate = new Date(invoice.date_completed);
        return invoiceDate.getMonth() === currentMonth &&
               invoiceDate.getFullYear() === currentYear;
      })
      .reduce((sum, invoice) => sum + (invoice.compensation || 0), 0);

    // Calculate training hours this month
    let trainingHoursThisMonth = 0;
    if (user.training_sessions) {
      trainingHoursThisMonth = user.training_sessions
        .filter(session => {
          if (!session.session_date) return false;
          const sessionDate = new Date(session.session_date);
          return sessionDate.getMonth() === currentMonth &&
                 sessionDate.getFullYear() === currentYear;
        })
        .reduce((sum, session) => sum + ((session.duration_minutes || 0) / 60), 0);
    }

    setMonthStats({
      totalWalks: walksThisMonth,
      totalEarnings: earningsThisMonth,
      trainingHours: trainingHoursThisMonth,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.screenHeader}>
          <Text style={styles.logo}>PROFILE</Text>
        </View>

        <View style={styles.profileHeader}>
          {/* Edit Button - Top Right */}
          <View style={styles.editButtonContainer}>
            {!isEditingProfile ? (
              <TouchableOpacity
                style={styles.editProfileButton}
                onPress={handleEditProfile}
              >
                <Edit2 size={18} color={colors.primary} pointerEvents="none" />
                <Text style={styles.editProfileButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelEditProfile}
                  disabled={isSavingProfile}
                >
                  <X size={18} color={colors.textSecondary} pointerEvents="none" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveProfile}
                  disabled={isSavingProfile}
                >
                  {isSavingProfile ? (
                    <ActivityIndicator size="small" color={colors.surface} />
                  ) : (
                    <Check size={18} color={colors.surface} pointerEvents="none" />
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Avatar - Centered */}
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarContainer}>
              {user?.profile_pic_url ? (
                <Image
                  source={{ uri: user.profile_pic_url }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <UserIcon size={56} color={colors.surface} strokeWidth={2} />
              )}
            </View>
            <TouchableOpacity
              style={styles.cameraButton}
              onPress={handleChangeProfilePhoto}
              disabled={isUploadingPhoto}
            >
              {isUploadingPhoto ? (
                <ActivityIndicator size="small" color={colors.surface} />
              ) : (
                <Camera size={18} color={colors.surface} pointerEvents="none" />
              )}
            </TouchableOpacity>
          </View>

          {/* Name */}
          {isEditingProfile ? (
            <View style={styles.nameEditContainer}>
              <TextInput
                style={styles.nameInput}
                value={profileData.name}
                onChangeText={(value) => handleProfileDataChange('name', value)}
                placeholder="Your name"
                placeholderTextColor={colors.textSecondary}
                editable={!isSavingProfile}
                textAlign="center"
              />
            </View>
          ) : (
            <Text style={styles.profileName}>{user?.name || 'User Name'}</Text>
          )}

          {/* Username */}
          {isEditingProfile ? (
            <View style={styles.usernameEditContainer}>
              <Text style={styles.atSymbol}>@</Text>
              <TextInput
                style={styles.usernameInput}
                value={profileData.username}
                onChangeText={(value) => handleProfileDataChange('username', value)}
                placeholder="username"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                editable={!isSavingProfile}
                textAlign="center"
              />
            </View>
          ) : (
            <Text style={styles.profileUsername}>@{user?.username || 'username'}</Text>
          )}

          {/* Divider */}
          <View style={styles.profileDivider} />

          {/* Account Details */}
          <View style={styles.accountDetails}>
            <View style={styles.detailRow}>
              <Mail size={16} color={colors.textSecondary} pointerEvents="none" />
              <Text style={styles.detailText}>{user?.email_address || user?.email || 'N/A'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Calendar size={16} color={colors.textSecondary} pointerEvents="none" />
              <Text style={styles.detailText}>Joined {formatDate(user?.created_at)}</Text>
            </View>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>This Month</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <CalendarCheck size={24} color={colors.primary} />
              </View>
              <Text style={styles.statValue}>{monthStats.totalWalks}</Text>
              <Text style={styles.statLabel}>Walks</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.success}15` }]}>
                <DollarSign size={24} color={colors.success} />
              </View>
              <Text style={styles.statValue}>{formatCurrency(monthStats.totalEarnings)}</Text>
              <Text style={styles.statLabel}>Earned</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.warning}15` }]}>
                <Award size={24} color={colors.warning} />
              </View>
              <Text style={styles.statValue}>{monthStats.trainingHours.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Training Hrs</Text>
            </View>
          </View>
        </View>

        {/* Pricing Rates */}
        <View style={commonStyles.card}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>My Rates</Text>
            {!isEditingRates ? (
              <TouchableOpacity
                style={styles.editButton}
                onPress={handleEditRates}
              >
                <Edit2 size={18} color={colors.primary} />
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelEditRates}
                  disabled={isSavingRates}
                >
                  <X size={18} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveRates}
                  disabled={isSavingRates}
                >
                  {isSavingRates ? (
                    <ActivityIndicator size="small" color={colors.surface} />
                  ) : (
                    <Check size={18} color={colors.surface} />
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Walk Duration Rates */}
          <View style={styles.ratesSection}>
            <View style={styles.rateHeader}>
              <Clock size={16} color={colors.textSecondary} />
              <Text style={styles.rateHeaderText}>Walk Duration</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>30 minutes</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.thirty}
                    onChangeText={(value) => handleRateChange('thirty', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.thirty || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>45 minutes</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.fortyfive}
                    onChangeText={(value) => handleRateChange('fortyfive', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.fortyfive || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>60 minutes</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.sixty}
                    onChangeText={(value) => handleRateChange('sixty', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.sixty || 0)}</Text>
              )}
            </View>
          </View>

          {/* Walk Type Premiums */}
          <View style={styles.ratesSection}>
            <View style={styles.rateHeader}>
              <Briefcase size={16} color={colors.textSecondary} />
              <Text style={styles.rateHeaderText}>Walk Type Premiums</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Solo walk</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>+$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.solo_rate}
                    onChangeText={(value) => handleRateChange('solo_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>+{formatCurrency(user?.solo_rate || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Training walk</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>+$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.training_rate}
                    onChangeText={(value) => handleRateChange('training_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>+{formatCurrency(user?.training_rate || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Sibling walk</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>+$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.sibling_rate}
                    onChangeText={(value) => handleRateChange('sibling_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>+{formatCurrency(user?.sibling_rate || 0)}</Text>
              )}
            </View>
            <View style={[styles.rateRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.rateLabel}>Pet sitting (per day)</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.pet_sitting_rate}
                    onChangeText={(value) => handleRateChange('pet_sitting_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.pet_sitting_rate || 0)}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Financial Overview */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>
            <TrendingUp size={20} color={colors.primary} /> Financial Overview
          </Text>

          {/* Year Selector */}
          <View style={styles.yearSelector}>
            <TouchableOpacity
              style={styles.yearButton}
              onPress={handlePreviousYear}
            >
              <ChevronLeft size={20} color={colors.text} pointerEvents="none" />
            </TouchableOpacity>
            <Text style={styles.yearDisplay}>{selectedYear}</Text>
            <TouchableOpacity
              style={[
                styles.yearButton,
                selectedYear >= new Date().getFullYear() && styles.yearButtonDisabled
              ]}
              onPress={handleNextYear}
              disabled={selectedYear >= new Date().getFullYear()}
            >
              <ChevronRight size={20} color={selectedYear >= new Date().getFullYear() ? colors.border : colors.text} pointerEvents="none" />
            </TouchableOpacity>
          </View>

          {/* Recurring Revenue */}
          <View style={styles.recurringGrid}>
            <View style={[styles.recurringCard, styles.recurringCardWeekly]}>
              <View style={styles.recurringHeader}>
                <View style={[styles.recurringIcon, styles.recurringIconWeekly]}>
                  <CalendarDays size={24} color={colors.surface} pointerEvents="none" />
                </View>
                <Text style={styles.recurringLabel}>Weekly Recurring</Text>
              </View>
              <Text style={styles.recurringDetail}>From recurring walks</Text>
              <Text style={styles.recurringAmount}>${yearStats.weeklyRecurring.toLocaleString()}</Text>
            </View>

            <View style={[styles.recurringCard, styles.recurringCardYearly]}>
              <View style={styles.recurringHeader}>
                <View style={[styles.recurringIcon, styles.recurringIconYearly]}>
                  <TrendingUp size={24} color={colors.surface} pointerEvents="none" />
                </View>
                <Text style={styles.recurringLabel}>Yearly Projection</Text>
              </View>
              <Text style={styles.recurringDetail}>52 weeks projected</Text>
              <Text style={styles.recurringAmount}>${yearStats.yearlyRecurring.toLocaleString()}</Text>
            </View>
          </View>

          {/* Stats Grid */}
          <View style={styles.financialStatsGrid}>
            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <DollarSign size={20} color={colors.surface} pointerEvents="none" />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>
                  {selectedYear < new Date().getFullYear()
                    ? `Total Income ${selectedYear}`
                    : 'Total Income This Year'}
                </Text>
                <Text style={styles.financialStatValue}>${yearStats.totalIncome.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <CalendarDays size={20} color={colors.surface} pointerEvents="none" />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>Monthly Average</Text>
                <Text style={styles.financialStatValue}>${yearStats.monthlyAverage.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <CalendarDays size={20} color={colors.surface} pointerEvents="none" />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>Weekly Average</Text>
                <Text style={styles.financialStatValue}>${yearStats.weeklyAverage.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <TrendingUp size={20} color={colors.surface} pointerEvents="none" />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>
                  {selectedYear < new Date().getFullYear()
                    ? `Total Yearly Income`
                    : 'Estimated Yearly Total'}
                </Text>
                <Text style={styles.financialStatValue}>${yearStats.estimatedYearlyTotal.toLocaleString()}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Training Progress */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Training Progress</Text>
          <View style={styles.trainingProgressContainer}>
            <View style={styles.trainingMainStat}>
              <View style={[styles.trainingIconLarge, { backgroundColor: `${colors.warning}15` }]}>
                <Award size={40} color={colors.warning} />
              </View>
              <View style={styles.trainingMainInfo}>
                <Text style={styles.trainingTotalHours}>{totalTrainingHours.toFixed(1)}</Text>
                <Text style={styles.trainingTotalLabel}>Total Training Hours</Text>
              </View>
            </View>
            <View style={styles.trainingSubStats}>
              <View style={styles.trainingSubStat}>
                <Text style={styles.trainingSubValue}>{monthStats.trainingHours.toFixed(1)}</Text>
                <Text style={styles.trainingSubLabel}>This Month</Text>
              </View>
              <View style={styles.trainingSubStat}>
                <Text style={styles.trainingSubValue}>{user?.training_sessions?.length || 0}</Text>
                <Text style={styles.trainingSubLabel}>Total Sessions</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Settings</Text>

          {/* Scoop Toggle */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Enable Scoop Features</Text>
              <Text style={styles.settingDescription}>
                Access block scooping to earn extra income
              </Text>
            </View>
            <Switch
              value={isScooper}
              onValueChange={handleToggleScooper}
              trackColor={{ false: colors.border, true: colors.green }}
              thumbColor={isScooper ? colors.white : colors.textSecondary}
              ios_backgroundColor={colors.border}
            />
          </View>

          <TouchableOpacity
            style={[styles.actionButton, styles.logoutButton]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              Alert.alert(
                'Confirm Logout',
                'Are you sure you want to sign out?',
                [
                  {
                    text: 'Cancel',
                    style: 'cancel',
                  },
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                      await logout();
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    },
                  },
                ]
              );
            }}
          >
            <LogOut size={20} color={colors.error} style={{ marginRight: spacing.xs }} />
            <Text style={[styles.actionButtonText, styles.logoutButtonText]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <TabBar currentRoute="Profile" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 100,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logo: {
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 24,
    color: colors.green,
    letterSpacing: -0.5,
  },
  profileHeader: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
    position: 'relative',
  },
  editButtonContainer: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    zIndex: 10,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatarContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: colors.background,
    ...shadows.md,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
    ...shadows.md,
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: `${colors.primary}15`,
    borderWidth: 1,
    borderColor: `${colors.primary}30`,
  },
  editProfileButtonText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
  profileName: {
    fontSize: typography.sizes.xxl,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  profileUsername: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  nameEditContainer: {
    width: '100%',
    marginBottom: spacing.xs,
  },
  nameInput: {
    fontSize: typography.sizes.xxl,
    fontFamily: typography.families.bold,
    color: colors.text,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  usernameEditContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  atSymbol: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.textSecondary,
    marginRight: 4,
  },
  usernameInput: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.text,
    flex: 1,
  },
  profileDivider: {
    width: '100%',
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  accountDetails: {
    width: '100%',
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  detailText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  infoValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.text,
  },
  actionButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
  },
  logoutButton: {
    backgroundColor: `${colors.error}15`,
    borderWidth: 1,
    borderColor: colors.error,
  },
  logoutButtonText: {
    color: colors.error,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  ratesSection: {
    marginBottom: spacing.lg,
  },
  rateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  rateHeaderText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.textSecondary,
  },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rateLabel: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.text,
  },
  rateValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    backgroundColor: `${colors.primary}15`,
  },
  editButtonText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currencyPrefix: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.textSecondary,
    marginRight: spacing.xs,
  },
  rateInput: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
    paddingVertical: spacing.xs,
    minWidth: 60,
  },
  trainingProgressContainer: {
    gap: spacing.lg,
  },
  trainingMainStat: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.warning}10`,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    gap: spacing.md,
  },
  trainingIconLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trainingMainInfo: {
    flex: 1,
  },
  trainingTotalHours: {
    fontSize: typography.sizes.xxl,
    fontFamily: typography.families.bold,
    color: colors.warning,
    marginBottom: spacing.xs,
  },
  trainingTotalLabel: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
  },
  trainingSubStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  trainingSubStat: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  trainingSubValue: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  trainingSubLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  // Financial Overview Styles
  yearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  yearButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearButtonDisabled: {
    opacity: 0.3,
  },
  yearDisplay: {
    fontSize: 28,
    fontFamily: typography.families.bold,
    color: colors.text,
    minWidth: 100,
    textAlign: 'center',
  },
  recurringGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  recurringCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'column',
  },
  recurringCardWeekly: {
    backgroundColor: '#10b98120',
    borderWidth: 1,
    borderColor: '#10b98140',
  },
  recurringCardYearly: {
    backgroundColor: '#8b5cf620',
    borderWidth: 1,
    borderColor: '#8b5cf640',
  },
  recurringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  recurringIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recurringIconWeekly: {
    backgroundColor: '#10b981',
  },
  recurringIconYearly: {
    backgroundColor: '#8b5cf6',
  },
  recurringLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.text,
    flex: 1,
  },
  recurringDetail: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: spacing.sm,
  },
  recurringAmount: {
    fontSize: 24,
    fontFamily: typography.families.bold,
    color: colors.text,
    textAlign: 'left',
  },
  financialStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  financialStatCard: {
    width: '48.5%',
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  financialStatIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  financialStatContent: {
    flex: 1,
  },
  financialStatLabel: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.medium,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  financialStatValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.bold,
    color: colors.text,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  settingLabel: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    lineHeight: 16,
  },
});

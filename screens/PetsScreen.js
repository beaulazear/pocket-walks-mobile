import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { Dog, Plus } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { PetCard } from '../components/PetCard';
import { EmptyState } from '../components/EmptyState';
import { TabBar } from '../components/TabBar';
import { theme } from '../styles/theme';

export const PetsScreen = ({ navigation }) => {
  const { pets, fetchPets } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('active'); // 'active', 'inactive', or 'all'

  useEffect(() => {
    loadPets();
  }, []);

  const loadPets = async () => {
    setLoading(true);
    await fetchPets();
    setLoading(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPets();
    setRefreshing(false);
  };

  const handlePetPress = (pet) => {
    navigation.navigate('PetDetail', { pet });
  };

  const handleNavigate = (screenName) => {
    if (screenName === 'Pets') {
      // Already on Pets, do nothing
      return;
    }
    // Reset navigation to the target screen to ensure clean stack
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const handleFilterChange = (newFilter) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilter(newFilter);
  };

  // Filter pets based on selected filter and sort alphabetically
  const filteredPets = pets
    .filter((pet) => {
      if (filter === 'active') return pet.active !== false;
      if (filter === 'inactive') return pet.active === false;
      return true; // 'all'
    })
    .sort((a, b) => {
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });

  if (loading && pets.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={[]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading pets...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={filteredPets}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <PetCard pet={item} onPress={() => handlePetPress(item)} />
        )}
        ListHeaderComponent={(
          <View style={styles.headerContainer}>
            {/* Header */}
            <View style={styles.screenHeader}>
              <Text style={styles.logo}>PETS</Text>
              <View style={styles.countChip}>
                <Text style={styles.countAmount}>{filteredPets.length}</Text>
                <Text style={styles.countLabel}>{filteredPets.length === 1 ? 'pet' : 'pets'}</Text>
              </View>
            </View>

            {/* Filter Buttons */}
            <View style={styles.filterContainer}>
              <TouchableOpacity
                style={[styles.filterButton, filter === 'active' && styles.filterButtonActive]}
                onPress={() => handleFilterChange('active')}
              >
                <Text style={[styles.filterButtonText, filter === 'active' && styles.filterButtonTextActive]}>
                  Active
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.filterButton, filter === 'inactive' && styles.filterButtonActive]}
                onPress={() => handleFilterChange('inactive')}
              >
                <Text style={[styles.filterButtonText, filter === 'inactive' && styles.filterButtonTextActive]}>
                  Inactive
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
                onPress={() => handleFilterChange('all')}
              >
                <Text style={[styles.filterButtonText, filter === 'all' && styles.filterButtonTextActive]}>
                  All
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <EmptyState
              icon={Dog}
              title={pets.length === 0 ? 'No pets yet' : `No ${filter} pets`}
              message={
                pets.length === 0
                  ? 'Your pets will appear here once they\'re added to your account.'
                  : `You don't have any ${filter} pets.`
              }
            />
          </View>
        }
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      />

      <TabBar currentRoute="Pets" onNavigate={handleNavigate} />

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          navigation.navigate('PetForm', { mode: 'create' });
        }}
        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        activeOpacity={0.7}
      >
        <Plus size={28} color={theme.colors.surface} pointerEvents="none" />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerContainer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    backgroundColor: theme.colors.background,
    marginBottom: 0,
  },
  listContent: {
    paddingBottom: 100,
  },
  emptyContainer: {
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  logo: {
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 24,
    color: theme.colors.green,
    letterSpacing: -0.5,
  },
  countChip: {
    backgroundColor: theme.colors.greenLight,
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
    color: theme.colors.green,
  },
  countLabel: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.green,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  filterButton: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: 8,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterButtonActive: {
    backgroundColor: theme.colors.green,
    borderColor: theme.colors.green,
  },
  filterButtonText: {
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.text,
  },
  filterButtonTextActive: {
    color: theme.colors.white,
    fontFamily: 'DMSans_600SemiBold',
  },
  fab: {
    position: 'absolute',
    bottom: 100, // Above the tab bar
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

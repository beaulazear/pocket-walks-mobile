import React, { useEffect, useRef, useContext } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
} from '@expo-google-fonts/dm-sans';
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from '@expo-google-fonts/montserrat';
import * as SplashScreen from 'expo-splash-screen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingIndicator } from './components/LoadingIndicator';
import { UserProvider, UserContext } from './context/UserContext';
import { ScoopProvider } from './context/ScoopContext';
import PushNotificationService from './services/PushNotificationService';
import logger from './utils/logger';

// Screens
import { LandingScreen } from './screens/LandingScreen';
import { LoginScreen } from './screens/LoginScreen';
import { SignupScreen } from './screens/SignupScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { TodaysWalksScreen } from './screens/TodaysWalksScreen';
import { ScheduleScreen } from './screens/ScheduleScreen';
import { PetsScreen } from './screens/PetsScreen';
import { PetDetailScreen } from './screens/PetDetailScreen';
import { PetFormScreen } from './screens/PetFormScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { EarningsScreen } from './screens/EarningsScreen';
import { AppointmentFormScreen } from './screens/AppointmentFormScreen';
import { PetSitFormScreen } from './screens/PetSitFormScreen';
import { ClientsScreen } from './screens/ClientsScreen';

// Scoop Screens
import { ScoopScreen } from './screens/ScoopScreen';
import { SweepFlowScreen } from './screens/scoop/SweepFlowScreen';

// Keep splash screen visible while loading
SplashScreen.preventAutoHideAsync();

const Stack = createNativeStackNavigator();

// Global navigation reference for programmatic navigation
export const navigationRef = React.createRef();

export function navigate(name, params) {
  navigationRef.current?.navigate(name, params);
}

export function goBack() {
  navigationRef.current?.goBack();
}

export function resetNavigation(name, params) {
  navigationRef.current?.reset({
    index: 0,
    routes: [{ name, params }],
  });
}

function AppNavigator() {
  const { user, loading, refreshUser } = useContext(UserContext);

  useEffect(() => {
    // Disable console logs in production
    logger.disableConsoleInProduction();
  }, []);

  useEffect(() => {
    if (!loading && user) {
      // Set up push notifications for authenticated users
      setupPushNotifications();
    }
  }, [user, loading]);

  const setupPushNotifications = async () => {
    try {
      const token = await PushNotificationService.registerForPushNotificationsAsync();

      if (token) {
        logger.info('Push notifications registered:', token);
        // TODO: Send token to your backend
        // await updateUser({ push_token: token });
      }

      // Set up notification listeners
      PushNotificationService.setupNotificationListeners(
        (notification) => {
          // Handle foreground notifications
          logger.info('Foreground notification:', notification);
          refreshUser?.(); // Refresh user data when notification received
        },
        (response) => {
          // Handle notification tap
          logger.info('Notification tapped:', response);
          const data = response.notification.request.content.data;

          // Navigate based on notification data
          if (data.screen) {
            navigate(data.screen, data.params);
          }
        }
      );
    } catch (error) {
      // Push notifications require a valid EAS projectId in app.config.js
      // This is expected to fail in development if projectId is not configured
      logger.warn('Push notification setup skipped:', error.message);
    }
  };

  if (loading) {
    return <LoadingIndicator message="Loading..." />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}
    >
      {!user ? (
        // Auth Stack
        <>
          <Stack.Screen name="Landing" component={LandingScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </>
      ) : (
        // App Stack
        <>
          <Stack.Screen
            name="Schedule"
            component={ScheduleScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Dashboard"
            component={DashboardScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Today"
            component={TodaysWalksScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Pets"
            component={PetsScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="PetDetail"
            component={PetDetailScreen}
            options={{
              headerShown: true,
              title: 'Pet Details',
              headerBackTitle: 'Pets',
              headerBackVisible: true,
              animation: 'slide_from_right',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="PetForm"
            component={PetFormScreen}
            options={{
              headerShown: false,
              animation: 'slide_from_right',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="Clients"
            component={ClientsScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Scoop"
            component={ScoopScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="SweepFlow"
            component={SweepFlowScreen}
            options={{
              headerShown: true,
              title: 'Record Sweep',
              headerBackTitle: 'Scoop',
              animation: 'slide_from_right',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Earnings"
            component={EarningsScreen}
            options={{
              headerShown: true,
              title: 'Earnings',
              headerBackTitle: 'Back',
              animation: 'slide_from_right',
              gestureEnabled: true,
              headerBackVisible: true,
            }}
          />
          <Stack.Screen
            name="AppointmentForm"
            component={AppointmentFormScreen}
            options={{
              headerShown: true,
              title: 'Appointment',
              headerBackTitle: 'Back',
              animation: 'slide_from_right',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="PetSitForm"
            component={PetSitFormScreen}
            options={{
              headerShown: true,
              title: 'Pet Sit',
              headerBackTitle: 'Back',
              animation: 'slide_from_right',
              gestureEnabled: true,
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <UserProvider>
          <ScoopProvider>
            <NavigationContainer ref={navigationRef}>
              <AppNavigator />
            </NavigationContainer>
          </ScoopProvider>
        </UserProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

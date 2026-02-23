import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform, Alert } from 'react-native';
import Constants from 'expo-constants';
import logger from '../utils/logger';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class PushNotificationService {
  constructor() {
    this.expoPushToken = null;
    this.notificationListener = null;
    this.responseListener = null;
  }

  /**
   * Request notification permissions and get Expo push token
   * @returns {Promise<string|null>} Expo push token or null
   */
  async registerForPushNotificationsAsync() {
    let token = null;

    if (!Device.isDevice) {
      logger.warn('Push notifications only work on physical devices');
      return null;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        logger.warn('Failed to get push notification permissions');
        return null;
      }

      // Get Expo push token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;

      if (!projectId) {
        logger.warn('Expo project ID not found in configuration');
        return null;
      }

      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: projectId,
      });
      token = tokenData.data;

      logger.info('Expo Push Token:', token);

      // iOS specific setup
      if (Platform.OS === 'ios') {
        await Notifications.setNotificationCategoryAsync('default', [
          {
            identifier: 'open',
            buttonTitle: 'Open',
            options: {
              opensAppToForeground: true,
            },
          },
        ]);
      }

      this.expoPushToken = token;
      return token;
    } catch (error) {
      logger.error('Error getting push token:', error);
      return null;
    }
  }

  /**
   * Set up notification listeners
   * @param {Function} onNotificationReceived - Callback for foreground notifications
   * @param {Function} onNotificationTapped - Callback for notification taps
   */
  setupNotificationListeners(onNotificationReceived, onNotificationTapped) {
    // Listener for notifications received while app is in foreground
    this.notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        logger.info('Notification received:', notification);
        onNotificationReceived?.(notification);
      }
    );

    // Listener for user tapping on notification
    this.responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        logger.info('Notification tapped:', response);
        onNotificationTapped?.(response);
      }
    );

    logger.info('Notification listeners set up');
  }

  /**
   * Remove notification listeners
   */
  removeNotificationListeners() {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
    logger.info('Notification listeners removed');
  }

  /**
   * Set app badge count
   * @param {number} count - Badge number
   */
  async setBadgeCount(count) {
    try {
      await Notifications.setBadgeCountAsync(count);
      logger.info('Badge count set to:', count);
    } catch (error) {
      logger.error('Error setting badge count:', error);
    }
  }

  /**
   * Clear app badge
   */
  async clearBadge() {
    await this.setBadgeCount(0);
  }

  /**
   * Schedule a local notification
   * @param {string} title - Notification title
   * @param {string} body - Notification body
   * @param {Object} data - Additional data
   * @param {number} seconds - Delay in seconds (default: 1)
   */
  async scheduleLocalNotification(title, body, data = {}, seconds = 1) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
        },
        trigger: {
          seconds,
        },
      });
      logger.info('Local notification scheduled');
    } catch (error) {
      logger.error('Error scheduling notification:', error);
    }
  }

  /**
   * Cancel all scheduled notifications
   */
  async cancelAllNotifications() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      logger.info('All notifications cancelled');
    } catch (error) {
      logger.error('Error cancelling notifications:', error);
    }
  }

  /**
   * Get the Expo push token
   * @returns {string|null}
   */
  getExpoPushToken() {
    return this.expoPushToken;
  }
}

export default new PushNotificationService();

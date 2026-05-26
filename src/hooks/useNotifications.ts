import { useEffect, useCallback } from 'react';
import messaging from '@react-native-firebase/messaging';
import { useRouter } from 'expo-router';
import { useAuth } from '@context/AuthContext';
import { 
  registerFCMToken, 
  updateNotificationStatus 
} from '@services/notifications';
import { NotificationCategory, NotificationMetadata } from '@/types';
import { useAppAlert } from '@context/AppAlertContext';
import { useToast } from '@context/ToastContext';
import { notificationEventEmitter } from '@services/notificationEvents';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false, 
    shouldPlaySound: false, // Silencing sound too for complete silence
    shouldSetBadge: false,
    shouldShowBanner: false,
    shouldShowList: false,
  }),
});

export const useNotifications = () => {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const { showAlert } = useAppAlert();
  const { showToast } = useToast();

  /**
   * Set up Android Notification Channels
   */
  useEffect(() => {
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default_channel', {
        name: 'Default',
        importance: Notifications.AndroidImportance.MIN, // Minimum importance to avoid tray and status bar
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }
  }, []);

  /**
   * Navigates to the appropriate screen based on notification category and metadata
   */
  const handleNotificationNavigation = useCallback((category: NotificationCategory, metadataStr: string, notificationId?: string) => {
    try {
      const metadata: NotificationMetadata = JSON.parse(metadataStr);
      
      // If we have a notification ID, mark it as read in the background
      if (notificationId) {
        updateNotificationStatus(notificationId, 'read').catch(err => 
          console.warn('[Notifications] Failed to mark as read:', err)
        );
      }

      switch (category) {
        case 'order_status_changed':
          if (metadata.orderId) {
            router.push(`/order-detail/${metadata.orderId}`);
          }
          break;
        case 'low_stock':
          if (metadata.productId) {
            router.push(`/product/${metadata.productId}`);
          }
          break;
        default:
          router.push('/notifications');
          break;
      }
    } catch (error) {
      console.error('[Notifications] Error parsing metadata or navigating:', error);
      router.push('/notifications');
    }
  }, [router]);

  /**
   * Processes the initial notification if the app was opened from a quit state
   */
  const handleInitialNotification = useCallback(async () => {
    const remoteMessage = await messaging().getInitialNotification();
    if (remoteMessage) {
      console.log('[Notifications] App opened from quit state:', remoteMessage);
      const { category, metadata } = remoteMessage.data || {};
      if (category && metadata) {
        const notificationId = remoteMessage.data?._id || remoteMessage.data?.notificationId;
        handleNotificationNavigation(category as NotificationCategory, metadata as string, notificationId as string);
      }
    }
  }, [handleNotificationNavigation]);

  /**
   * Sets up FCM token and listeners
   */
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // 1. Request Permission (iOS only, no-op on Android)
    const requestPermission = async () => {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('[Notifications] Permission granted');
        getToken();
      }
    };

    // 2. Get and Register Token
    const getToken = async () => {
      try {
        const token = await messaging().getToken();
        if (token) {
          console.log('[Notifications] FCM Token:', token);
          await registerFCMToken(token);
        }
      } catch (error) {
        console.error('[Notifications] Failed to get FCM token:', error);
      }
    };

    requestPermission();

    // 3. Listen for token refresh
    const unsubscribeTokenRefresh = messaging().onTokenRefresh(async (token) => {
      console.log('[Notifications] FCM Token refreshed:', token);
      await registerFCMToken(token);
    });

    // 4. Foreground Message Listener
    const unsubscribeOnMessage = messaging().onMessage(async (remoteMessage) => {
      console.log('[Notifications] Foreground message received:', remoteMessage.messageId);
      
      // Explicitly dismiss any notification that might have been shown by the system
      if (Platform.OS === 'android') {
        Notifications.dismissAllNotificationsAsync().catch(() => {});
      }

      // Emit event to update unread count and animate bell
      notificationEventEmitter.emit('received', remoteMessage);

      // Using the app's primary theme through the 'info' type in ToastContext
      showToast({
        type: 'info',
        title: remoteMessage.notification?.title || 'Nueva notificación',
        message: remoteMessage.notification?.body || '',
        onPress: () => {
          const { category, metadata } = remoteMessage.data || {};
          if (category && metadata) {
            const notificationId = remoteMessage.data?._id || remoteMessage.data?.notificationId;
            handleNotificationNavigation(category as NotificationCategory, metadata as string, notificationId as string);
          } else {
            router.push('/notifications');
          }
        }
      });
    });

    // 5. Notification opened listener (from background state)
    const unsubscribeOnNotificationOpened = messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('[Notifications] App opened from background state:', remoteMessage);
      const { category, metadata } = remoteMessage.data || {};
      if (category && metadata) {
        const notificationId = remoteMessage.data?._id || remoteMessage.data?.notificationId;
        handleNotificationNavigation(category as NotificationCategory, metadata as string, notificationId as string);
      }
    });

    // 6. Explicitly dismiss any notification received via expo-notifications in foreground
    const unsubscribeNotificationReceived = Notifications.addNotificationReceivedListener((notification) => {
      Notifications.dismissNotificationAsync(notification.request.identifier).catch(() => {});
    });

    handleInitialNotification();

    return () => {
      unsubscribeTokenRefresh();
      unsubscribeOnMessage();
      unsubscribeOnNotificationOpened();
      unsubscribeNotificationReceived.remove();
    };
  }, [isAuthenticated, user, handleNotificationNavigation, handleInitialNotification, showAlert, showToast, router]);

  return null;
};

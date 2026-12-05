import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import {
  getMessaging,
  subscribeToTopic,
  unsubscribeFromTopic,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
} from '@react-native-firebase/messaging';

const { NotificationModule } = NativeModules;
const messaging = getMessaging();

export const userTopic = uid => `user_${uid}`;

export const initMessaging = async uid => {
  try {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      if (result !== PermissionsAndroid.RESULTS.GRANTED) return false;
    }
    await subscribeToTopic(messaging, userTopic(uid));
    return true;
  } catch (error) {
    console.log('Init messaging error:', error);
    return false;
  }
};

export const unsubscribeUser = uid =>
  unsubscribeFromTopic(messaging, userTopic(uid)).catch(() => {});

export const registerNotificationHandlers = (onTap, onForegroundReminder) => {
  const unsubscribeForeground = onMessage(messaging, async remoteMessage => {
    if (remoteMessage.data?.type === 'reminder') {
      onForegroundReminder?.(remoteMessage); // hiện Alert Snooze/Dismiss
      return;
    }
    const title = remoteMessage.notification?.title || 'New Note Added';
    const body = remoteMessage.notification?.body || 'A new note was created';
    NotificationModule?.displayNotification(title, body);
  });

  const unsubscribeOpened = onNotificationOpenedApp(messaging, m => onTap?.(m));

  getInitialNotification(messaging).then(m => {
    if (m) onTap?.(m);
  });

  return () => {
    unsubscribeForeground();
    unsubscribeOpened();
  };
};

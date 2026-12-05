import React, { useEffect, useState } from 'react';
import { Alert, ActivityIndicator, View } from 'react-native';
import { createNavigationContainerRef } from '@react-navigation/native';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';

import AppNavigator from './navigation/AppNavigator';
import {
  initMessaging,
  registerNotificationHandlers,
} from './services/messagingService';
import { getNote, snoozeReminder } from './services/firestoreService';

type RootStackParamList = {
  Login: undefined;
  Notes: undefined;
  EditNote: { note?: any } | undefined;
};

const navigationRef = createNavigationContainerRef<RootStackParamList>();

// Hộp thoại Dismiss / Snooze / Open cho reminder
const showReminderPrompt = (remoteMessage: any) => {
  const noteId = remoteMessage?.data?.noteId;
  const title = remoteMessage?.notification?.title || 'Reminder';
  const body = remoteMessage?.notification?.body || '';

  Alert.alert(title, body, [
    { text: 'Dismiss', style: 'cancel' },
    {
      text: 'Snooze 5 min',
      onPress: () => noteId && snoozeReminder(noteId, 5),
    },
    {
      text: 'Open',
      onPress: async () => {
        const note = noteId ? await getNote(noteId) : null;
        if (note && navigationRef.isReady())
          navigationRef.navigate('EditNote', { note });
      },
    },
  ]);
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(getAuth(), u => {
      setUser(u);
      setInitializing(false);
    });
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    initMessaging(uid);

    return registerNotificationHandlers((remoteMessage: any) => {
      if (remoteMessage?.data?.type === 'reminder') {
        showReminderPrompt(remoteMessage); // bấm vào notification
      } else if (navigationRef.isReady()) {
        navigationRef.navigate('Notes');
      }
    }, showReminderPrompt); // reminder khi app đang mở
  }, [uid]);

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#E95464" />
      </View>
    );
  }

  return <AppNavigator navigationRef={navigationRef} user={user} />;
}

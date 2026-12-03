import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { AppState, View } from 'react-native';
import {
  useFonts,
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Caveat_500Medium, Caveat_700Bold } from '@expo-google-fonts/caveat';
import { migrateDbIfNeeded } from '@/db/migrate';
import { rescheduleAll } from '@/lib/reminders';
import { colors } from '@/theme';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Keeps scheduled reminders (especially upcoming events) fresh whenever Ma opens. */
function ReminderSync() {
  const db = useSQLiteContext();
  useEffect(() => {
    rescheduleAll(db).catch(() => {});
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') rescheduleAll(db).catch(() => {});
    });
    return () => sub.remove();
  }, [db]);
  return null;
}

export default function RootLayout() {
  const [loaded] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Caveat_500Medium,
    Caveat_700Bold,
  });

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.ivory }} />;

  return (
    <SQLiteProvider databaseName="ma.db" onInit={migrateDbIfNeeded}>
      <StatusBar style="dark" />
      <ReminderSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ivory } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack>
    </SQLiteProvider>
  );
}

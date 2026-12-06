import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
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
import { KindNoteProvider } from '@/components/KindNote';
import { LaunchIntro } from '@/components/LaunchIntro';
import { migrateDbIfNeeded } from '@/db/migrate';
import { rescheduleAll } from '@/lib/reminders';
import { colors, fonts } from '@/theme';

// Keep the splash up until fonts are ready, then fade it away gently.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 500, fade: true });

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Keeps scheduled reminders (especially upcoming events) fresh whenever the app opens. */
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

/** The native iOS navigation bar: large serif title, swipe back, no hairline. */
const nativeHeader = {
  headerShown: true,
  headerLargeTitle: true,
  headerStyle: { backgroundColor: colors.ivory },
  headerLargeTitleStyle: { fontFamily: fonts.serif, color: colors.charcoal },
  headerTitleStyle: { fontFamily: fonts.sansSemi, color: colors.charcoal },
  headerTintColor: colors.forest,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal' as const,
};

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

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.ivory }} />;

  return (
    <SQLiteProvider databaseName="ma.db" onInit={migrateDbIfNeeded}>
      <KindNoteProvider>
      <StatusBar style="dark" />
      <ReminderSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ivory } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="calendar" options={{ ...nativeHeader, title: 'Calendar' }} />
        <Stack.Screen name="journey" options={{ ...nativeHeader, title: 'Your Journey' }} />
        <Stack.Screen name="settings" options={{ ...nativeHeader, title: 'Settings' }} />
        <Stack.Screen name="letter/[id]" options={{ ...nativeHeader, headerLargeTitle: false, title: '' }} />
      </Stack>
      <LaunchIntro />
      </KindNoteProvider>
    </SQLiteProvider>
  );
}

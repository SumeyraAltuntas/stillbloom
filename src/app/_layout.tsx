import { useEffect } from 'react';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { AppState, Pressable, Text, View } from 'react-native';
import {
  useFonts,
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Caveat_500Medium, Caveat_700Bold } from '@expo-google-fonts/caveat';
import { AppLock } from '@/components/AppLock';
import { KindNoteProvider } from '@/components/KindNote';
import { LaunchIntro } from '@/components/LaunchIntro';
import { migrateDbIfNeeded } from '@/db/migrate';
import { finishPendingCleanup } from '@/lib/cleanup';
import { rescheduleAll } from '@/lib/reminders';
import { colors, fonts, usePalette, type Palette } from '@/theme';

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
    // Finish anything an interrupted erase left behind, then schedule reminders.
    finishPendingCleanup(db)
      .catch(() => {})
      .finally(() => rescheduleAll(db).catch(() => {}));
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') rescheduleAll(db).catch(() => {});
    });
    return () => sub.remove();
  }, [db]);
  return null;
}

/** The native iOS navigation bar: large serif title, swipe back, no hairline. */
const nativeHeader = (pal: Palette) => ({
  headerShown: true,
  headerLargeTitle: true,
  headerStyle: { backgroundColor: pal.ivory },
  headerLargeTitleStyle: { fontFamily: fonts.serif, color: pal.charcoal },
  headerTitleStyle: { fontFamily: fonts.sansSemi, color: pal.charcoal },
  headerTintColor: pal.forest,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal' as const,
});

export default function RootLayout() {
  const pal = usePalette();
  const header = nativeHeader(pal);
  const [fontsLoaded, fontError] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Caveat_500Medium,
    Caveat_700Bold,
  });

  // If the fonts can't load, carry on with the system font rather than waiting forever.
  const ready = fontsLoaded || fontError != null;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.ivory }} />;

  return (
    <SQLiteProvider databaseName="ma.db" onInit={migrateDbIfNeeded}>
      <KindNoteProvider>
      <StatusBar style="auto" />
      <ReminderSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: pal.ivory } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="calendar" options={{ ...header, title: 'Calendar' }} />
        <Stack.Screen name="journey" options={{ ...header, title: 'Your Journey' }} />
        <Stack.Screen name="settings" options={{ ...header, title: 'Settings' }} />
        <Stack.Screen name="letter/[id]" options={{ ...header, headerLargeTitle: false, title: '' }} />
      </Stack>
      <LaunchIntro />
      <AppLock />
      </KindNoteProvider>
    </SQLiteProvider>
  );
}

/**
 * Shown if something unexpected breaks while drawing a screen, instead of closing the app.
 * Uses plain system text on purpose, so it works even if fonts or the database are the problem.
 */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory, justifyContent: 'center', padding: 32, gap: 12 }}>
      <Text style={{ fontSize: 26, color: colors.charcoal, fontWeight: '500' }}>Something went wrong.</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: colors.charcoal }}>
        Your entries are safe on this phone. Please try again.
      </Text>
      <Pressable
        onPress={retry}
        accessibilityRole="button"
        style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: colors.forest, borderRadius: 999, paddingHorizontal: 24, minHeight: 46, justifyContent: 'center' }}
      >
        <Text style={{ color: colors.ivory, fontSize: 16, fontWeight: '500' }}>Try again</Text>
      </Pressable>
    </View>
  );
}

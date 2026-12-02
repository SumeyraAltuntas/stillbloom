import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { CareIcon, HomeIcon, JoyIcon, LetterIcon, RitualIcon } from '@/components/icons';
import { colors, fonts } from '@/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.ivory,
          borderTopColor: colors.line,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 0.3 },
        sceneStyle: { backgroundColor: colors.ivory },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <HomeIcon color={color as string} /> }} />
      <Tabs.Screen name="rituals" options={{ title: 'Rituals', tabBarIcon: ({ color }) => <RitualIcon color={color as string} /> }} />
      <Tabs.Screen name="joy" options={{ title: 'Joy Edit', tabBarIcon: ({ color }) => <JoyIcon color={color as string} /> }} />
      <Tabs.Screen name="letters" options={{ title: 'Letters', tabBarIcon: ({ color }) => <LetterIcon color={color as string} /> }} />
      <Tabs.Screen name="care" options={{ title: 'Care', tabBarIcon: ({ color }) => <CareIcon color={color as string} /> }} />
    </Tabs>
  );
}

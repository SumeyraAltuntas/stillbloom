import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { Link, Redirect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, Screen, Txt } from '@/components/ui';
import { CalendarIcon, SlidersIcon, SparkleIcon, SunPosition } from '@/components/icons';
import { BreathingWelcome } from '@/components/BreathingWelcome';
import { MoodPicker } from '@/components/MoodPicker';
import { Wordmark } from '@/components/Wordmark';
import { useLoad } from '@/lib/useLoad';
import { littleLuxuries, moodReplies } from '@/content/messages';
import { dayOfYear, greeting, longDate } from '@/lib/dates';
import { loadHome, setMood } from '@/db/home';
import { colors, fonts, radius, space } from '@/theme';

const AWAY_MS = 60 * 60 * 1000;
// Session memory: welcome once per launch, and again after an hour away.
let lastWelcomeAt = 0;

export default function Home() {
  const { db, data, error, reload } = useLoad(loadHome);
  const [ideaOffset, setIdeaOffset] = useState(0);
  const [welcoming, setWelcoming] = useState(() => Date.now() - lastWelcomeAt > AWAY_MS);

  useEffect(() => {
    let backgroundAt = 0;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundAt = Date.now();
      if (state === 'active' && backgroundAt) {
        if (Date.now() - backgroundAt >= AWAY_MS) setWelcoming(true);
        backgroundAt = 0;
      }
    });
    return () => sub.remove();
  }, []);

  if (error) {
    return (
      <Screen>
        <Txt variant="title">Something went wrong.</Txt>
        <Txt variant="body">We could not open your saved data: {error}</Txt>
        <Button title="Try again" onPress={reload} />
      </Screen>
    );
  }
  if (!data) return <Screen>{null}</Screen>;
  if (!data.name) return <Redirect href="/welcome" />;

  const littleJoy = littleLuxuries[(dayOfYear() + ideaOffset) % littleLuxuries.length];

  async function onMood(v: number) {
    Haptics.selectionAsync();
    await setMood(db, v);
    reload();
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={styles.brandRow}>
          <Wordmark size={28} />
          <View style={styles.shortcuts}>
            <IconLink href="/calendar" label="Calendar"><CalendarIcon /></IconLink>
            <IconLink href="/journey" label="Journey"><SparkleIcon /></IconLink>
            <IconLink href="/settings" label="Settings"><SlidersIcon /></IconLink>
          </View>
        </View>

        <View style={styles.prompt}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <SunPosition />
            <Txt variant="label">{longDate()}</Txt>
          </View>
          <Txt variant="display" accessibilityRole="header">
            {greeting()},{' '}
            <Txt variant="display" style={styles.name}>{data.name}</Txt>
          </Txt>
          <Txt variant="quote">How’s life feeling today?</Txt>
        </View>
        <MoodPicker value={data.mood} onChange={onMood} />
        {data.mood != null && (
          <Txt variant="quote" accessibilityLiveRegion="polite" style={styles.reply}>
            {moodReplies[data.mood]}
          </Txt>
        )}
        {data.comfortLetter && (
          <Link href={{ pathname: '/letter/[id]', params: { id: data.comfortLetter.id } }} asChild>
            <Pressable accessibilityRole="link" style={styles.letter}>
              <Txt variant="caption" style={styles.link}>Read a letter</Txt>
            </Pressable>
          </Link>
        )}

        <View style={styles.note}>
          <View style={styles.noteHead}>
            <SparkleIcon color={colors.terracotta} size={18} />
            <Txt variant="label" style={{ color: colors.terracotta }}>A little joy for today</Txt>
          </View>
          <Txt variant="title" accessibilityLiveRegion="polite">{littleJoy}</Txt>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.selectionAsync();
              setIdeaOffset((offset) => (offset + 1) % littleLuxuries.length);
            }}
            style={({ pressed }) => [styles.pill, pressed && { opacity: 0.7 }]}
          >
            <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansMedium }}>Try another idea</Txt>
          </Pressable>
        </View>
      </Screen>

      {welcoming && (
        <BreathingWelcome
          name={data.name}
          onDone={() => {
            lastWelcomeAt = Date.now();
            setWelcoming(false);
          }}
        />
      )}

    </View>
  );
}

function IconLink({ href, label, children }: { href: '/calendar' | '/journey' | '/settings'; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}>
        {children}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    paddingBottom: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  shortcuts: { flexDirection: 'row' },
  prompt: { marginTop: space.xl, gap: space.sm },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  reply: { color: colors.forest },
  name: { fontFamily: fonts.serifItalic, color: colors.terracotta },
  noteHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: {
    alignSelf: 'flex-start',
    marginTop: space.xs,
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
  },
  note: { backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  letter: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { color: colors.forest, fontFamily: fonts.sansMedium },
});

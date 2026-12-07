import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { Link, Redirect, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, LoadFailed, Screen, TextLink, Txt } from '@/components/ui';
import { CalendarIcon, SlidersIcon, SparkleIcon, SunPosition } from '@/components/icons';
import { BreathingWelcome } from '@/components/BreathingWelcome';
import { GlowHalo } from '@/components/GlowHalo';
import { MoodPicker } from '@/components/MoodPicker';
import { useLoad } from '@/lib/useLoad';
import { littleLuxuries, moodReplies } from '@/content/messages';
import { dayOfYear, greeting, longDate, dayKey } from '@/lib/dates';
import { loadHome, setMood, setSetting } from '@/db/home';
import { colors, fonts, radius, space } from '@/theme';

const AWAY_MS = 60 * 60 * 1000;
// Session memory: welcome once per launch, and again after an hour away.
let lastWelcomeAt = 0;

export default function Home() {
  const { data, error, reload, act } = useLoad(loadHome);
  const [ideaOffset, setIdeaOffset] = useState(0);
  const [welcoming, setWelcoming] = useState(() => Date.now() - lastWelcomeAt > AWAY_MS);
  const [pausing, setPausing] = useState(false);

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

  if (error) return <LoadFailed what="your saved data" onRetry={reload} />;
  if (!data) return <Screen>{null}</Screen>;
  if (!data.onboarded) return <Redirect href="/welcome" />;

  const littleJoy = littleLuxuries[(dayOfYear() + ideaOffset) % littleLuxuries.length];

  async function onMood(v: number) {
    Haptics.selectionAsync();
    await act((db) => setMood(db, v));
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={styles.prompt}>
          {/* A little sun behind the greeting; tap it for a breath. */}
          <View style={styles.halo}>
            <GlowHalo size={180} onPress={() => setPausing(true)} />
          </View>
          <View style={styles.topRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 }}>
              <SunPosition />
              <Txt variant="label">{longDate()}</Txt>
            </View>
            <View style={styles.shortcuts}>
              <IconLink href="/calendar" label="Calendar"><CalendarIcon /></IconLink>
              <IconLink href="/journey" label="Journey"><SparkleIcon /></IconLink>
              <IconLink href="/settings" label="Settings"><SlidersIcon /></IconLink>
            </View>
          </View>
          <Txt variant="display" accessibilityRole="header">
            {data.name ? (
              <>
                {greeting()},{' '}
                <Txt variant="display" style={styles.name}>{data.name}</Txt>
              </>
            ) : (
              `${greeting()}.`
            )}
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

        {data.offerSupport && (
          <View style={styles.support} accessibilityRole="summary">
            <Txt variant="label" style={{ color: colors.forest }}>A gentle check-in</Txt>
            <Txt variant="title">You’ve been carrying a lot lately.</Txt>
            <Txt variant="body">
              You don’t have to hold it all alone. Reach out to one of your people, or take a few quiet minutes just for you.
            </Txt>
            <View style={styles.supportActions}>
              <Button title="See my people" small onPress={() => router.navigate({ pathname: '/care', params: { tab: 'support' } })} />
              <Button title="Take a break" small kind="secondary" onPress={() => router.navigate({ pathname: '/care', params: { tab: 'me' } })} />
            </View>
            <TextLink label="Not today" onPress={() => act((db) => setSetting(db, 'support_hidden_on', dayKey()))} style={{ alignSelf: 'flex-start' }} />
          </View>
        )}

        <View style={styles.note}>
          <View style={styles.noteHead}>
            <SparkleIcon color={colors.terracotta} size={18} />
            <Txt variant="label" style={{ color: colors.terracottaText }}>A little joy for today</Txt>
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
            <Txt variant="link">Try another idea</Txt>
          </Pressable>
        </View>
      </Screen>

      {pausing && <BreathingWelcome name={data.name} mode="pause" onDone={() => setPausing(false)} />}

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
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  shortcuts: { flexDirection: 'row' },
  prompt: { gap: space.sm },
  // Partly off the right edge, behind the greeting, like a sun just above the horizon.
  halo: { position: 'absolute', right: -space.page - 60, top: 4 },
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
  support: { backgroundColor: colors.sageSoft, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  supportActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  note: { backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  letter: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { color: colors.forest, fontFamily: fonts.sansMedium },
});

import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Link, Redirect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, Screen, SectionLabel, Txt } from '@/components/ui';
import { Sprig } from '@/components/icons';
import { Plant } from '@/components/Plant';
import { MoodPicker } from '@/components/MoodPicker';
import { EveryoneFirstSheet } from '@/components/EveryoneFirstSheet';
import { KindNote, pickKindWord } from '@/components/KindNote';
import { Paper } from '@/components/scrapbook';
import { useLoad } from '@/lib/useLoad';
import { currentPeriod, dayKey, dayOfYear, eventWhen, greeting, longDate, shortWeekday } from '@/lib/dates';
import { dailyMessages, gentleReminder, moodReplies, moods } from '@/content/messages';
import { loadHome, logEveryoneFirst, planJoy, setMood, toggleRitual, type DaySummary, type RitualToday } from '@/db/home';
import { colors, fonts, radius, space } from '@/theme';

const kindLabel: Record<string, string> = {
  personal: 'Personal',
  selfcare: 'Self-care',
  joy: 'Joy',
  caregiving: 'Caregiving',
  rest: 'Rest',
  important: 'Important',
};
const kindColor: Record<string, string> = {
  personal: colors.taupe,
  selfcare: colors.sage,
  joy: colors.terracotta,
  caregiving: colors.forest,
  rest: colors.lavender,
  important: colors.rose,
};
const periodLabel = { morning: 'This morning', afternoon: 'This afternoon', evening: 'This evening' };

export default function Home() {
  const joyAvoid = useRef<number | undefined>(undefined);
  const { db, data, error, reload } = useLoad((db) => loadHome(db, joyAvoid.current));
  const [sheet, setSheet] = useState(false);
  const [plannedNote, setPlannedNote] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const clearKind = useCallback(() => setKind(null), []);

  if (error) {
    return (
      <Screen>
        <Txt variant="title">Something went quiet.</Txt>
        <Txt variant="body">We could not open your saved data: {error}</Txt>
        <Button title="Try again" onPress={reload} />
      </Screen>
    );
  }
  if (!data) return <Screen><Txt variant="hand" style={{ marginTop: 40 }}>Gathering your day…</Txt></Screen>;
  if (!data.name) return <Redirect href="/welcome" />;

  const done = data.rituals.filter((r) => r.done).length;
  const total = data.rituals.length;
  const period = currentPeriod();
  const nowRituals = data.rituals.filter((r) => r.period === period);
  const message = dailyMessages[dayOfYear() % dailyMessages.length];

  async function onMood(v: number) {
    Haptics.selectionAsync();
    await setMood(db, v);
    reload();
  }
  async function onToggle(r: RitualToday) {
    const completing = !r.done;
    Haptics.impactAsync(completing ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    await toggleRitual(db, r.id, completing);
    if (completing) {
      const nowAll = done + 1 === total;
      setKind(nowAll ? 'Every ritual done. Your plant is in full bloom.' : pickKindWord(kind));
      if (nowAll) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    reload();
  }
  async function onPlanJoy(id: number, title: string) {
    await planJoy(db, id);
    setPlannedNote(`“${title}” is pinned to your plans.`);
    joyAvoid.current = id;
    reload();
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {/* Greeting */}
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="label">{longDate()}</Txt>
            <Txt variant="display" accessibilityRole="header" style={{ marginTop: 6 }}>{greeting()},</Txt>
            <Txt style={styles.name}>{data.name}</Txt>
          </View>
          <View style={styles.kanjiStamp}>
            <Txt style={styles.kanji} accessibilityElementsHidden importantForAccessibility="no">間</Txt>
          </View>
        </View>

        {/* Daily message */}
        <Paper tone="butter">
          <Txt variant="label" style={{ color: colors.terracotta }}>Note for today</Txt>
          <Txt variant="quote" style={{ marginTop: 8 }}>“{message}”</Txt>
        </Paper>

        {/* Mood */}
        <Paper tone="cream">
          <SectionLabel>How are you, honestly?</SectionLabel>
          <MoodPicker value={data.mood} onChange={onMood} />
          {data.mood != null && (
            <Txt variant="hand" style={{ marginTop: space.lg, color: colors.forest }} accessibilityLiveRegion="polite">
              {moodReplies[data.mood]}
            </Txt>
          )}
        </Paper>

        {/* Plant + rituals */}
        <Paper tone="sage">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Plant done={done} total={total} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="heading">Today’s care</Txt>
              <Txt variant="hand" style={{ fontSize: 20 }}>
                {done === 0
                  ? 'A little sprout, waiting for you.'
                  : done === total
                    ? 'In full bloom. Beautifully cared for.'
                    : `${done} of ${total}. Growing nicely.`}
              </Txt>
            </View>
          </View>
          <View style={{ marginTop: space.md }}>
            <Txt variant="label" style={{ marginBottom: 2 }}>{periodLabel[period]}</Txt>
            {nowRituals.map((r) => (
              <RitualRow key={r.id} r={r} onPress={() => onToggle(r)} />
            ))}
            {nowRituals.length === 0 && <Txt variant="caption">Nothing planned for now. Enjoy the space.</Txt>}
          </View>
          <Link href="/rituals" asChild>
            <Pressable accessibilityRole="link" hitSlop={8} style={{ marginTop: space.sm }}>
              <Txt variant="caption" style={styles.link}>All rituals →</Txt>
            </Pressable>
          </Link>
        </Paper>

        {/* Today + next */}
        <View>
          <SectionLabel>Today & ahead</SectionLabel>
          <Paper tone="paper">
            <View style={{ gap: space.md }}>
              {data.todayEvents.length === 0 ? (
                <Txt variant="hand" style={{ fontSize: 20 }}>A clear page today.</Txt>
              ) : (
                data.todayEvents.map((e) => <EventLine key={e.id} title={e.title} kind={e.kind} when={eventWhen(e.start_at)} />)
              )}
              {data.nextEvent && !data.todayEvents.some((e) => e.id === data.nextEvent!.id) && (
                <>
                  <View style={styles.hair} />
                  <Txt variant="label">Next for you</Txt>
                  <EventLine title={data.nextEvent.title} kind={data.nextEvent.kind} when={eventWhen(data.nextEvent.start_at)} />
                </>
              )}
            </View>
          </Paper>
        </View>

        {/* Featured joy */}
        {(data.joy || plannedNote) && (
          <Paper tone="blush">
            <SectionLabel>A little joy</SectionLabel>
            {data.joy && (
              <>
                <Txt variant="label" style={{ color: colors.terracotta, marginBottom: 4 }}>{data.joy.category}</Txt>
                <Txt variant="title">{data.joy.title}</Txt>
                <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg, flexWrap: 'wrap' }}>
                  <Button title="Plan it" small onPress={() => onPlanJoy(data.joy!.id, data.joy!.title)} />
                  <Button
                    title="Another idea"
                    small
                    kind="secondary"
                    onPress={() => {
                      joyAvoid.current = data.joy!.id;
                      setPlannedNote(null);
                      reload();
                    }}
                  />
                </View>
              </>
            )}
            {plannedNote && <Txt variant="hand" style={{ marginTop: space.md, color: colors.forest }}>{plannedNote}</Txt>}
          </Paper>
        )}

        {/* Caregiver quick access */}
        <View style={styles.careCard}>
          <Txt variant="label" style={{ color: colors.sageSoft }}>Care & Balance</Txt>
          <Txt variant="title" style={{ color: colors.ivory, marginTop: 6 }}>
            Caring for someone? Keep a little care for you.
          </Txt>
          <View style={{ gap: space.md, marginTop: space.lg }}>
            <Pressable
              onPress={() => setSheet(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.everyone, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
            >
              <Txt variant="button" style={{ color: colors.forest }}>I’ve been putting everyone else first</Txt>
            </Pressable>
            <Link href="/care" asChild>
              <Pressable accessibilityRole="link" hitSlop={8}>
                <Txt variant="caption" style={[styles.link, { color: colors.sageSoft }]}>Open Care & Balance →</Txt>
              </Pressable>
            </Link>
          </View>
        </View>

        {/* Week */}
        <View>
          <SectionLabel>Your week</SectionLabel>
          <Paper tone="paper">
            <WeekStrip week={data.week} />
            <Txt variant="hand" style={{ marginTop: space.md, fontSize: 19 }}>
              Every bit of care counts. Nothing to catch up on.
            </Txt>
          </Paper>
        </View>

        {/* Gentle reminder */}
        <View style={styles.footer}>
          <Sprig size={44} />
          <Txt variant="quote" style={{ textAlign: 'center', fontSize: 20 }}>{gentleReminder}</Txt>
        </View>
      </Screen>

      <KindNote text={kind} onDone={clearKind} />

      <EveryoneFirstSheet
        visible={sheet}
        onClose={async (res) => {
          setSheet(false);
          if (res) await logEveryoneFirst(db, res.action, res.accepted);
        }}
      />
    </View>
  );
}

function RitualRow({ r, onPress }: { r: RitualToday; onPress: () => void }) {
  const done = !!r.done;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: done }}
      accessibilityLabel={r.title}
      style={({ pressed }) => [styles.ritual, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.radio, done && styles.radioOn]}>{done && <View style={styles.radioDot} />}</View>
      <Txt variant="body" style={[{ flex: 1 }, done && { color: colors.muted }]}>{r.title}</Txt>
    </Pressable>
  );
}

function EventLine({ title, kind, when }: { title: string; kind: string; when: string }) {
  return (
    <View
      style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}
      accessible
      accessibilityLabel={`${title}, ${kindLabel[kind] ?? kind}, ${when}`}
    >
      <View style={[styles.kindTag, { backgroundColor: kindColor[kind] ?? colors.taupe }]} />
      <View style={{ flex: 1 }}>
        <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{title}</Txt>
        <Txt variant="caption">{when} · {kindLabel[kind] ?? kind}</Txt>
      </View>
    </View>
  );
}

function WeekStrip({ week }: { week: DaySummary[] }) {
  const today = dayKey();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {week.map((d) => {
        const pct = d.total ? d.done / d.total : 0;
        const isToday = d.day === today;
        const mood = moods.find((m) => m.value === d.mood);
        return (
          <View
            key={d.day}
            style={{ alignItems: 'center', gap: 6, flex: 1 }}
            accessible
            accessibilityLabel={`${d.date.toLocaleDateString(undefined, { weekday: 'long' })}: ${d.done} rituals${mood ? `, felt ${mood.label.toLowerCase()}` : ''}`}
          >
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { height: `${Math.max(pct * 100, d.done ? 12 : 0)}%` }]} />
            </View>
            <View style={[styles.moodDot, mood ? { backgroundColor: mood.color } : null]} />
            <Txt
              style={[
                { fontFamily: fonts.hand, fontSize: 18, lineHeight: 20, color: colors.muted },
                isToday && { color: colors.terracotta, fontFamily: fonts.handBold },
              ]}
            >
              {shortWeekday(d.date)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', marginTop: space.sm },
  name: { fontFamily: fonts.handBold, fontSize: 40, lineHeight: 44, color: colors.terracotta, marginTop: -2 },
  kanjiStamp: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kanji: { fontSize: 24, color: colors.terracotta },
  ritual: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, minHeight: 44 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  radioOn: { borderColor: colors.forest },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.forest },
  link: { color: colors.forest, textDecorationLine: 'underline' },
  hair: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  kindTag: { width: 4, height: 32, borderRadius: 2 },
  careCard: {
    backgroundColor: colors.forest,
    borderRadius: radius.lg,
    padding: space.xl - 4,
  },
  everyone: {
    backgroundColor: colors.ivory,
    borderRadius: radius.pill,
    paddingVertical: 14,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  barTrack: { width: 10, height: 56, borderRadius: 5, backgroundColor: colors.cream, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: colors.sage, borderRadius: 5 },
  moodDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  footer: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
});

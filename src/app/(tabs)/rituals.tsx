import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Button, Screen, SectionLabel, Txt } from '@/components/ui';
import { ChevronIcon, GlassIcon } from '@/components/icons';
import { Paper } from '@/components/scrapbook';
import { Plant } from '@/components/Plant';
import { MoodPicker } from '@/components/MoodPicker';
import { KindNote, pickKindWord } from '@/components/KindNote';
import { RitualRow, WeekStrip } from '@/components/rituals';
import { RitualSheet, type RitualDraft } from '@/components/RitualSheet';
import { useLoad } from '@/lib/useLoad';
import { longDate } from '@/lib/dates';
import { moodReplies } from '@/content/messages';
import { categories, categoryOf, periods, WATER_GOAL, type CategoryKey, type Period } from '@/content/rituals';
import { toggleRitual, type RitualToday } from '@/db/home';
import {
  addRitual,
  loadRituals,
  moveRitual,
  removeRitual,
  saveMoodNote,
  setSleep,
  setWater,
  updateRitual,
} from '@/db/rituals';
import { colors, fonts, radius, space } from '@/theme';

export default function Rituals() {
  const { db, data, error, reload } = useLoad(loadRituals);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<RitualDraft | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const clearKind = useCallback(() => setKind(null), []);
  const [note, setNote] = useState<string | null>(null); // null = not edited yet, use saved note
  const [noteSaved, setNoteSaved] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  if (error) {
    return (
      <Screen>
        <Txt variant="title">Something went quiet.</Txt>
        <Txt variant="body">We could not open your rituals: {error}</Txt>
        <Button title="Try again" onPress={reload} />
      </Screen>
    );
  }
  if (!data) return <Screen><Txt variant="hand" style={{ marginTop: 40 }}>Gathering your rituals…</Txt></Screen>;

  const done = data.rituals.filter((r) => r.done).length;
  const total = data.rituals.length;
  const noteValue = note ?? data.moodNote;

  async function onToggle(r: RitualToday) {
    const completing = !r.done;
    Haptics.impactAsync(completing ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    await toggleRitual(db, r.id, completing);
    if (completing) {
      const all = done + 1 === total;
      setKind(all ? 'Every ritual done. Your plant is in full bloom.' : pickKindWord(kind));
      if (all) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    reload();
  }

  async function onWater(glasses: number) {
    Haptics.selectionAsync();
    await setWater(db, glasses);
    if (glasses === WATER_GOAL && data!.water < WATER_GOAL) setKind('Eight glasses. Beautifully hydrated.');
    reload();
  }

  async function onSleep(delta: number) {
    Haptics.selectionAsync();
    const current = data!.sleepHours ?? 7;
    await setSleep(db, data!.sleepHours == null ? 7 : current + delta);
    reload();
  }

  async function onMood(v: number) {
    Haptics.selectionAsync();
    await saveMoodNote(db, v, noteValue);
    setNoteError(null);
    reload();
  }

  async function onSaveNote() {
    if (data!.mood == null) {
      setNoteError('Choose how you feel first, then your note will be saved with it.');
      return;
    }
    if (noteValue.length > 2000) {
      setNoteError('That is a lovely long note. Letters to Self is a better home for anything over 2,000 characters.');
      return;
    }
    await saveMoodNote(db, data!.mood, noteValue);
    setNote(null);
    setNoteSaved(true);
    setNoteError(null);
    reload();
  }

  async function onSaveDraft(d: RitualDraft) {
    if (d.id != null) await updateRitual(db, d.id, d.title, d.period, d.category);
    else await addRitual(db, d.title, d.period, d.category);
    setDraft(null);
    reload();
  }

  async function onDelete(id: number) {
    await removeRitual(db, id);
    setDraft(null);
    reload();
  }

  async function onMove(list: RitualToday[], id: number, dir: -1 | 1) {
    Haptics.selectionAsync();
    await moveRitual(db, list, id, dir);
    reload();
  }

  const balance = categories
    .map((c) => {
      const inCat = data.rituals.filter((r) => r.category === c.key);
      return { ...c, total: inCat.length, done: inCat.filter((r) => r.done).length };
    })
    .filter((c) => c.total > 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt variant="label">{longDate()}</Txt>
            <Txt variant="display" accessibilityRole="header">Daily Rituals</Txt>
          </View>
          <Pressable
            onPress={() => setEditing((e) => !e)}
            accessibilityRole="button"
            accessibilityLabel={editing ? 'Done editing' : 'Edit rituals'}
            style={({ pressed }) => [styles.editBtn, editing && { backgroundColor: colors.forest }, pressed && { opacity: 0.7 }]}
            hitSlop={6}
          >
            <Txt variant="caption" style={{ color: editing ? colors.ivory : colors.forest, fontFamily: fonts.sansMedium }}>
              {editing ? 'Done' : 'Edit'}
            </Txt>
          </Pressable>
        </View>

        {/* Today's balance */}
        <Paper tone="sage">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Plant done={done} total={total} size={84} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="heading">{done} of {total} today</Txt>
              <Txt variant="hand" style={{ fontSize: 19 }}>
                {done === 0 ? 'Start anywhere. Even one counts.' : done === total ? 'All done. Rest easy.' : 'Each one is a small kindness.'}
              </Txt>
            </View>
          </View>
          <View style={styles.balance}>
            {balance.map((c) => (
              <View key={c.key} style={styles.balanceChip} accessible accessibilityLabel={`${c.label}: ${c.done} of ${c.total}`}>
                <View style={[styles.dot, { backgroundColor: c.color }]} />
                <Txt variant="caption" style={{ color: colors.charcoal }}>{c.label}</Txt>
                <Txt variant="caption">{c.done}/{c.total}</Txt>
              </View>
            ))}
          </View>
        </Paper>

        {/* Ritual periods */}
        {periods.map((p) => {
          const list = data.rituals.filter((r) => r.period === p.key);
          return (
            <View key={p.key}>
              <View style={styles.periodHead}>
                <Txt variant="heading" accessibilityRole="header">{p.label}</Txt>
                <Txt variant="hand" style={{ fontSize: 18, color: colors.muted }}>{p.hint}</Txt>
              </View>
              <Paper tone="paper" style={{ paddingVertical: space.sm }}>
                {list.length === 0 && (
                  <Txt variant="caption" style={{ paddingVertical: space.md }}>Nothing here yet. Leave it open, or add something gentle.</Txt>
                )}
                {list.map((r, i) =>
                  editing ? (
                    <EditRow
                      key={r.id}
                      r={r}
                      first={i === 0}
                      last={i === list.length - 1}
                      onEdit={() => setDraft({ id: r.id, title: r.title, period: r.period as Period, category: r.category as CategoryKey })}
                      onUp={() => onMove(list, r.id, -1)}
                      onDown={() => onMove(list, r.id, 1)}
                    />
                  ) : (
                    <RitualRow key={r.id} r={r} onPress={() => onToggle(r)} showCategory />
                  ),
                )}
                <Pressable
                  onPress={() => setDraft({ title: '', period: p.key, category: 'personal' })}
                  accessibilityRole="button"
                  accessibilityLabel={`Add a ${p.label.toLowerCase()} ritual`}
                  style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.6 }]}
                >
                  <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansMedium }}>+  Add a ritual</Txt>
                </Pressable>
              </Paper>
            </View>
          );
        })}

        {/* Water */}
        <View>
          <SectionLabel>Water</SectionLabel>
          <Paper tone="paper">
            <View style={styles.glasses} accessibilityRole="adjustable" accessibilityLabel={`Water: ${data.water} of ${WATER_GOAL} glasses`}>
              {Array.from({ length: WATER_GOAL }, (_, i) => {
                const filled = i < data.water;
                return (
                  <Pressable
                    key={i}
                    onPress={() => onWater(filled && i === data.water - 1 ? i : i + 1)}
                    accessibilityRole="button"
                    accessibilityLabel={`Set water to ${filled && i === data.water - 1 ? i : i + 1} glasses`}
                    hitSlop={4}
                    style={({ pressed }) => pressed && { transform: [{ scale: 0.9 }] }}
                  >
                    <GlassIcon filled={filled} size={32} />
                  </Pressable>
                );
              })}
            </View>
            <Txt variant="hand" style={{ fontSize: 19, marginTop: space.sm }}>
              {data.water === 0
                ? 'Tap a glass when you drink one.'
                : data.water >= WATER_GOAL
                  ? `${data.water} glasses. Well watered.`
                  : `${data.water} of ${WATER_GOAL} glasses so far.`}
            </Txt>
          </Paper>
        </View>

        {/* Sleep */}
        <View>
          <SectionLabel>Last night’s sleep</SectionLabel>
          <Paper tone="lavender">
            <View style={styles.stepper}>
              <StepBtn label="−" a11y="Less sleep" onPress={() => onSleep(-0.5)} disabled={data.sleepHours == null || data.sleepHours <= 0} />
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Txt style={{ fontFamily: fonts.serif, fontSize: 36, lineHeight: 40 }}>
                  {data.sleepHours == null ? '–' : data.sleepHours}
                </Txt>
                <Txt variant="caption">{data.sleepHours == null ? 'tap + to log' : 'hours'}</Txt>
              </View>
              <StepBtn label="+" a11y="More sleep" onPress={() => onSleep(0.5)} disabled={(data.sleepHours ?? 0) >= 14} />
            </View>
            {data.sleepHours != null && (
              <Txt variant="hand" style={{ fontSize: 19, marginTop: space.sm, textAlign: 'center' }}>
                {data.sleepHours < 6 ? 'A short night. Be extra gentle with yourself today.' : 'Thank you for resting.'}
              </Txt>
            )}
          </Paper>
        </View>

        {/* Mood + reflection */}
        <View>
          <SectionLabel>How you feel</SectionLabel>
          <Paper tone="cream">
            <MoodPicker value={data.mood} onChange={onMood} />
            {data.mood != null && (
              <Txt variant="hand" style={{ marginTop: space.md, color: colors.forest }}>{moodReplies[data.mood]}</Txt>
            )}
            <Txt variant="label" nativeID="reflection" style={{ marginTop: space.lg, marginBottom: space.sm }}>
              A line about today (optional)
            </Txt>
            <TextInput
              value={noteValue}
              onChangeText={(t) => { setNote(t); setNoteSaved(false); setNoteError(null); }}
              placeholder="What helped? What felt heavy?"
              placeholderTextColor={colors.taupe}
              multiline
              style={styles.noteInput}
              accessibilityLabelledBy="reflection"
              accessibilityLabel="Reflection about today"
            />
            {noteError && <Txt variant="caption" style={{ color: '#8A5A5C', marginTop: space.sm }}>{noteError}</Txt>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md }}>
              <Button title="Save note" small onPress={onSaveNote} disabled={note == null} />
              {noteSaved && note == null && <Txt variant="caption" style={{ color: colors.forest }}>Saved, just for you.</Txt>}
            </View>
          </Paper>
        </View>

        {/* Week */}
        <View>
          <SectionLabel>This week</SectionLabel>
          <Paper tone="paper">
            <WeekStrip week={data.week} />
            <Txt variant="hand" style={{ marginTop: space.md, fontSize: 19 }}>
              {data.weekStats.acts === 0
                ? 'A fresh week, whenever you are ready.'
                : `${data.weekStats.acts} small acts of care across ${data.weekStats.caredDays} ${data.weekStats.caredDays === 1 ? 'day' : 'days'}${data.weekStats.water ? `, and ${data.weekStats.water} glasses of water` : ''}.`}
            </Txt>
          </Paper>
        </View>
      </Screen>

      <KindNote text={kind} onDone={clearKind} />
      <RitualSheet draft={draft} onSave={onSaveDraft} onDelete={onDelete} onClose={() => setDraft(null)} />
    </View>
  );
}

function EditRow({
  r,
  first,
  last,
  onEdit,
  onUp,
  onDown,
}: {
  r: RitualToday;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  onUp: () => void;
  onDown: () => void;
}) {
  const cat = categoryOf(r.category);
  return (
    <View style={styles.editRow}>
      <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Edit ${r.title}`} style={styles.editMain}>
        <View style={[styles.dot, { backgroundColor: cat.color }]} />
        <Txt variant="body" style={{ flex: 1 }}>{r.title}</Txt>
        <Txt variant="caption" style={{ color: colors.forest, textDecorationLine: 'underline' }}>Edit</Txt>
      </Pressable>
      <Pressable onPress={onUp} disabled={first} accessibilityRole="button" accessibilityLabel={`Move ${r.title} up`} style={[styles.moveBtn, first && { opacity: 0.25 }]}>
        <ChevronIcon dir="up" />
      </Pressable>
      <Pressable onPress={onDown} disabled={last} accessibilityRole="button" accessibilityLabel={`Move ${r.title} down`} style={[styles.moveBtn, last && { opacity: 0.25 }]}>
        <ChevronIcon dir="down" />
      </Pressable>
    </View>
  );
}

function StepBtn({ label, a11y, onPress, disabled }: { label: string; a11y: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.stepBtn, disabled && { opacity: 0.3 }, pressed && { opacity: 0.6 }]}
    >
      <Txt style={{ fontFamily: fonts.sans, fontSize: 24, lineHeight: 28, color: colors.forest }}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', marginTop: space.sm },
  editBtn: {
    borderWidth: 1,
    borderColor: colors.forest,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    minHeight: 36,
    justifyContent: 'center',
  },
  balance: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg },
  balanceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.paper,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 6,
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  periodHead: { flexDirection: 'row', alignItems: 'baseline', gap: space.md, marginBottom: space.sm },
  addRow: { paddingVertical: space.md, minHeight: 44, justifyContent: 'center' },
  editRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  editMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  moveBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  glasses: { flexDirection: 'row', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  noteInput: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    padding: space.md,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: colors.charcoal,
    textAlignVertical: 'top',
  },
});

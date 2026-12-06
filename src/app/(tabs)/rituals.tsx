import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Button, LoadFailed, Screen, SectionLabel, TextLink, Txt } from '@/components/ui';
import { ChevronIcon, GlassIcon } from '@/components/icons';
import { Paper } from '@/components/scrapbook';
import { EditorialPhoto } from '@/components/EditorialPhoto';
import { Plant } from '@/components/Plant';
import { MoodPicker } from '@/components/MoodPicker';
import { useKindNote } from '@/components/KindNote';
import { RitualRow, WeekStrip } from '@/components/rituals';
import { RitualSheet, type RitualDraft } from '@/components/RitualSheet';
import { useLoad } from '@/lib/useLoad';
import { currentPeriod } from '@/lib/dates';
import { Segment } from '@/components/form';
import { moodReplies, moods } from '@/content/messages';
import { MoodArt } from '@/components/moodArt';
import {
  categories,
  categoryOf,
  nextOpenPeriod,
  openEarlier,
  periods,
  WATER_GOAL,
  type CategoryKey,
  type Period,
} from '@/content/rituals';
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
  const { data, error, reload, act } = useLoad(loadRituals);
  const kindNote = useKindNote();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<RitualDraft | null>(null);
  const [note, setNote] = useState<string | null>(null); // null = not edited yet, use saved note
  const [noteSaved, setNoteSaved] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [changingMood, setChangingMood] = useState(false);
  // Show the rituals for the current part of the day; the others are one tap away.
  const [period, setPeriod] = useState<Period>(() => currentPeriod());
  // Ticks show instantly; the database catches up a moment later.
  const [ticked, setTicked] = useState<Record<number, boolean>>({});
  // Tapping a category chip shows that category across the whole day.
  const [cat, setCat] = useState<CategoryKey | null>(null);

  if (error) return <LoadFailed what="your rituals" error={error} onRetry={reload} />;
  if (!data) return <Screen>{null}</Screen>;

  const rituals = data.rituals.map((r) => (r.id in ticked ? { ...r, done: ticked[r.id] ? 1 : 0 } : r));
  const done = rituals.filter((r) => r.done).length;
  const total = rituals.length;
  const noteValue = note ?? data.moodNote;

  async function onToggle(r: RitualToday) {
    const completing = !r.done;
    Haptics.impactAsync(completing ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    setTicked((t) => ({ ...t, [r.id]: completing }));
    if (completing) {
      const all = done + 1 === total;
      if (all) {
        kindNote.show('All done! Your plant is in full bloom.');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        kindNote.cheer();
      }
    }
    await act((db) => toggleRitual(db, r.id, completing));
    setTicked((t) => {
      const next = { ...t };
      delete next[r.id];
      return next;
    });
  }

  /** Tapping the plant points you to what it's still waiting for. */
  function onPlant() {
    Haptics.selectionAsync();
    if (total > 0 && done === total) {
      kindNote.show('Full bloom. Your plant is glowing.');
      return;
    }
    const next = nextOpenPeriod(rituals, currentPeriod());
    if (next) {
      setPeriod(next);
      setCat(null);
      kindNote.show(`Your plant would love a little ${next} light.`);
    } else {
      kindNote.show('Add a ritual and watch your plant grow.');
    }
  }

  async function onWater(glasses: number) {
    Haptics.selectionAsync();
    const reachedGoal = glasses === WATER_GOAL && data!.water < WATER_GOAL;
    if (await act((db) => setWater(db, glasses))) {
      if (reachedGoal) kindNote.show('Eight glasses. Beautifully hydrated.');
    }
  }

  async function onSleep(delta: number) {
    Haptics.selectionAsync();
    const hours = data!.sleepHours == null ? 7 : data!.sleepHours + delta;
    await act((db) => setSleep(db, hours));
  }

  async function onMood(v: number) {
    Haptics.selectionAsync();
    setNoteError(null);
    await act((db) => saveMoodNote(db, v, noteValue));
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
    const mood = data!.mood;
    if (await act((db) => saveMoodNote(db, mood, noteValue))) {
      setNote(null);
      setNoteSaved(true);
      setNoteError(null);
    }
  }

  async function onSaveDraft(d: RitualDraft) {
    const id = d.id;
    const ok = await act((db) =>
      id != null ? updateRitual(db, id, d.title, d.period, d.category) : addRitual(db, d.title, d.period, d.category),
    );
    if (ok) setDraft(null);
  }

  async function onDelete(id: number) {
    if (await act((db) => removeRitual(db, id))) setDraft(null);
  }

  async function onMove(list: RitualToday[], id: number, dir: -1 | 1) {
    Haptics.selectionAsync();
    await act((db) => moveRitual(db, list, id, dir));
  }

  const balance = categories
    .map((c) => {
      const inCat = rituals.filter((r) => r.category === c.key);
      return { ...c, total: inCat.length, done: inCat.filter((r) => r.done).length };
    })
    .filter((c) => c.total > 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt variant="label">Daily Rituals</Txt>
            <Txt variant="display" accessibilityRole="header">Small, steady care</Txt>
          </View>
          <Pressable
            onPress={() => setEditing((e) => !e)}
            accessibilityRole="button"
            accessibilityLabel={editing ? 'Done editing' : 'Edit rituals'}
            style={({ pressed }) => [styles.editBtn, editing && { backgroundColor: colors.forest }, pressed && { opacity: 0.7 }]}
            hitSlop={6}
          >
            <Txt variant="link" style={editing && { color: colors.ivory }}>
              {editing ? 'Done' : 'Edit'}
            </Txt>
          </Pressable>
        </View>

        <EditorialPhoto scene="rituals" />

        <Txt variant="quote">Small, everyday ways to look after yourself.</Txt>

        {/* Today's balance */}
        <Paper>
          <Pressable
            onPress={onPlant}
            accessibilityRole="button"
            accessibilityHint="Shows the rituals your plant is waiting for"
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.md }, pressed && { opacity: 0.75 }]}
          >
            <Plant done={done} total={total} size={84} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="heading">{done} of {total} today</Txt>
              <Txt variant="hand">
                {done === 0 ? 'Each ritual is a little sunlight for your plant.' : done === total ? 'Full bloom. So much light today.' : 'Every ritual adds a little more light.'}
              </Txt>
            </View>
          </Pressable>
          <View style={styles.balance}>
            {balance.map((c) => {
              const on = cat === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setCat(on ? null : c.key);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${c.label}: ${c.done} of ${c.total}`}
                  accessibilityHint={on ? 'Shows rituals by time of day again' : `Shows all your ${c.label.toLowerCase()} rituals`}
                  style={({ pressed }) => [styles.balanceChip, on && { borderColor: colors.forest, backgroundColor: colors.sageSoft }, pressed && { opacity: 0.7 }]}
                >
                  <View style={[styles.dot, { backgroundColor: c.color }]} />
                  <Txt variant="caption" style={{ color: colors.charcoal }}>{c.label}</Txt>
                  <Txt variant="caption">{c.done}/{c.total}</Txt>
                </Pressable>
              );
            })}
          </View>
        </Paper>

        {/* Rituals for the current part of the day */}
        <View style={{ gap: space.md }}>
          <Segment<Period>
            options={periods.map((p) => ({ key: p.key, label: p.label }))}
            value={period}
            onChange={(p) => {
              Haptics.selectionAsync();
              setPeriod(p);
              setCat(null);
            }}
          />
          <RitualList
            rituals={rituals}
            period={period}
            category={cat}
            editing={editing}
            onToggle={onToggle}
            onMove={onMove}
            onEdit={(r) => setDraft({ id: r.id, title: r.title, period: r.period, category: r.category as CategoryKey })}
            onAdd={(p) => setDraft({ title: '', period: p, category: cat ?? 'personal' })}
            onShowPeriod={(p) => setPeriod(p)}
            onShowAll={() => setCat(null)}
          />
        </View>

        {/* Water */}
        <View>
          <SectionLabel>Water</SectionLabel>
          <Paper>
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
            <Txt variant="hand" style={{ marginTop: space.sm }}>
              {data.water === 0
                ? 'Tap a glass each time you sip one.'
                : data.water >= WATER_GOAL
                  ? `${data.water} glasses. Gorgeously hydrated.`
                  : `${data.water} of ${WATER_GOAL} glasses so far.`}
            </Txt>
          </Paper>
        </View>

        {/* Sleep */}
        <View>
          <SectionLabel>Last night’s sleep</SectionLabel>
          <Paper>
            <View style={styles.stepper}>
              <StepBtn label="−" a11y="Less sleep" onPress={() => onSleep(-0.5)} disabled={data.sleepHours == null || data.sleepHours <= 0} />
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Txt style={{ fontFamily: fonts.serif, fontSize: 34, lineHeight: 40 }}>
                  {data.sleepHours == null ? '–' : data.sleepHours}
                </Txt>
                <Txt variant="caption">{data.sleepHours == null ? 'tap + to log' : 'hours'}</Txt>
              </View>
              <StepBtn label="+" a11y="More sleep" onPress={() => onSleep(0.5)} disabled={(data.sleepHours ?? 0) >= 14} />
            </View>
            {data.sleepHours != null && (
              <Txt variant="hand" style={{ marginTop: space.sm, textAlign: 'center' }}>
                {data.sleepHours < 6 ? 'A short night. Go easy today, with extra water and maybe a nap.' : 'Well rested. Love that for you.'}
              </Txt>
            )}
          </Paper>
        </View>

        {/* Mood + reflection */}
        <View>
          <SectionLabel>How you feel</SectionLabel>
          <Paper>
            {/* Home is where you check in; here it's a short summary you can change. */}
            {data.mood != null && !changingMood ? (
              <View style={styles.moodSummary}>
                <MoodArt mood={data.mood} size={52} flush />
                <View style={{ flex: 1 }}>
                  <Txt variant="caption">Today you’re feeling</Txt>
                  <Txt variant="heading">{moods.find((m) => m.value === data.mood)?.label}</Txt>
                </View>
                <TextLink label="Change" accessibilityLabel="Change today’s mood" onPress={() => setChangingMood(true)} style={styles.changeBtn} />
              </View>
            ) : (
              <MoodPicker
                value={data.mood}
                onChange={async (v) => {
                  await onMood(v);
                  setChangingMood(false);
                }}
              />
            )}
            {data.mood != null && !changingMood && (
              <Txt variant="hand" style={{ marginTop: space.md, color: colors.forest }}>{moodReplies[data.mood]}</Txt>
            )}
            <Txt variant="label" nativeID="reflection" style={{ marginTop: space.lg, marginBottom: space.sm }}>
              A line about today (optional)
            </Txt>
            <TextInput
              value={noteValue}
              onChangeText={(t) => { setNote(t); setNoteSaved(false); setNoteError(null); }}
              placeholder="Best part of today? Anything to let go of?"
              placeholderTextColor={colors.muted}
              multiline
              style={styles.noteInput}
              accessibilityLabelledBy="reflection"
              accessibilityLabel="Reflection about today"
            />
            {noteError && <Txt variant="caption" style={{ color: colors.danger, marginTop: space.sm }}>{noteError}</Txt>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md }}>
              <Button title="Save note" small onPress={onSaveNote} disabled={note == null} />
              {noteSaved && note == null && <Txt variant="caption" style={{ color: colors.forest }}>Saved, just for you.</Txt>}
            </View>
          </Paper>
        </View>

        {/* Week */}
        <View>
          <SectionLabel>This week</SectionLabel>
          <Paper>
            <WeekStrip week={data.week} />
            <Txt variant="hand" style={{ marginTop: space.md }}>
              {data.weekStats.acts === 0
                ? 'A fresh week, full of possibility.'
                : `${data.weekStats.acts} small acts of care across ${data.weekStats.caredDays} ${data.weekStats.caredDays === 1 ? 'day' : 'days'}${data.weekStats.water ? `, and ${data.weekStats.water} glasses of water` : ''}.`}
            </Txt>
          </Paper>
        </View>
      </Screen>

      <RitualSheet draft={draft} onSave={onSaveDraft} onDelete={onDelete} onClose={() => setDraft(null)} />
    </View>
  );
}

/** The rituals for one part of the day, or one category across the whole day. */
function RitualList({
  rituals,
  period,
  category,
  editing,
  onToggle,
  onMove,
  onEdit,
  onAdd,
  onShowPeriod,
  onShowAll,
}: {
  rituals: RitualToday[];
  period: Period;
  category: CategoryKey | null;
  editing: boolean;
  onToggle: (r: RitualToday) => void;
  onMove: (list: RitualToday[], id: number, dir: -1 | 1) => void;
  onEdit: (r: RitualToday) => void;
  onAdd: (p: Period) => void;
  onShowPeriod: (p: Period) => void;
  onShowAll: () => void;
}) {
  const p = periods.find((x) => x.key === period)!;
  const list = category ? rituals.filter((r) => r.category === category) : rituals.filter((r) => r.period === period);
  const doneHere = list.filter((r) => r.done).length;
  const earlier = category ? [] : openEarlier(rituals, currentPeriod(), period);

  return (
    <View>
      <View style={styles.periodHead}>
        <Txt variant="heading" accessibilityRole="header">{category ? categoryOf(category).label : p.hint}</Txt>
        {list.length > 0 && <Txt variant="caption">{doneHere} of {list.length} done</Txt>}
        {category && <TextLink label="Show all" onPress={onShowAll} style={{ marginLeft: 'auto' }} />}
      </View>
      <Paper style={{ paddingVertical: space.sm }}>
        {list.length === 0 && (
          <Txt variant="caption" style={{ paddingVertical: space.md }}>Nothing here yet. Add something lovely.</Txt>
        )}
        {list.map((r, i) =>
          editing ? (
            <EditRow
              key={r.id}
              r={r}
              first={i === 0}
              last={i === list.length - 1}
              onEdit={() => onEdit(r)}
              onUp={() => onMove(list, r.id, -1)}
              onDown={() => onMove(list, r.id, 1)}
            />
          ) : (
            <RitualRow key={r.id} r={r} onPress={() => onToggle(r)} showCategory />
          ),
        )}
        <Pressable
          onPress={() => onAdd(p.key)}
          accessibilityRole="button"
          accessibilityLabel={`Add a ${p.label.toLowerCase()} ritual`}
          style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.6 }]}
        >
          <Txt variant="link">+  Add a ritual</Txt>
        </Pressable>
      </Paper>
      {earlier.map((e) => (
        <Pressable key={e.period} onPress={() => onShowPeriod(e.period)} accessibilityRole="button" hitSlop={6} style={styles.earlier}>
          <Txt variant="caption">
            {e.open} still open from this {e.period}.{' '}
            <Txt variant="link">Show</Txt>
          </Txt>
        </Pressable>
      ))}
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
        <Txt variant="link">Edit</Txt>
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
      <Txt style={{ fontFamily: fonts.sans, fontSize: 21, lineHeight: 26, color: colors.forest }}>{label}</Txt>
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
    minHeight: 36,
    borderWidth: 1,
    borderColor: colors.line,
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
  earlier: { minHeight: 40, justifyContent: 'center', marginTop: space.sm },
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
  moodSummary: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  changeBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm },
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

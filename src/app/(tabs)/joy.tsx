import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Button, Screen, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { Sprig } from '@/components/icons';
import { KindNote } from '@/components/KindNote';
import { JoySheet } from '@/components/JoySheet';
import { ErrorText, money, parseMoney, Segment, Sheet } from '@/components/form';
import { useLoad } from '@/lib/useLoad';
import { eventWhen } from '@/lib/dates';
import { joyCategories, joyCategoryOf, joyStatuses, type JoyStatus } from '@/content/kinds';
import { deleteJoy, loadJoy, saveJoy, setBudget, setJoyStatus, type JoyDraft, type JoyItem } from '@/db/joy';
import { colors, fonts, radius, space } from '@/theme';

const emptyText: Record<JoyStatus, string> = {
  idea: 'Your wishlist is open. What would make you smile?',
  planned: 'Nothing planned yet. Pick something from your wishlist and give it a date.',
  completed: 'Your memories will gather here, one lovely thing at a time.',
  postponed: 'Nothing set aside. Things you move to “later” wait here, no pressure.',
};

export default function Joy() {
  const { db, data, error, reload } = useLoad(loadJoy);
  const [status, setStatus] = useState<JoyStatus>('idea');
  const [cat, setCat] = useState<string | null>(null);
  const [draft, setDraft] = useState<JoyDraft | null>(null);
  const [draftEventId, setDraftEventId] = useState<number | null>(null);
  const [surprise, setSurprise] = useState<JoyItem | null>(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetText, setBudgetText] = useState('');
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const clearKind = useCallback(() => setKind(null), []);

  if (error) {
    return (
      <Screen>
        <Txt variant="title">Something went quiet.</Txt>
        <Txt variant="body">We could not open your Joy Edit: {error}</Txt>
        <Button title="Try again" onPress={reload} />
      </Screen>
    );
  }
  if (!data) return <Screen><Txt variant="hand" style={{ marginTop: 40 }}>Gathering your joys…</Txt></Screen>;

  const visible = data.items.filter((i) => i.status === status && (!cat || i.category === cat));
  const counts = Object.fromEntries(joyStatuses.map((s) => [s.key, data.items.filter((i) => i.status === s.key).length])) as Record<JoyStatus, number>;
  const comingUp = data.items.filter((i) => i.status === 'planned' && i.event_start && new Date(i.event_start) > new Date()).slice(0, 3);
  const pool = data.items.filter((i) => i.status === 'idea' || i.status === 'postponed');

  function openNew() {
    setDraftEventId(null);
    setDraft({ title: '', category: cat ?? 'Experiences', status: status === 'completed' ? 'completed' : status, notes: '', cost: null, memory: '', when: null });
  }
  function openEdit(i: JoyItem, override?: Partial<JoyDraft>) {
    setDraftEventId(i.event_id);
    setDraft({
      id: i.id,
      title: i.title,
      category: i.category,
      status: i.status,
      notes: i.notes ?? '',
      cost: i.cost,
      memory: i.memory ?? '',
      when: i.event_start ? new Date(i.event_start) : null,
      ...override,
    });
  }
  function shuffle(avoid?: number) {
    const options = pool.filter((p) => p.id !== avoid);
    const list = options.length ? options : pool;
    setSurprise(list.length ? list[Math.floor(Math.random() * list.length)] : null);
    Haptics.selectionAsync();
  }
  async function onSave(d: JoyDraft, eventId: number | null) {
    await saveJoy(db, d, eventId);
    setDraft(null);
    if (d.status === 'completed') setKind('A memory made. Well done, you.');
    reload();
  }
  async function onDelete(id: number) {
    await deleteJoy(db, id);
    setDraft(null);
    reload();
  }
  async function quick(i: JoyItem, s: JoyStatus) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await setJoyStatus(db, i.id, s);
    if (s === 'completed') setKind('A memory made. Tap it to write what you loved.');
    reload();
  }
  async function saveBudget() {
    const n = parseMoney(budgetText);
    if (n === 'invalid') return setBudgetError('Try a number, like 50.');
    await setBudget(db, n);
    setEditingBudget(false);
    setBudgetError(null);
    reload();
  }

  const pct = data.budget ? Math.min(1, data.spentThisMonth / data.budget) : 0;
  const monthName = new Date().toLocaleDateString(undefined, { month: 'long' });

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: 6, marginTop: space.sm }}>
          <Txt variant="label">The Joy Edit</Txt>
          <Txt variant="display" accessibilityRole="header">Things to look forward to</Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="Surprise me" onPress={() => shuffle()} style={{ flex: 1, backgroundColor: colors.terracotta }} disabled={pool.length === 0} />
          <Button title="+ Add" kind="secondary" onPress={openNew} />
        </View>

        {/* Coming up */}
        {comingUp.length > 0 && (
          <Paper tone="blush">
            <Txt variant="label" style={{ marginBottom: space.sm }}>Coming up for you</Txt>
            {comingUp.map((i) => (
              <Pressable key={i.id} onPress={() => openEdit(i)} accessibilityRole="button" style={styles.upRow}>
                <View style={[styles.bar, { backgroundColor: joyCategoryOf(i.category).color }]} />
                <View style={{ flex: 1 }}>
                  <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{i.title}</Txt>
                  <Txt variant="caption">{eventWhen(i.event_start!)}</Txt>
                </View>
              </Pressable>
            ))}
          </Paper>
        )}

        {/* Budget */}
        <Paper tone="butter">
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Txt variant="label">{monthName} self-gifting</Txt>
            {!editingBudget && (
              <Pressable
                onPress={() => { setBudgetText(data.budget ? String(data.budget) : ''); setEditingBudget(true); }}
                accessibilityRole="button"
                accessibilityLabel="Set monthly budget"
                hitSlop={8}
              >
                <Txt variant="caption" style={{ color: colors.forest, textDecorationLine: 'underline' }}>{data.budget ? 'Change' : 'Set budget'}</Txt>
              </Pressable>
            )}
          </View>
          {editingBudget ? (
            <View style={{ gap: space.sm, marginTop: space.md }}>
              <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                <TextInput
                  value={budgetText}
                  onChangeText={(t) => { setBudgetText(t); setBudgetError(null); }}
                  keyboardType="decimal-pad"
                  placeholder="e.g. 60"
                  placeholderTextColor={colors.taupe}
                  style={styles.budgetInput}
                  accessibilityLabel="Monthly budget amount"
                  autoFocus
                />
                <Button title="Save" small onPress={saveBudget} />
                <Button title="Cancel" small kind="ghost" onPress={() => setEditingBudget(false)} />
              </View>
              {budgetError && <ErrorText>{budgetError}</ErrorText>}
            </View>
          ) : data.budget ? (
            <>
              <Txt style={{ fontFamily: fonts.serif, fontSize: 30, lineHeight: 36, marginTop: 6 }}>
                {money(data.spentThisMonth)} <Txt variant="caption">of {money(data.budget)}</Txt>
              </Txt>
              <View style={styles.track} accessible accessibilityLabel={`${money(data.spentThisMonth)} spent of ${money(data.budget)}`}>
                <View style={[styles.fill, { width: `${pct * 100}%` }]} />
              </View>
              <Txt variant="hand" style={{ fontSize: 19, marginTop: space.sm }}>
                {data.spentThisMonth === 0
                  ? 'Waiting to be spent on you.'
                  : data.spentThisMonth >= data.budget
                    ? 'Fully spent on you. As it should be.'
                    : `${money(data.budget - data.spentThisMonth)} left to treat yourself.`}
              </Txt>
            </>
          ) : (
            <Txt variant="hand" style={{ fontSize: 19, marginTop: space.sm }}>Set aside a little each month, just for you.</Txt>
          )}
        </Paper>

        {/* Status + category filters */}
        <Segment<JoyStatus>
          options={joyStatuses.map((s) => ({ key: s.key, label: counts[s.key] ? `${s.label} ${counts[s.key]}` : s.label }))}
          value={status}
          onChange={setStatus}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ marginHorizontal: -space.page }}>
          <View style={{ width: space.page - space.sm }} />
          <FilterChip label="All" on={!cat} onPress={() => setCat(null)} />
          {joyCategories.map((c) => (
            <FilterChip key={c.key} label={c.label} color={c.color} on={cat === c.key} onPress={() => setCat(cat === c.key ? null : c.key)} />
          ))}
          <View style={{ width: space.page - space.sm }} />
        </ScrollView>

        {/* List */}
        {visible.length === 0 ? (
          <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
            <Sprig size={56} />
            <Txt variant="hand" style={{ textAlign: 'center', fontSize: 20 }}>{cat ? 'Nothing in this category yet.' : emptyText[status]}</Txt>
            <Button title="+ Add something" small kind="secondary" onPress={openNew} />
          </View>
        ) : (
          <View style={{ gap: space.md }}>
            {visible.map((i) => (
              <JoyCard key={i.id} i={i} onOpen={() => openEdit(i)} onQuick={(s) => quick(i, s)} onPlan={() => openEdit(i, { status: 'planned' })} />
            ))}
          </View>
        )}
      </Screen>

      <KindNote text={kind} onDone={clearKind} />

      <JoySheet draft={draft} eventId={draftEventId} onSave={onSave} onDelete={onDelete} onClose={() => setDraft(null)} />

      <Sheet visible={!!surprise} title="A little surprise" onClose={() => setSurprise(null)}>
        {surprise && (
          <View style={{ gap: space.lg }}>
            <View style={[styles.surprise, { backgroundColor: '#F7EBE7' }]}>
              <Txt variant="label" style={{ color: colors.terracotta }}>{joyCategoryOf(surprise.category).label}</Txt>
              <Txt variant="display" style={{ fontSize: 32, lineHeight: 36 }}>{surprise.title}</Txt>
              {surprise.notes && <Txt variant="caption">{surprise.notes}</Txt>}
            </View>
            <Button
              title="Plan it"
              onPress={() => {
                const s = surprise;
                setSurprise(null);
                const when = new Date();
                when.setDate(when.getDate() + 2);
                when.setHours(11, 0, 0, 0);
                // let the surprise sheet finish closing before presenting the next one (iOS)
                setTimeout(() => openEdit(s, { status: 'planned', when }), 450);
              }}
            />
            <Button title="Another surprise" kind="secondary" onPress={() => shuffle(surprise.id)} />
          </View>
        )}
      </Sheet>
    </View>
  );
}

function JoyCard({ i, onOpen, onQuick, onPlan }: { i: JoyItem; onOpen: () => void; onQuick: (s: JoyStatus) => void; onPlan: () => void }) {
  const c = joyCategoryOf(i.category);
  const done = i.status === 'completed';
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${i.title}, ${c.label}`} style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <Paper tone={done ? 'blush' : 'paper'} style={{ paddingVertical: space.lg }}>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={[styles.bar, { backgroundColor: c.color, height: 'auto', alignSelf: 'stretch' }]} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
              <Txt variant="label" style={{ color: colors.muted }}>{c.label}</Txt>
              {i.cost != null && <Txt variant="caption">{money(i.cost)}</Txt>}
            </View>
            <Txt variant="heading">{i.title}</Txt>
            {i.event_start && (
              <Txt variant="caption" style={{ color: colors.forest }}>
                {done ? new Date(i.event_start).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : eventWhen(i.event_start)}
              </Txt>
            )}
            {done && !i.event_start && i.completed_at && (
              <Txt variant="caption" style={{ color: colors.forest }}>
                {new Date(i.completed_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
              </Txt>
            )}
            {done && i.memory ? (
              <Txt variant="hand" style={{ fontSize: 20, marginTop: 4 }}>“{i.memory}”</Txt>
            ) : i.notes ? (
              <Txt variant="caption" numberOfLines={2}>{i.notes}</Txt>
            ) : null}
            {done && !i.memory && <Txt variant="caption" style={{ textDecorationLine: 'underline' }}>Add a memory</Txt>}

            {!done && (
              <View style={styles.actions}>
                {i.status === 'idea' && <Mini label="Plan it" onPress={onPlan} />}
                {i.status === 'postponed' && <Mini label="Back to wishlist" onPress={() => onQuick('idea')} />}
                <Mini label="Done" onPress={() => onQuick('completed')} primary />
                {i.status === 'planned' && <Mini label="Later" onPress={() => onQuick('postponed')} />}
              </View>
            )}
          </View>
        </View>
      </Paper>
    </Pressable>
  );
}

function Mini({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={6}
      style={({ pressed }) => [styles.mini, primary && { backgroundColor: colors.forest, borderColor: colors.forest }, pressed && { opacity: 0.7 }]}
    >
      <Txt variant="caption" style={{ color: primary ? colors.ivory : colors.forest, fontFamily: fonts.sansMedium }}>{label}</Txt>
    </Pressable>
  );
}

function FilterChip({ label, color, on, onPress }: { label: string; color?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.filter, on && { backgroundColor: colors.forest, borderColor: colors.forest }]}
    >
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      <Txt variant="caption" style={{ color: on ? colors.ivory : colors.charcoal }}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  upRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 8, minHeight: 44 },
  bar: { width: 4, height: 32, borderRadius: 2 },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.7)', marginTop: space.md, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.terracotta, borderRadius: 4 },
  budgetInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.charcoal,
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  mini: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 34, justifyContent: 'center' },
  surprise: { borderRadius: radius.lg, padding: space.xl, gap: space.sm },
});

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BackHeader, Button, Screen, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { EventSheet } from '@/components/EventSheet';
import { useLoad } from '@/lib/useLoad';
import { addDays, dayKey } from '@/lib/dates';
import { eventKinds, kindOf } from '@/content/kinds';
import { deleteEvent, eventsBetween, newDraft, saveEvent, toDraft, type EventDraft, type EventFull } from '@/db/events';
import { setJoyStatus } from '@/db/joy';
import { colors, fonts, radius, space } from '@/theme';

function gridFor(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = addDays(first, -first.getDay()); // weeks start on Sunday
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export default function Calendar() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(() => dayKey());
  const [draft, setDraft] = useState<EventDraft | null>(null);

  const grid = gridFor(month);
  const { db, data, reload } = useLoad((db) => eventsBetween(db, grid[0], addDays(grid[41], 1)));

  const byDay = new Map<string, EventFull[]>();
  (data ?? []).forEach((e) => {
    const k = dayKey(new Date(e.start_at));
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  });
  const selectedEvents = byDay.get(selected) ?? [];
  const selectedDate = new Date(`${selected}T12:00:00`);
  const today = dayKey();

  function shift(n: number) {
    const m = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setMonth(m);
  }

  useEffect(() => {
    reload();
  }, [month, reload]);

  async function onSave(d: EventDraft) {
    await saveEvent(db, d);
    setDraft(null);
    setSelected(dayKey(d.start));
    reload();
  }
  async function onDelete(id: number) {
    await deleteEvent(db, id);
    setDraft(null);
    reload();
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <BackHeader title="Calendar" eyebrow="Your time" onBack={() => router.back()} />

        <Paper tone="paper" style={{ paddingHorizontal: space.md }}>
          <View style={styles.monthRow}>
            <Pressable onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel="Previous month" hitSlop={10} style={styles.navBtn}>
              <Txt variant="heading">‹</Txt>
            </Pressable>
            <Txt variant="heading" accessibilityRole="header">
              {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Txt>
            <Pressable onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel="Next month" hitSlop={10} style={styles.navBtn}>
              <Txt variant="heading">›</Txt>
            </Pressable>
          </View>

          <View style={styles.week}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <Txt key={i} variant="label" style={styles.weekday}>{d}</Txt>
            ))}
          </View>
          <View style={styles.grid}>
            {grid.map((d) => {
              const k = dayKey(d);
              const inMonth = d.getMonth() === month.getMonth();
              const isSel = k === selected;
              const isToday = k === today;
              const evs = byDay.get(k) ?? [];
              const kindsHere = [...new Set(evs.map((e) => e.kind))].slice(0, 3);
              return (
                <Pressable
                  key={k}
                  onPress={() => setSelected(k)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`${d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${evs.length ? `, ${evs.length} ${evs.length === 1 ? 'event' : 'events'}` : ''}`}
                  style={styles.cell}
                >
                  <View style={[styles.dayCircle, isToday && styles.today, isSel && styles.sel]}>
                    <Txt
                      variant="body"
                      style={[
                        { fontSize: 15 },
                        !inMonth && { color: colors.taupe },
                        isToday && !isSel && { color: colors.terracotta, fontFamily: fonts.sansSemi },
                        isSel && { color: colors.ivory, fontFamily: fonts.sansSemi },
                      ]}
                    >
                      {d.getDate()}
                    </Txt>
                  </View>
                  <View style={styles.dots}>
                    {kindsHere.map((kk) => (
                      <View key={kk} style={[styles.dot, { backgroundColor: kindOf(kk).color }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Paper>

        <View style={styles.legend}>
          {eventKinds.map((k) => (
            <View key={k.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={[styles.dot, { backgroundColor: k.color }]} />
              <Txt variant="caption" style={{ fontSize: 12 }}>{k.label}</Txt>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Txt variant="heading">{selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>
        </View>

        {selectedEvents.length === 0 ? (
          <Txt variant="hand" style={{ fontSize: 20 }}>A clear day.</Txt>
        ) : (
          <View style={{ gap: space.sm }}>
            {selectedEvents.map((e) => (
              <EventCard
                key={e.id}
                e={e}
                onPress={() => setDraft(toDraft(e))}
                onJoyDone={
                  e.kind === 'joy' && e.joy_item_id != null
                    ? async () => {
                        await setJoyStatus(db, e.joy_item_id!, 'completed');
                        reload();
                      }
                    : undefined
                }
              />
            ))}
          </View>
        )}

        <Button
          title="+ Add to this day"
          kind="secondary"
          onPress={() => {
            const s = new Date(`${selected}T10:00:00`);
            setDraft(newDraft('personal', '', s));
          }}
        />
      </Screen>

      <EventSheet draft={draft} onSave={onSave} onDelete={onDelete} onClose={() => setDraft(null)} />
    </View>
  );
}

function EventCard({ e, onPress, onJoyDone }: { e: EventFull; onPress: () => void; onJoyDone?: () => void }) {
  const k = kindOf(e.kind);
  const start = new Date(e.start_at);
  const time = start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const end = e.end_at ? new Date(e.end_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${e.title}, ${k.label}, ${time}`} style={({ pressed }) => pressed && { opacity: 0.8 }}>
      <View style={styles.card}>
        <View style={[styles.bar, { backgroundColor: k.color }]} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{e.title}</Txt>
          <Txt variant="caption">{end ? `${time} – ${end}` : time} · {k.label}</Txt>
          {e.notes && <Txt variant="caption" numberOfLines={2}>{e.notes}</Txt>}
        </View>
        {onJoyDone && (
          <Pressable onPress={onJoyDone} accessibilityRole="button" accessibilityLabel={`Mark ${e.title} as done`} hitSlop={6} style={styles.doneBtn}>
            <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansMedium }}>Done</Txt>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  navBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', marginBottom: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3, minHeight: 50 },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1, borderColor: colors.terracotta },
  sel: { backgroundColor: colors.forest, borderColor: colors.forest },
  dots: { flexDirection: 'row', gap: 3, height: 6, marginTop: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, rowGap: 6 },
  card: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    padding: space.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  doneBtn: { borderWidth: 1, borderColor: colors.forest, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 32, justifyContent: 'center' },
});

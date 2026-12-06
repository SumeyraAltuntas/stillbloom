import { Pressable, StyleSheet, View } from 'react-native';
import { moods } from '@/content/messages';
import { categoryOf } from '@/content/rituals';
import { dayKey, shortWeekday } from '@/lib/dates';
import type { DaySummary, RitualToday } from '@/db/home';
import { colors, fonts, space } from '@/theme';
import { Txt } from './ui';

export function RitualRow({ r, onPress, showCategory = false }: { r: RitualToday; onPress: () => void; showCategory?: boolean }) {
  const done = !!r.done;
  const cat = categoryOf(r.category);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: done }}
      accessibilityLabel={`${r.title}, ${cat.label}`}
      style={({ pressed }) => [styles.ritual, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.radio, done && styles.radioOn]}>{done && <View style={styles.radioDot} />}</View>
      <Txt variant="body" style={[{ flex: 1 }, done && { color: colors.muted }]}>{r.title}</Txt>
      {showCategory && <View style={[styles.catDot, { backgroundColor: cat.color }]} />}
    </Pressable>
  );
}

export function WeekStrip({ week }: { week: DaySummary[] }) {
  const today = dayKey();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {week.map((d) => {
        const pct = d.total ? Math.min(1, d.done / d.total) : 0;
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
                { fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 14, color: colors.muted },
                isToday && { color: colors.forest, fontFamily: fonts.sansSemi },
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
  ritual: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, minHeight: 44 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  radioOn: { borderColor: colors.forest },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.forest },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  barTrack: { width: 10, height: 56, borderRadius: 5, backgroundColor: colors.cream, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: colors.sage, borderRadius: 5 },
  moodDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
});

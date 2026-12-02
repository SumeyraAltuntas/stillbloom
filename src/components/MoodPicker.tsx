import { Pressable, StyleSheet, View } from 'react-native';
import { moods } from '@/content/messages';
import { colors, fonts } from '@/theme';
import { Txt } from './ui';
import { Stamp } from './scrapbook';
import { moodArt } from './moodArt';

export function MoodPicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="How are you today?">
      {moods.map((m) => {
        const selected = value === m.value;
        const Art = moodArt[m.value];
        return (
          <Pressable
            key={m.value}
            onPress={() => onChange(m.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={m.label}
            style={({ pressed }) => [
              styles.item,
              { transform: [{ scale: selected ? 1.06 : pressed ? 0.95 : 1 }] },
            ]}
            hitSlop={4}
          >
            <Stamp width={56} height={64} fill={selected ? '#FFFDF8' : colors.paper} border={selected ? colors.forest : undefined}>
              <Art size={38} />
            </Stamp>
            <Txt
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.label, selected && { color: colors.forest, fontFamily: fonts.handBold }]}
            >
              {m.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 },
  item: { alignItems: 'center', gap: 6, width: '19%' },
  label: { fontFamily: fonts.hand, fontSize: 17, lineHeight: 20, color: colors.ink },
});

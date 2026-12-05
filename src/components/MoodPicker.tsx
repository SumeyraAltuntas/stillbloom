import { Pressable, StyleSheet, View } from 'react-native';
import { moods } from '@/content/messages';
import { colors, fonts, radius, space } from '@/theme';
import { CheckIcon } from './icons';
import { MoodArt } from './moodArt';
import { Txt } from './ui';

/** A native-feeling list of moods, each with its small illustration. */
export function MoodPicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel="How are you?">
      {moods.map((mood) => {
        const checked = mood.value === value;
        return (
          <Pressable
            key={mood.value}
            accessibilityRole="radio"
            accessibilityLabel={mood.label}
            accessibilityState={{ checked }}
            onPress={() => onChange(mood.value)}
            style={({ pressed }) => [styles.row, checked && [styles.selectedRow, { backgroundColor: `${mood.color}2E` }], pressed && styles.pressed]}
          >
            <MoodArt mood={mood.value} size={50} flush />
            <Txt variant="body" style={[styles.label, checked && styles.selected]}>{mood.label}</Txt>
            {checked && <CheckIcon size={18} color={colors.forest} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    minHeight: 56,
    paddingVertical: space.sm,
    // rows bleed slightly past the page margin so the selected tint has room to breathe,
    // while the picture and text stay aligned with everything above
    marginHorizontal: -space.sm,
    paddingHorizontal: space.sm,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { flex: 1 },
  selected: { color: colors.forest, fontFamily: fonts.sansMedium },
  selectedRow: { borderRadius: radius.md, borderBottomColor: 'transparent' },
  pressed: { backgroundColor: colors.cream },
});

import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { GlassIcon } from '@/components/icons';
import { MoodArt } from '@/components/moodArt';
import { MoodPicker } from '@/components/MoodPicker';
import { WeekStrip } from '@/components/rituals';
import { Paper } from '@/components/scrapbook';
import { Button, SectionLabel, TextLink, Txt } from '@/components/ui';
import { moodReplies, moods } from '@/content/messages';
import { WATER_GOAL } from '@/content/rituals';
import type { DaySummary } from '@/db/home';
import { colors, fonts, radius, space } from '@/theme';

// The everyday cards on the Rituals screen. Each one gets exactly the values it shows,
// and reports changes back; saving lives in the screen.

/** Eight glasses; tap one to set how many you've had. */
export function WaterCard({ water, onSet }: { water: number; onSet: (glasses: number) => void }) {
  return (
    <View>
      <SectionLabel>Water</SectionLabel>
      <Paper>
        <View style={styles.glasses} accessibilityRole="adjustable" accessibilityLabel={`Water: ${water} of ${WATER_GOAL} glasses`}>
          {Array.from({ length: WATER_GOAL }, (_, i) => {
            const filled = i < water;
            // Tapping the last full glass empties it again.
            const next = filled && i === water - 1 ? i : i + 1;
            return (
              <Pressable
                key={i}
                onPress={() => onSet(next)}
                accessibilityRole="button"
                accessibilityLabel={`Set water to ${next} glasses`}
                hitSlop={4}
                style={({ pressed }) => pressed && { transform: [{ scale: 0.9 }] }}
              >
                <GlassIcon filled={filled} size={32} />
              </Pressable>
            );
          })}
        </View>
        <Txt variant="hand" style={{ marginTop: space.sm }}>
          {water === 0
            ? 'Tap a glass each time you sip one.'
            : water >= WATER_GOAL
              ? `${water} glasses. Gorgeously hydrated.`
              : `${water} of ${WATER_GOAL} glasses so far.`}
        </Txt>
      </Paper>
    </View>
  );
}

/** Hours slept last night, in half-hour steps. */
export function SleepCard({ hours, onChange }: { hours: number | null; onChange: (hours: number) => void }) {
  return (
    <View>
      <SectionLabel>Last night’s sleep</SectionLabel>
      <Paper>
        <View style={styles.stepper}>
          <StepBtn label="−" a11y="Less sleep" onPress={() => hours != null && onChange(hours - 0.5)} disabled={hours == null || hours <= 0} />
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Txt style={{ fontFamily: fonts.serif, fontSize: 34, lineHeight: 40 }}>{hours == null ? '–' : hours}</Txt>
            <Txt variant="caption">{hours == null ? 'tap + to log' : 'hours'}</Txt>
          </View>
          {/* The first tap starts from a typical night rather than from zero. */}
          <StepBtn label="+" a11y="More sleep" onPress={() => onChange(hours == null ? 7 : hours + 0.5)} disabled={(hours ?? 0) >= 14} />
        </View>
        {hours != null && (
          <Txt variant="hand" style={{ marginTop: space.sm, textAlign: 'center' }}>
            {hours < 6 ? 'A short night. Go easy today, with extra water and maybe a nap.' : 'Well rested. Love that for you.'}
          </Txt>
        )}
      </Paper>
    </View>
  );
}

const NOTE_LIMIT = 2000;

/**
 * Today's mood (a short summary you can change) and an optional line about the day.
 * `onSave` resolves to whether it saved.
 */
export function MoodCard({
  mood,
  savedNote,
  onSave,
}: {
  mood: number | null;
  savedNote: string;
  onSave: (mood: number, note: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<string | null>(null); // null = not edited, show the saved note
  const [changing, setChanging] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const note = draft ?? savedNote;

  async function chooseMood(v: number) {
    setError(null);
    if (await onSave(v, note)) setChanging(false);
  }

  async function saveNote() {
    if (mood == null) return setError('Choose how you feel first, then your note will be saved with it.');
    if (note.length > NOTE_LIMIT) return setError('That is a lovely long note. Letters to Self is a better home for anything over 2,000 characters.');
    if (await onSave(mood, note)) {
      setDraft(null);
      setSaved(true);
      setError(null);
    }
  }

  return (
    <View>
      <SectionLabel>How you feel</SectionLabel>
      <Paper>
        {/* Home is where you check in; here it's a short summary you can change. */}
        {mood != null && !changing ? (
          <View style={styles.moodSummary}>
            <MoodArt mood={mood} size={52} flush />
            <View style={{ flex: 1 }}>
              <Txt variant="caption">Today you’re feeling</Txt>
              <Txt variant="heading">{moods.find((m) => m.value === mood)?.label}</Txt>
            </View>
            <TextLink label="Change" accessibilityLabel="Change today’s mood" onPress={() => setChanging(true)} style={styles.changeBtn} />
          </View>
        ) : (
          <MoodPicker value={mood} onChange={chooseMood} />
        )}
        {mood != null && !changing && <Txt variant="hand" style={{ marginTop: space.md, color: colors.forest }}>{moodReplies[mood]}</Txt>}
        <Txt variant="label" nativeID="reflection" style={{ marginTop: space.lg, marginBottom: space.sm }}>
          A line about today (optional)
        </Txt>
        <TextInput
          value={note}
          onChangeText={(t) => {
            setDraft(t);
            setSaved(false);
            setError(null);
          }}
          placeholder="Best part of today? Anything to let go of?"
          placeholderTextColor={colors.muted}
          multiline
          style={styles.noteInput}
          accessibilityLabelledBy="reflection"
          accessibilityLabel="Reflection about today"
        />
        {error && <Txt variant="caption" style={{ color: colors.danger, marginTop: space.sm }}>{error}</Txt>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md }}>
          <Button title="Save note" small onPress={saveNote} disabled={draft == null} />
          {saved && draft == null && <Txt variant="caption" style={{ color: colors.forest }}>Saved, just for you.</Txt>}
        </View>
      </Paper>
    </View>
  );
}

/** The last seven days at a glance. */
export function WeekCard({ week, stats }: { week: DaySummary[]; stats: { acts: number; caredDays: number; water: number } }) {
  return (
    <View>
      <SectionLabel>This week</SectionLabel>
      <Paper>
        <WeekStrip week={week} />
        <Txt variant="hand" style={{ marginTop: space.md }}>
          {stats.acts === 0
            ? 'A fresh week, full of possibility.'
            : `${stats.acts} small acts of care across ${stats.caredDays} ${stats.caredDays === 1 ? 'day' : 'days'}${stats.water ? `, and ${stats.water} glasses of water` : ''}.`}
        </Txt>
      </Paper>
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

import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { categories, periods, type CategoryKey, type Period } from '@/content/rituals';
import { validateRitualTitle } from '@/db/rituals';
import { colors, fonts, radius, space } from '@/theme';
import { Button, Txt } from './ui';

export type RitualDraft = { id?: number; title: string; period: Period; category: CategoryKey };

export function RitualSheet({
  draft,
  onSave,
  onDelete,
  onClose,
}: {
  draft: RitualDraft | null;
  onSave: (d: RitualDraft) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<Period>('morning');
  const [category, setCategory] = useState<CategoryKey>('personal');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  function reset() {
    setTitle(draft?.title ?? '');
    setPeriod(draft?.period ?? 'morning');
    setCategory(draft?.category ?? 'personal');
    setError(null);
    setConfirmDelete(false);
    setBusy(false);
  }

  async function save() {
    const err = validateRitualTitle(title);
    if (err) return setError(err);
    setBusy(true);
    try {
      await onSave({ id: draft?.id, title: title.trim(), period, category });
    } catch {
      setError('That did not save. Please try again.');
      setBusy(false);
    }
  }

  const editing = draft?.id != null;

  return (
    <Modal visible={!!draft} transparent animationType="slide" onRequestClose={onClose} onShow={reset}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]} accessibilityViewIsModal>
          <View style={styles.handle} />
          <Txt variant="title" accessibilityRole="header">{editing ? 'Edit ritual' : 'A new ritual'}</Txt>

          <View style={{ gap: space.sm }}>
            <Txt variant="label" nativeID="ritualName">Name</Txt>
            <TextInput
              value={title}
              onChangeText={(t) => { setTitle(t); setError(null); }}
              placeholder="e.g. Tea in the garden"
              placeholderTextColor={colors.taupe}
              style={[styles.input, error && { borderColor: colors.rose }]}
              accessibilityLabelledBy="ritualName"
              accessibilityLabel="Ritual name"
              maxLength={80}
              returnKeyType="done"
              onSubmitEditing={save}
            />
            {error && <Txt variant="caption" style={{ color: '#8A5A5C' }} accessibilityLiveRegion="polite">{error}</Txt>}
          </View>

          <View style={{ gap: space.sm }}>
            <Txt variant="label">When</Txt>
            <View style={styles.segment} accessibilityRole="radiogroup">
              {periods.map((p) => {
                const on = p.key === period;
                return (
                  <Pressable
                    key={p.key}
                    onPress={() => setPeriod(p.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.segItem, on && styles.segOn]}
                  >
                    <Txt variant="caption" style={[{ color: colors.charcoal }, on && { color: colors.ivory, fontFamily: fonts.sansMedium }]}>
                      {p.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: space.sm }}>
            <Txt variant="label">Kind of care</Txt>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {categories.map((c) => {
                const on = c.key === category;
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => setCategory(c.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.chip, on && { borderColor: colors.forest, backgroundColor: colors.paper }]}
                  >
                    <View style={[styles.dot, { backgroundColor: c.color }]} />
                    <Txt variant="caption" style={on ? { color: colors.forest, fontFamily: fonts.sansMedium } : { color: colors.charcoal }}>
                      {c.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Button title={editing ? 'Save changes' : 'Add ritual'} onPress={save} disabled={busy} />

          {editing &&
            (confirmDelete ? (
              <View style={styles.confirm}>
                <Txt variant="caption" style={{ color: colors.charcoal }}>
                  Remove this ritual? Your past days stay as they were.
                </Txt>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Button title="Remove" small onPress={() => onDelete(draft!.id!)} style={{ backgroundColor: '#8A5A5C' }} />
                  <Button title="Keep it" small kind="secondary" onPress={() => setConfirmDelete(false)} />
                </View>
              </View>
            ) : (
              <Button title="Remove ritual" kind="ghost" onPress={() => setConfirmDelete(true)} />
            ))}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(48,51,47,0.28)' },
  sheet: {
    backgroundColor: colors.ivory,
    borderTopLeftRadius: radius.lg + 6,
    borderTopRightRadius: radius.lg + 6,
    padding: space.xl,
    gap: space.lg,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.charcoal,
  },
  segment: { flexDirection: 'row', backgroundColor: colors.cream, borderRadius: radius.pill, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.forest },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    minHeight: 36,
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  confirm: { backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: space.lg, gap: space.md },
});

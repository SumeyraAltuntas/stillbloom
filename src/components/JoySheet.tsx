import { useState } from 'react';
import { View } from 'react-native';
import { joyCategories, joyStatuses, type JoyStatus } from '@/content/kinds';
import { validateJoy, type JoyDraft } from '@/db/joy';
import { space } from '@/theme';
import { Button } from './ui';
import { Chips, DateTimeField, DeleteConfirm, ErrorText, Field, parseMoney, Segment, Sheet } from './form';

export function JoySheet({
  draft,
  eventId,
  onSave,
  onDelete,
  onClose,
}: {
  draft: JoyDraft | null;
  eventId: number | null;
  onSave: (d: JoyDraft, eventId: number | null) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
}) {
  const [d, setD] = useState<JoyDraft | null>(draft);
  const [cost, setCost] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function reset() {
    setD(draft);
    setCost(draft?.cost != null ? String(draft.cost) : '');
    setError(null);
    setBusy(false);
  }

  const cur = d ?? draft;
  if (!cur) return null;
  const set = (patch: Partial<JoyDraft>) => setD({ ...cur, ...patch });

  async function save() {
    if (!cur) return;
    const c = parseMoney(cost);
    if (c === 'invalid') return setError('The cost should be a number, like 12 or 12.50.');
    const next = { ...cur, cost: c };
    const err = validateJoy(next);
    if (err) return setError(err);
    setBusy(true);
    try {
      await onSave(next, eventId);
    } catch {
      setError('That did not save. Please try again.');
      setBusy(false);
    }
  }

  return (
    <Sheet visible={!!draft} title={cur.id != null ? 'Edit joy' : 'Something to look forward to'} onClose={onClose} onShow={reset}>
      <Field label="What is it?" value={cur.title} onChangeText={(t) => { set({ title: t }); setError(null); }} placeholder="e.g. Sunday morning at the farmers market" maxLength={100} />
      <Chips label="Category" options={joyCategories} value={cur.category as never} onChange={(c) => set({ category: c })} />
      <Segment<JoyStatus> label="Status" options={joyStatuses} value={cur.status} onChange={(s) => set({ status: s })} />
      <DateTimeField label={cur.status === 'completed' ? 'When it happened' : 'When (adds it to your calendar)'} value={cur.when} onChange={(w) => set({ when: w })} optional />
      <Field label="Cost (optional)" value={cost} onChangeText={(t) => { setCost(t); setError(null); }} placeholder="$0" keyboardType="decimal-pad" maxLength={10} />
      <Field label="Notes" value={cur.notes} onChangeText={(t) => set({ notes: t })} placeholder="Address, who to bring, what to wear…" multiline />
      {cur.status === 'completed' && (
        <Field label="A memory to keep" value={cur.memory} onChangeText={(t) => set({ memory: t })} placeholder="How did it feel? What do you want to remember?" multiline />
      )}
      {error && <ErrorText>{error}</ErrorText>}
      <Button title={cur.id != null ? 'Save' : 'Add to my Joy Edit'} onPress={save} disabled={busy} />
      {cur.id != null && (
        <View style={{ marginTop: -space.sm }}>
          <DeleteConfirm what="item" onDelete={() => onDelete(cur.id!)} />
        </View>
      )}
    </Sheet>
  );
}

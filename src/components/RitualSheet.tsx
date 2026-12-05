import { useState } from 'react';
import { categories, periods, type CategoryKey, type Period } from '@/content/rituals';
import { validateRitualTitle } from '@/db/rituals';
import { Button } from './ui';
import { Chips, DeleteConfirm, Field, Segment, Sheet } from './form';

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
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<Period>('morning');
  const [category, setCategory] = useState<CategoryKey>('personal');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function reset() {
    setTitle(draft?.title ?? '');
    setPeriod(draft?.period ?? 'morning');
    setCategory(draft?.category ?? 'personal');
    setError(null);
    setBusy(false);
  }

  async function save() {
    const err = validateRitualTitle(title);
    if (err) return setError(err);
    setBusy(true);
    try {
      await onSave({ id: draft?.id, title: title.trim(), period, category });
    } catch {
      setError('That didn’t save. Please try again.');
      setBusy(false);
    }
  }

  const editing = draft?.id != null;

  return (
    <Sheet visible={!!draft} title={editing ? 'Edit ritual' : 'New ritual'} onClose={onClose} onShow={reset}>
      <Field
        label="Name"
        value={title}
        onChangeText={(t) => { setTitle(t); setError(null); }}
        placeholder="e.g. Tea in the garden"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={save}
        error={error}
      />
      <Segment<Period> label="When" options={periods.map((p) => ({ key: p.key, label: p.label }))} value={period} onChange={setPeriod} />
      <Chips<CategoryKey> label="Kind of care" options={categories} value={category} onChange={setCategory} />
      <Button title={editing ? 'Save changes' : 'Add ritual'} onPress={save} disabled={busy} />
      {editing && <DeleteConfirm what="ritual" onDelete={() => onDelete(draft!.id!)} />}
    </Sheet>
  );
}

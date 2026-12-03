import { useState } from 'react';
import { eventKinds, type EventKind } from '@/content/kinds';
import { validateEvent, type EventDraft } from '@/db/events';
import { Button } from './ui';
import { Chips, DateTimeField, DeleteConfirm, ErrorText, Field, Sheet } from './form';

export function EventSheet({
  draft,
  onSave,
  onDelete,
  onClose,
  kinds = eventKinds.map((k) => k.key),
}: {
  draft: EventDraft | null;
  onSave: (d: EventDraft) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
  kinds?: EventKind[];
}) {
  const [d, setD] = useState<EventDraft | null>(draft);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const cur = d ?? draft;
  if (!cur) return null;
  const set = (patch: Partial<EventDraft>) => {
    setD({ ...cur, ...patch });
    setError(null);
  };

  async function save() {
    if (!cur) return;
    const err = validateEvent(cur);
    if (err) return setError(err);
    setBusy(true);
    try {
      await onSave(cur);
    } catch {
      setError('That did not save. Please try again.');
      setBusy(false);
    }
  }

  return (
    <Sheet
      visible={!!draft}
      title={cur.id != null ? 'Edit event' : 'New event'}
      onClose={onClose}
      onShow={() => {
        setD(draft);
        setError(null);
        setBusy(false);
      }}
    >
      <Field label="Title" value={cur.title} onChangeText={(t) => set({ title: t })} placeholder="e.g. Massage, Mum’s check-up, Quiet afternoon" maxLength={100} />
      <Chips label="Type" options={eventKinds.filter((k) => kinds.includes(k.key))} value={cur.kind} onChange={(k) => set({ kind: k })} />
      <DateTimeField
        label="Starts"
        value={cur.start}
        onChange={(v) => {
          if (!v) return;
          // keep the same duration when moving the start
          const dur = cur.end ? cur.end.getTime() - cur.start.getTime() : null;
          set({ start: v, end: dur != null ? new Date(v.getTime() + dur) : null });
        }}
      />
      <DateTimeField label="Ends (optional)" value={cur.end} onChange={(v) => set({ end: v })} optional />
      <Field label="Notes" value={cur.notes} onChangeText={(t) => set({ notes: t })} placeholder="Anything to remember" multiline />
      {error && <ErrorText>{error}</ErrorText>}
      <Button title={cur.id != null ? 'Save' : 'Add to calendar'} onPress={save} disabled={busy} />
      {cur.id != null && <DeleteConfirm what="event" onDelete={() => onDelete(cur.id!)} />}
    </Sheet>
  );
}

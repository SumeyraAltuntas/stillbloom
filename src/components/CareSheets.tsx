import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import {
  burnoutSigns,
  validateContact,
  validateTask,
  type ContactDraft,
  type TaskDraft,
  type WeeklyReview,
} from '@/db/care';
import { colors, fonts, radius, space } from '@/theme';
import { Button, Txt } from './ui';
import { DateTimeField, DeleteConfirm, ErrorText, Field, Sheet, Toggle } from './form';

export function TaskSheet({
  draft,
  onSave,
  onDelete,
  onClose,
}: {
  draft: TaskDraft | null;
  onSave: (d: TaskDraft) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
}) {
  const [d, setD] = useState<TaskDraft | null>(draft);
  const [error, setError] = useState<string | null>(null);
  const cur = d ?? draft;
  if (!cur) return null;
  const set = (p: Partial<TaskDraft>) => { setD({ ...cur, ...p }); setError(null); };
  return (
    <Sheet visible={!!draft} title={cur.id != null ? 'Edit task' : 'Caregiving task'} onClose={onClose} onShow={() => { setD(draft); setError(null); }}>
      <Field label="Task" value={cur.title} onChangeText={(t) => set({ title: t })} placeholder="e.g. Pick up prescription" maxLength={140} />
      <Field label="For (optional)" value={cur.recipient} onChangeText={(t) => set({ recipient: t })} placeholder="e.g. Mom" maxLength={60} />
      <DateTimeField label="Due (optional)" value={cur.due} onChange={(v) => set({ due: v })} optional />
      {error && <ErrorText>{error}</ErrorText>}
      <Button
        title={cur.id != null ? 'Save' : 'Add task'}
        onPress={async () => {
          const err = validateTask(cur);
          if (err) return setError(err);
          await onSave(cur);
        }}
      />
      {cur.id != null && <DeleteConfirm what="task" onDelete={() => onDelete(cur.id!)} />}
    </Sheet>
  );
}

export function ContactSheet({
  draft,
  onSave,
  onDelete,
  onClose,
}: {
  draft: ContactDraft | null;
  onSave: (d: ContactDraft) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
}) {
  const [d, setD] = useState<ContactDraft | null>(draft);
  const [error, setError] = useState<string | null>(null);
  const cur = d ?? draft;
  if (!cur) return null;
  const set = (p: Partial<ContactDraft>) => { setD({ ...cur, ...p }); setError(null); };
  return (
    <Sheet visible={!!draft} title={cur.id != null ? 'Edit contact' : 'Someone in your corner'} onClose={onClose} onShow={() => { setD(draft); setError(null); }}>
      <Field label="Name" value={cur.name} onChangeText={(t) => set({ name: t })} placeholder="e.g. Aunt Leyla" maxLength={60} />
      <Field label="Role (optional)" value={cur.role} onChangeText={(t) => set({ role: t })} placeholder="e.g. Sister, neighbor, respite service" maxLength={60} />
      <Field label="Phone (optional)" value={cur.phone} onChangeText={(t) => set({ phone: t })} placeholder="e.g. 614 555 0123" keyboardType="phone-pad" maxLength={25} />
      <Toggle label="Backup caregiver" hint="Someone who can step in if you need a break or can’t be there." value={cur.isBackup} onChange={(v) => set({ isBackup: v })} />
      <Field label="Notes (optional)" value={cur.notes} onChangeText={(t) => set({ notes: t })} placeholder="When they’re free, what they can help with…" multiline />
      {error && <ErrorText>{error}</ErrorText>}
      <Button
        title={cur.id != null ? 'Save' : 'Add contact'}
        onPress={async () => {
          const err = validateContact(cur);
          if (err) return setError(err);
          await onSave(cur);
        }}
      />
      {cur.id != null && <DeleteConfirm what="contact" onDelete={() => onDelete(cur.id!)} />}
    </Sheet>
  );
}

export function BurnoutSheet({ visible, onSave, onClose }: { visible: boolean; onSave: (count: number) => Promise<void>; onClose: () => void }) {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<number | null>(null);
  const toggle = (i: number) => {
    const next = new Set(checked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setChecked(next);
  };
  return (
    <Sheet visible={visible} title="A gentle reflection" onClose={onClose} onShow={() => { setChecked(new Set()); setResult(null); }}>
      {result == null ? (
        <>
          <Txt variant="body">
            Caregiving can wear you down slowly. Which of these have felt true lately? This is just for noticing. It is not a test or a diagnosis.
          </Txt>
          <View style={{ gap: 2 }}>
            {burnoutSigns.map((s, i) => {
              const on = checked.has(i);
              return (
                <Pressable key={s} onPress={() => toggle(i)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={styles.check}>
                  <View style={[styles.box, on && { backgroundColor: colors.forest, borderColor: colors.forest }]}>
                    {on && <Txt style={{ color: colors.ivory, fontSize: 13, lineHeight: 15 }}>✓</Txt>}
                  </View>
                  <Txt variant="body" style={{ flex: 1 }}>{s}</Txt>
                </Pressable>
              );
            })}
          </View>
          <Button
            title="Done reflecting"
            onPress={async () => {
              await onSave(checked.size);
              setResult(checked.size);
            }}
          />
        </>
      ) : (
        <ReflectionResult count={result} hopeless={checked.has(burnoutSigns.length - 1)} onClose={onClose} />
      )}
    </Sheet>
  );
}

function ReflectionResult({ count, hopeless, onClose }: { count: number; hopeless: boolean; onClose: () => void }) {
  return (
    <View style={{ gap: space.lg }}>
      <Txt variant="title">Thank you for being honest with yourself.</Txt>
      {count === 0 ? (
        <Txt variant="body">Nothing stood out today. Keep protecting the things that help you feel like this.</Txt>
      ) : count <= 2 ? (
        <Txt variant="body">
          A few things are weighing on you. That is very human. Consider one small change this week: a scheduled break, asking someone for help, or saying no to one thing.
        </Txt>
      ) : (
        <Txt variant="body">
          Several of these feel true right now. That is a sign to take seriously, not a failing. You deserve support too. It may help to talk with your doctor, a counselor, or a caregiver support service, and to lean on your backup people.
        </Txt>
      )}
      {(hopeless || count >= 5) && (
        <View style={styles.help}>
          <Txt variant="label" style={{ color: colors.charcoal }}>If you need someone now</Txt>
          <Txt variant="body">
            In the US, you can call or text 988 (Suicide & Crisis Lifeline) any time, day or night. In an emergency, call 911.
          </Txt>
          <Button title="Call or text 988" small kind="secondary" style={{ alignSelf: 'flex-start' }} onPress={() => Linking.openURL('tel:988')} />
        </View>
      )}
      <Txt variant="caption">Ma does not diagnose or give medical advice. Your reflection is saved privately on this phone.</Txt>
      <Button title="Close" kind="secondary" onPress={onClose} />
    </View>
  );
}

const reviewPrompts: { key: keyof WeeklyReview; label: string; placeholder: string }[] = [
  { key: 'energy', label: 'What took most of my energy this week?', placeholder: 'Appointments, worry, a hard night…' },
  { key: 'support', label: 'What support did I receive?', placeholder: 'Who helped, even a little?' },
  { key: 'forMe', label: 'One thing I did just for me', placeholder: 'However small' },
  { key: 'need', label: 'What I need next week', placeholder: 'A break, help with a task, an early night…' },
];

export function ReviewSheet({ visible, onSave, onClose }: { visible: boolean; onSave: (r: WeeklyReview) => Promise<void>; onClose: () => void }) {
  const [r, setR] = useState<WeeklyReview>({ energy: '', support: '', forMe: '', need: '' });
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet visible={visible} title="Weekly review" onClose={onClose} onShow={() => { setR({ energy: '', support: '', forMe: '', need: '' }); setError(null); }}>
      <Txt variant="hand" style={{ fontSize: 20 }}>Five quiet minutes to look back, and to plan a little care ahead.</Txt>
      {reviewPrompts.map((p) => (
        <Field key={p.key} label={p.label} value={r[p.key]} onChangeText={(t) => { setR({ ...r, [p.key]: t }); setError(null); }} placeholder={p.placeholder} multiline style={{ minHeight: 70 }} maxLength={1000} />
      ))}
      {error && <ErrorText>{error}</ErrorText>}
      <Button
        title="Save my review"
        onPress={async () => {
          if (!Object.values(r).some((v) => v.trim())) return setError('Answer at least one question, even briefly.');
          await onSave(r);
        }}
      />
    </Sheet>
  );
}

/** Three quick 1–5 scales. */
export function ScaleRow({ label, low, high, value, onChange }: { label: string; low: string; high: string; value: number | null; onChange: (v: number) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Txt variant="caption" style={{ width: 44 }}>{low}</Txt>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }} accessibilityRole="radiogroup" accessibilityLabel={label}>
          {[1, 2, 3, 4, 5].map((n) => {
            const on = value === n;
            return (
              <Pressable
                key={n}
                onPress={() => onChange(n)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${label} ${n} of 5`}
                hitSlop={4}
                style={[styles.scaleDot, value != null && n <= value && { backgroundColor: colors.sage }, on && { borderColor: colors.forest, borderWidth: 2 }]}
              />
            );
          })}
        </View>
        <Txt variant="caption" style={{ width: 44, textAlign: 'right' }}>{high}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  check: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  help: { backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  scaleDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
});

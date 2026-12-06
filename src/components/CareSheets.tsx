import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
      <Field label="Phone (optional)" value={cur.phone} onChangeText={(t) => set({ phone: t })} placeholder="e.g. 555 010 0123" keyboardType="phone-pad" maxLength={25} />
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

export function BurnoutSheet({
  visible,
  onSave,
  onClose,
  onSupport,
}: {
  visible: boolean;
  onSave: (count: number) => Promise<void>;
  onClose: () => void;
  /** Opens the person's own support network. */
  onSupport: () => void;
}) {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<number | null>(null);
  const toggle = (i: number) => {
    const next = new Set(checked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setChecked(next);
  };
  return (
    <Sheet visible={visible} title="Your energy check" onClose={onClose} onShow={() => { setChecked(new Set()); setResult(null); }}>
      {result == null ? (
        <>
          <Txt variant="body">
            Caring takes a lot of love and a lot of energy. Which of these sound like you lately? Just for noticing, no judgment.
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
        <ReflectionResult count={result} hopeless={checked.has(burnoutSigns.length - 1)} onClose={onClose} onSupport={onSupport} />
      )}
    </Sheet>
  );
}

function ReflectionResult({ count, hopeless, onClose, onSupport }: { count: number; hopeless: boolean; onClose: () => void; onSupport: () => void }) {
  return (
    <View style={{ gap: space.lg }}>
      <Txt variant="title">Thanks for checking in with you.</Txt>
      {count === 0 ? (
        <Txt variant="body">You’re in a great place! Keep doing what’s working.</Txt>
      ) : count <= 2 ? (
        <Txt variant="body">
          A few things are draining your battery. Pick one small upgrade this week: a planned break, a helping hand, or a cheerful “not today.”
        </Txt>
      ) : (
        <Txt variant="body">
          You have been giving so much. Noticing this is the first step toward feeling more like yourself again. You deserve care too: a conversation with your doctor or a counselor, and a little help from your backup people, can make things lighter.
        </Txt>
      )}
      {(hopeless || count >= 5) && (
        <View style={styles.help}>
          <Txt variant="label" style={{ color: colors.charcoal }}>You don’t have to carry this alone</Txt>
          <Txt variant="body">
            Reach out to someone you trust today: a friend, your doctor, a counselor, or one of your people. Saying it out loud can make it lighter.
          </Txt>
          <Button title="See my people" small kind="secondary" style={{ alignSelf: 'flex-start' }} onPress={onSupport} />
        </View>
      )}
      <Txt variant="caption">Just for you, saved privately on your iPhone.</Txt>
      <Button title="Close" kind="secondary" onPress={onClose} />
    </View>
  );
}

const reviewPrompts: { key: keyof WeeklyReview; label: string; placeholder: string }[] = [
  { key: 'energy', label: 'What took most of my energy this week?', placeholder: 'Appointments, worry, a hard night…' },
  { key: 'support', label: 'Who showed up for me?', placeholder: 'Big help or small, it all counts' },
  { key: 'forMe', label: 'My favorite moment, just for me', placeholder: 'A coffee, a walk, a laugh…' },
  { key: 'need', label: 'What I’d love next week', placeholder: 'A day off, brunch with a friend, an early night…' },
];

export function ReviewSheet({ visible, onSave, onClose }: { visible: boolean; onSave: (r: WeeklyReview) => Promise<void>; onClose: () => void }) {
  const [r, setR] = useState<WeeklyReview>({ energy: '', support: '', forMe: '', need: '' });
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet visible={visible} title="Weekly review" onClose={onClose} onShow={() => { setR({ energy: '', support: '', forMe: '', need: '' }); setError(null); }}>
      <Txt variant="hand">Five minutes to celebrate your week and plan a little joy for the next one.</Txt>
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
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityRole="radiogroup" accessibilityLabel={label}>
          {[1, 2, 3, 4, 5].map((n) => {
            const on = value === n;
            return (
              <Pressable
                key={n}
                onPress={() => onChange(n)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${label} ${n} of 5${n === 1 ? `, ${low}` : n === 5 ? `, ${high}` : ''}`}
                hitSlop={4}
                style={[styles.scaleDot, value != null && n <= value && { backgroundColor: colors.sage }, on && { borderColor: colors.forest, borderWidth: 2 }]}
              />
            );
          })}
        </View>
        {/* End labels sit under the first and last dot, so longer words never wrap. */}
        <View style={styles.scaleEnds} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Txt variant="caption">{low}</Txt>
          <Txt variant="caption">{high}</Txt>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  check: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.control, alignItems: 'center', justifyContent: 'center' },
  help: { backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  scaleEnds: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  scaleDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.control, backgroundColor: colors.paper },
});

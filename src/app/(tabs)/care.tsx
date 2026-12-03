import { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, Screen, SectionLabel, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { Segment } from '@/components/form';
import { EventSheet } from '@/components/EventSheet';
import { EveryoneFirstSheet } from '@/components/EveryoneFirstSheet';
import { KindNote } from '@/components/KindNote';
import { BurnoutSheet, ContactSheet, ReviewSheet, ScaleRow, TaskSheet } from '@/components/CareSheets';
import { useLoad } from '@/lib/useLoad';
import { eventWhen } from '@/lib/dates';
import { kindOf, type EventKind } from '@/content/kinds';
import { logEveryoneFirst } from '@/db/home';
import { deleteEvent, newDraft, saveEvent, toDraft, type EventDraft, type EventFull } from '@/db/events';
import { stamp } from '@/db/letters';
import {
  addBoundary,
  boundaryIdeas,
  clearDoneTasks,
  deleteBoundary,
  deleteContact,
  deleteTask,
  loadCare,
  reviewDue,
  saveCheckin,
  saveContact,
  saveTask,
  toggleTask,
  type Contact,
  type ContactDraft,
  type TaskDraft,
  type Wellbeing,
} from '@/db/care';
import { colors, fonts, radius, space } from '@/theme';

type Tab = 'me' | 'caring' | 'support';

export default function Care() {
  const { db, data, error, reload } = useLoad(loadCare);
  const [tab, setTab] = useState<Tab>('me');
  const [wb, setWb] = useState<Partial<Wellbeing>>({});
  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);
  const [eventKinds, setEventKinds] = useState<EventKind[]>(['caregiving']);
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [contactDraft, setContactDraft] = useState<ContactDraft | null>(null);
  const [burnout, setBurnout] = useState(false);
  const [review, setReview] = useState(false);
  const [everyone, setEveryone] = useState(false);
  const [boundaryText, setBoundaryText] = useState('');
  const [kind, setKind] = useState<string | null>(null);
  const clearKind = useCallback(() => setKind(null), []);

  if (error) {
    return (
      <Screen>
        <Txt variant="title">Something went quiet.</Txt>
        <Txt variant="body">We could not open Care & Balance: {error}</Txt>
        <Button title="Try again" onPress={reload} />
      </Screen>
    );
  }
  if (!data) return <Screen><Txt variant="hand" style={{ marginTop: 40 }}>Opening Care & Balance…</Txt></Screen>;

  const current: Partial<Wellbeing> = { ...(data.todayWellbeing ?? {}), ...wb };
  const wbComplete = current.energy != null && current.stress != null && current.support != null;
  const wbDirty = Object.keys(wb).length > 0;
  const openTasks = data.tasks.filter((t) => !t.done);
  const doneTasks = data.tasks.filter((t) => t.done);
  const backups = data.contacts.filter((c) => c.is_backup);

  function openEvent(kinds: EventKind[], title = '', start?: Date) {
    setEventKinds(kinds);
    setEventDraft(newDraft(kinds[0], title, start));
  }
  function editEvent(e: EventFull) {
    setEventKinds([e.kind]);
    setEventDraft(toDraft(e));
  }
  async function saveWellbeing() {
    if (!wbComplete) return;
    await saveCheckin(db, 'wellbeing', current as Wellbeing);
    setWb({});
    setKind('Checked in. Thank you for asking yourself.');
    reload();
  }
  async function quickBreak(minutes: number) {
    const s = new Date();
    s.setMinutes(s.getMinutes() + 5, 0, 0);
    const e = new Date(s.getTime() + minutes * 60000);
    await saveEvent(db, { title: `${minutes}-minute break for me`, kind: 'rest', start: s, end: e, notes: '' });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setKind(`A ${minutes}-minute break is yours, starting in 5 minutes.`);
    reload();
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: 6, marginTop: space.sm }}>
          <Txt variant="label">Care & Balance</Txt>
          <Txt variant="display" accessibilityRole="header">Caring for you, too</Txt>
        </View>

        <View style={styles.notice} accessibilityRole="text">
          <Txt variant="caption" style={{ color: colors.charcoal }}>
            Ma is a personal organizer, not a medical record or emergency service. Keep only what you need here. In an emergency, call 911.
          </Txt>
        </View>

        <Segment<Tab>
          options={[
            { key: 'me', label: 'For you' },
            { key: 'caring', label: 'Caregiving' },
            { key: 'support', label: 'Support' },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'me' && (
          <>
            <Pressable onPress={() => setEveryone(true)} accessibilityRole="button" style={({ pressed }) => [styles.everyone, pressed && { opacity: 0.85 }]}>
              <Txt variant="button" style={{ color: colors.ivory }}>I’ve been putting everyone else first</Txt>
            </Pressable>

            {/* Wellbeing check-in */}
            <Paper tone="sage">
              <SectionLabel>{data.todayWellbeing && !wbDirty ? 'Today’s check-in' : 'How are you holding up?'}</SectionLabel>
              <View style={{ gap: space.lg }}>
                <ScaleRow label="Energy" low="Empty" high="Full" value={current.energy ?? null} onChange={(v) => setWb({ ...wb, energy: v })} />
                <ScaleRow label="Stress" low="Calm" high="Heavy" value={current.stress ?? null} onChange={(v) => setWb({ ...wb, stress: v })} />
                <ScaleRow label="Feeling supported" low="Alone" high="Held" value={current.support ?? null} onChange={(v) => setWb({ ...wb, support: v })} />
              </View>
              {wbDirty && <Button title="Save check-in" small onPress={saveWellbeing} disabled={!wbComplete} style={{ alignSelf: 'flex-start', marginTop: space.lg }} />}
              {data.todayWellbeing && !wbDirty && <WellbeingReply w={data.todayWellbeing} onBreak={() => quickBreak(15)} onSupport={() => setTab('support')} />}
            </Paper>

            {/* Breaks & respite */}
            <View>
              <SectionLabel>Breaks & respite</SectionLabel>
              <Paper tone="lavender">
                <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                  <Button title="15 min now" small onPress={() => quickBreak(15)} />
                  <Button title="30 min now" small kind="secondary" onPress={() => quickBreak(30)} />
                  <Button title="Plan respite" small kind="secondary" onPress={() => openEvent(['rest'], 'Respite time')} />
                </View>
                <EventList events={data.restEvents} empty="No breaks planned yet. You deserve one." onPress={editEvent} />
              </Paper>
            </View>

            {/* Own appointments */}
            <View>
              <SectionLabel action={<AddLink label="+ Add" onPress={() => openEvent(['selfcare'])} />}>Your own appointments</SectionLabel>
              <Paper tone="paper">
                <Txt variant="caption" style={{ marginBottom: space.sm }}>Your check-ups, therapy, haircut, the dentist. Your health commitments matter too.</Txt>
                <EventList events={data.myEvents} empty="Nothing booked for you yet." onPress={editEvent} />
              </Paper>
            </View>

            {/* Boundaries */}
            <View>
              <SectionLabel>My boundaries</SectionLabel>
              <Paper tone="blush">
                {data.boundaries.length === 0 && <Txt variant="caption" style={{ marginBottom: space.sm }}>Gentle reminders of what you protect. Tap an idea to keep it.</Txt>}
                {data.boundaries.map((b) => (
                  <View key={b.id} style={styles.boundary}>
                    <Txt variant="hand" style={{ flex: 1, fontSize: 21 }}>{b.text}</Txt>
                    <Pressable onPress={async () => { await deleteBoundary(db, b.id); reload(); }} accessibilityRole="button" accessibilityLabel={`Remove boundary: ${b.text}`} hitSlop={8}>
                      <Txt variant="caption">✕</Txt>
                    </Pressable>
                  </View>
                ))}
                {data.boundaries.length < 3 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginVertical: space.sm }}>
                    {boundaryIdeas.filter((i) => !data.boundaries.some((b) => b.text === i)).slice(0, 4).map((idea) => (
                      <Pressable key={idea} onPress={async () => { await addBoundary(db, idea); reload(); }} accessibilityRole="button" accessibilityLabel={`Add boundary: ${idea}`} style={styles.idea}>
                        <Txt variant="caption" style={{ color: colors.charcoal }}>+ {idea}</Txt>
                      </Pressable>
                    ))}
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', marginTop: space.sm }}>
                  <TextInput
                    value={boundaryText}
                    onChangeText={setBoundaryText}
                    placeholder="Write your own"
                    placeholderTextColor={colors.taupe}
                    style={styles.inlineInput}
                    maxLength={140}
                    accessibilityLabel="New boundary"
                    onSubmitEditing={async () => { if (boundaryText.trim()) { await addBoundary(db, boundaryText); setBoundaryText(''); reload(); } }}
                    returnKeyType="done"
                  />
                  <Button title="Add" small disabled={!boundaryText.trim()} onPress={async () => { await addBoundary(db, boundaryText); setBoundaryText(''); reload(); }} />
                </View>
              </Paper>
            </View>

            {/* Reflection + review */}
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Pressable style={{ flex: 1 }} onPress={() => setBurnout(true)} accessibilityRole="button">
                <Paper tone="cream" style={{ flex: 1 }}>
                  <Txt variant="heading">Warning signs</Txt>
                  <Txt variant="caption" style={{ marginTop: 4 }}>
                    {data.lastBurnout ? `Last reflected ${stamp(data.lastBurnout.day)}` : 'A gentle check for burnout signs'}
                  </Txt>
                </Paper>
              </Pressable>
              <Pressable style={{ flex: 1 }} onPress={() => setReview(true)} accessibilityRole="button">
                <Paper tone={reviewDue(data.lastReview) ? 'butter' : 'cream'} style={{ flex: 1 }}>
                  <Txt variant="heading">Weekly review</Txt>
                  <Txt variant="caption" style={{ marginTop: 4 }}>
                    {reviewDue(data.lastReview) ? 'Ready when you are' : `Done ${stamp(data.lastReview!.day)}`}
                  </Txt>
                </Paper>
              </Pressable>
            </View>
            {data.lastReview && data.lastReview.data.need ? (
              <Paper tone="paper">
                <Txt variant="label">What you said you need this week</Txt>
                <Txt variant="hand" style={{ fontSize: 21, marginTop: 6 }}>{data.lastReview.data.need}</Txt>
              </Paper>
            ) : null}
          </>
        )}

        {tab === 'caring' && (
          <>
            <Txt variant="caption">For the person you care for. Kept separate from your own wellbeing.</Txt>
            {/* Tasks */}
            <View>
              <SectionLabel action={<AddLink label="+ Add" onPress={() => setTaskDraft({ title: '', recipient: data.tasks[0]?.recipient ?? '', due: null })} />}>
                Caregiving tasks
              </SectionLabel>
              <Paper tone="paper" style={{ paddingVertical: space.sm }}>
                {openTasks.length === 0 && <Txt variant="caption" style={{ paddingVertical: space.md }}>No open tasks. One less thing to hold.</Txt>}
                {openTasks.map((t) => (
                  <View key={t.id} style={styles.taskRow}>
                    <Pressable
                      onPress={async () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); await toggleTask(db, t.id, true); reload(); }}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: false }}
                      accessibilityLabel={`Mark done: ${t.title}`}
                      hitSlop={8}
                      style={styles.box}
                    />
                    <Pressable style={{ flex: 1 }} onPress={() => setTaskDraft({ id: t.id, title: t.title, recipient: t.recipient ?? '', due: t.due_at ? new Date(t.due_at) : null })} accessibilityRole="button" accessibilityLabel={`Edit ${t.title}`}>
                      <Txt variant="body">{t.title}</Txt>
                      {(t.recipient || t.due_at) && (
                        <Txt variant="caption">{[t.recipient, t.due_at ? eventWhen(t.due_at) : null].filter(Boolean).join(' · ')}</Txt>
                      )}
                    </Pressable>
                  </View>
                ))}
                {doneTasks.length > 0 && (
                  <View style={styles.doneRow}>
                    <Txt variant="caption">{doneTasks.length} done</Txt>
                    <Pressable onPress={async () => { await clearDoneTasks(db); reload(); }} accessibilityRole="button" hitSlop={8}>
                      <Txt variant="caption" style={{ textDecorationLine: 'underline' }}>Clear done</Txt>
                    </Pressable>
                  </View>
                )}
              </Paper>
            </View>

            {/* Caregiving appointments */}
            <View>
              <SectionLabel action={<AddLink label="+ Add" onPress={() => openEvent(['caregiving'])} />}>Caregiving appointments</SectionLabel>
              <Paper tone="sage">
                <EventList events={data.careEvents} empty="No caregiving appointments coming up." onPress={editEvent} />
              </Paper>
            </View>

            {/* Care journal */}
            <View>
              <SectionLabel
                action={<AddLink label="+ Write" onPress={() => router.push({ pathname: '/letter/[id]', params: { id: 'new', kind: 'care_journal' } })} />}
              >
                Private caregiving journal
              </SectionLabel>
              <Paper tone="cream">
                {data.journal.length === 0 ? (
                  <Txt variant="caption">A private place for the hard days and the tender ones. Only you can read it.</Txt>
                ) : (
                  data.journal.map((j) => (
                    <Pressable key={j.id} onPress={() => router.push({ pathname: '/letter/[id]', params: { id: String(j.id) } })} accessibilityRole="button" style={{ paddingVertical: 8 }}>
                      <Txt variant="caption">{stamp(j.created_at)}</Txt>
                      <Txt variant="body" numberOfLines={2}>{j.body}</Txt>
                    </Pressable>
                  ))
                )}
              </Paper>
            </View>
          </>
        )}

        {tab === 'support' && (
          <>
            <Txt variant="caption">The people who can help, and who can step in so you can rest.</Txt>
            <View>
              <SectionLabel action={<AddLink label="+ Add" onPress={() => setContactDraft({ name: '', role: '', phone: '', isBackup: true, notes: '' })} />}>
                Backup caregivers
              </SectionLabel>
              <Paper tone="sage">
                {backups.length === 0 ? (
                  <Txt variant="caption">Who could step in if you needed a day off, or got sick? Even one name helps.</Txt>
                ) : (
                  backups.map((c) => <ContactRow key={c.id} c={c} onEdit={() => setContactDraft(toContactDraft(c))} />)
                )}
              </Paper>
            </View>
            <View>
              <SectionLabel action={<AddLink label="+ Add" onPress={() => setContactDraft({ name: '', role: '', phone: '', isBackup: false, notes: '' })} />}>
                Support network
              </SectionLabel>
              <Paper tone="paper">
                {data.contacts.filter((c) => !c.is_backup).length === 0 ? (
                  <Txt variant="caption">Friends, family, neighbors, your doctor, a support group. People who are good for you.</Txt>
                ) : (
                  data.contacts.filter((c) => !c.is_backup).map((c) => <ContactRow key={c.id} c={c} onEdit={() => setContactDraft(toContactDraft(c))} />)
                )}
              </Paper>
            </View>
            <Paper tone="blush">
              <Txt variant="label" style={{ color: colors.charcoal }}>If things feel like too much</Txt>
              <Txt variant="body" style={{ marginTop: 6 }}>
                Talking to your doctor or a counselor can really help. In the US, you can call or text 988 any time if you are in crisis.
              </Txt>
            </Paper>
          </>
        )}
      </Screen>

      <KindNote text={kind} onDone={clearKind} />

      <EventSheet
        draft={eventDraft}
        kinds={eventKinds}
        onSave={async (d) => { await saveEvent(db, d); setEventDraft(null); reload(); }}
        onDelete={async (id) => { await deleteEvent(db, id); setEventDraft(null); reload(); }}
        onClose={() => setEventDraft(null)}
      />
      <TaskSheet
        draft={taskDraft}
        onSave={async (d) => { await saveTask(db, d); setTaskDraft(null); reload(); }}
        onDelete={async (id) => { await deleteTask(db, id); setTaskDraft(null); reload(); }}
        onClose={() => setTaskDraft(null)}
      />
      <ContactSheet
        draft={contactDraft}
        onSave={async (d) => { await saveContact(db, d); setContactDraft(null); reload(); }}
        onDelete={async (id) => { await deleteContact(db, id); setContactDraft(null); reload(); }}
        onClose={() => setContactDraft(null)}
      />
      <BurnoutSheet visible={burnout} onSave={async (count) => { await saveCheckin(db, 'burnout', { count }); reload(); }} onClose={() => setBurnout(false)} />
      <ReviewSheet
        visible={review}
        onSave={async (r) => { await saveCheckin(db, 'weekly_review', r); setReview(false); setKind('Review saved. Be kind to yourself this week.'); reload(); }}
        onClose={() => setReview(false)}
      />
      <EveryoneFirstSheet
        visible={everyone}
        onClose={async (res) => { setEveryone(false); if (res) await logEveryoneFirst(db, res.action, res.accepted); }}
      />
    </View>
  );
}

function toContactDraft(c: Contact): ContactDraft {
  return { id: c.id, name: c.name, role: c.role ?? '', phone: c.phone ?? '', isBackup: !!c.is_backup, notes: c.notes ?? '' };
}

function WellbeingReply({ w, onBreak, onSupport }: { w: Wellbeing; onBreak: () => void; onSupport: () => void }) {
  const low = w.energy <= 2 || w.stress >= 4;
  const alone = w.support <= 2;
  return (
    <View style={{ marginTop: space.lg, gap: space.sm }}>
      <Txt variant="hand" style={{ fontSize: 20, color: colors.forest }}>
        {low && alone
          ? 'That sounds like a lot to carry alone. Could someone take something off your plate today?'
          : low
            ? 'Your tank is running low. A short break would be a kindness right now.'
            : alone
              ? 'You don’t have to do this alone. Who could you reach out to?'
              : 'You are holding steady. Keep a little of today’s energy for yourself.'}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {low && <Button title="Take 15 minutes" small onPress={onBreak} />}
        {alone && <Button title="My support people" small kind="secondary" onPress={onSupport} />}
      </View>
    </View>
  );
}

function EventList({ events, empty, onPress }: { events: EventFull[]; empty: string; onPress: (e: EventFull) => void }) {
  if (events.length === 0) return <Txt variant="caption" style={{ marginTop: space.md }}>{empty}</Txt>;
  return (
    <View style={{ marginTop: space.sm }}>
      {events.map((e) => (
        <Pressable key={e.id} onPress={() => onPress(e)} accessibilityRole="button" accessibilityLabel={`${e.title}, ${eventWhen(e.start_at)}`} style={styles.eventRow}>
          <View style={[styles.bar, { backgroundColor: kindOf(e.kind).color }]} />
          <View style={{ flex: 1 }}>
            <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{e.title}</Txt>
            <Txt variant="caption">{eventWhen(e.start_at)}</Txt>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function ContactRow({ c, onEdit }: { c: Contact; onEdit: () => void }) {
  return (
    <View style={styles.contact}>
      <Pressable style={{ flex: 1 }} onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Edit ${c.name}`}>
        <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{c.name}</Txt>
        {c.role ? <Txt variant="caption">{c.role}</Txt> : null}
        {c.notes ? <Txt variant="caption" numberOfLines={1}>{c.notes}</Txt> : null}
      </Pressable>
      {c.phone && (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Pressable onPress={() => Linking.openURL(`sms:${c.phone!.replace(/[^0-9+]/g, '')}`)} accessibilityRole="button" accessibilityLabel={`Text ${c.name}`} style={styles.callBtn}>
            <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansMedium }}>Text</Txt>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(`tel:${c.phone!.replace(/[^0-9+]/g, '')}`)} accessibilityRole="button" accessibilityLabel={`Call ${c.name}`} style={[styles.callBtn, { backgroundColor: colors.forest }]}>
            <Txt variant="caption" style={{ color: colors.ivory, fontFamily: fonts.sansMedium }}>Call</Txt>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function AddLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={10}>
      <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansMedium }}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  notice: { backgroundColor: colors.cream, borderRadius: radius.md, padding: space.md },
  everyone: { backgroundColor: colors.forest, borderRadius: radius.pill, paddingVertical: 15, alignItems: 'center', paddingHorizontal: space.lg },
  boundary: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6 },
  idea: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 8 },
  inlineInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: 10,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.charcoal,
  },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, minHeight: 48 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.sage, backgroundColor: colors.paper },
  doneRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 8, minHeight: 44 },
  bar: { width: 4, height: 32, borderRadius: 2 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  callBtn: { borderWidth: 1, borderColor: colors.forest, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 34, justifyContent: 'center' },
});

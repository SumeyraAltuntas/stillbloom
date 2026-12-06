import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, LoadFailed, Screen, SectionLabel, TextLink, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { EditorialPhoto } from '@/components/EditorialPhoto';
import { Segment } from '@/components/form';
import { EventSheet } from '@/components/EventSheet';
import { EveryoneFirstSheet } from '@/components/EveryoneFirstSheet';
import { useKindNote } from '@/components/KindNote';
import { BurnoutSheet, ContactSheet, ReviewSheet, ScaleRow, TaskSheet } from '@/components/CareSheets';
import { CaregivingTab, EventList, SupportTab } from '@/components/CareTabs';
import { useLoad } from '@/lib/useLoad';
import { andSyncReminders } from '@/lib/reminders';
import type { EventKind } from '@/content/kinds';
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
  type ContactDraft,
  type TaskDraft,
  type Wellbeing,
} from '@/db/care';
import { colors, fonts, radius, space } from '@/theme';

const TABS = ['me', 'caring', 'support'] as const;
type Tab = (typeof TABS)[number];

export default function Care() {
  const { data, error, reload, act } = useLoad(loadCare);
  const kindNote = useKindNote();
  // Other screens can open Care on a specific tab (for example Home's gentle check-in).
  const params = useLocalSearchParams<{ tab?: string }>();
  const requested = TABS.find((t) => t === params.tab);
  const [chosenTab, setChosenTab] = useState<Tab>('me');
  const tab = requested ?? chosenTab;
  function setTab(t: Tab) {
    setChosenTab(t);
    if (requested) router.setParams({ tab: undefined });
  }
  const [wb, setWb] = useState<Partial<Wellbeing>>({});
  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);
  const [eventKinds, setEventKinds] = useState<EventKind[]>(['caregiving']);
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [contactDraft, setContactDraft] = useState<ContactDraft | null>(null);
  const [burnout, setBurnout] = useState(false);
  const [review, setReview] = useState(false);
  const [everyone, setEveryone] = useState(false);
  const [boundaryText, setBoundaryText] = useState('');

  if (error) return <LoadFailed what="Care & Balance" onRetry={reload} />;
  if (!data) return <Screen>{null}</Screen>;

  const current: Partial<Wellbeing> = { ...(data.todayWellbeing ?? {}), ...wb };
  const wbComplete = current.energy != null && current.stress != null && current.support != null;
  const wbDirty = Object.keys(wb).length > 0;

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
    const checkin = current as Wellbeing;
    if (await act((db) => saveCheckin(db, 'wellbeing', checkin))) {
      setWb({});
      kindNote.show('Checked in! Thanks for asking yourself.');
    }
  }
  async function addBoundaryText(text: string) {
    if (!text.trim()) return;
    if (await act((db) => addBoundary(db, text))) setBoundaryText('');
  }
  async function quickBreak(minutes: number) {
    const s = new Date();
    s.setMinutes(s.getMinutes() + 5, 0, 0);
    const e = new Date(s.getTime() + minutes * 60000);
    if (await act(andSyncReminders((db) => saveEvent(db, { title: `${minutes}-minute break for me`, kind: 'rest', start: s, end: e, notes: '' })))) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      kindNote.show(`${minutes} minutes, all yours, starting in 5. Enjoy!`);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: 6, marginTop: space.sm }}>
          <Txt variant="label">Care & Balance</Txt>
          <Txt variant="display" accessibilityRole="header">Caring for you, too</Txt>
        </View>

        <EditorialPhoto scene="care" />

        <Txt variant="quote">
          The love you give is beautiful. Here, some of it comes back to you.
        </Txt>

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
            <Paper>
              <SectionLabel>{data.todayWellbeing && !wbDirty ? 'Today’s check-in' : 'How are you holding up?'}</SectionLabel>
              <View style={{ gap: space.lg }}>
                <ScaleRow label="Energy" low="Low" high="Glowing" value={current.energy ?? null} onChange={(v) => setWb({ ...wb, energy: v })} />
                <ScaleRow label="Stress" low="Breezy" high="Hectic" value={current.stress ?? null} onChange={(v) => setWb({ ...wb, stress: v })} />
                <ScaleRow label="Feeling supported" low="Solo" high="Surrounded" value={current.support ?? null} onChange={(v) => setWb({ ...wb, support: v })} />
              </View>
              {wbDirty && <Button title="Save check-in" small onPress={saveWellbeing} disabled={!wbComplete} style={{ alignSelf: 'flex-start', marginTop: space.lg }} />}
              {data.todayWellbeing && !wbDirty && <WellbeingReply w={data.todayWellbeing} onBreak={() => quickBreak(15)} onSupport={() => setTab('support')} />}
            </Paper>

            {/* Breaks & respite */}
            <View>
              <SectionLabel>Breaks & respite</SectionLabel>
              <Paper>
                <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                  <Button title="15 min now" small onPress={() => quickBreak(15)} />
                  <Button title="30 min now" small kind="secondary" onPress={() => quickBreak(30)} />
                  <Button title="Plan respite" small kind="secondary" onPress={() => openEvent(['rest'], 'Respite time')} />
                </View>
                <EventList events={data.restEvents} empty="No breaks booked yet." onPress={editEvent} />
              </Paper>
            </View>

            {/* Own appointments */}
            <View>
              <SectionLabel action={<TextLink label="+ Add" onPress={() => openEvent(['selfcare'])} />}>Your own appointments</SectionLabel>
              <Paper>
                <Txt variant="caption" style={{ marginBottom: space.sm }}>Your check-ups, therapy, haircut, the dentist. Your health commitments matter too.</Txt>
                <EventList events={data.myEvents} empty="Nothing booked for you yet. A massage, maybe?" onPress={editEvent} />
              </Paper>
            </View>

            {/* Boundaries */}
            <View>
              <SectionLabel>My boundaries</SectionLabel>
              <Paper>
                {data.boundaries.length === 0 && <Txt variant="caption" style={{ marginBottom: space.sm }}>Your personal house rules. Tap an idea to keep it.</Txt>}
                {data.boundaries.map((b) => (
                  <View key={b.id} style={styles.boundary}>
                    <Txt variant="hand" style={{ flex: 1 }}>{b.text}</Txt>
                    <Pressable onPress={() => act((db) => deleteBoundary(db, b.id))} accessibilityRole="button" accessibilityLabel={`Remove boundary: ${b.text}`} hitSlop={8}>
                      <Txt variant="caption">✕</Txt>
                    </Pressable>
                  </View>
                ))}
                {data.boundaries.length < 3 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginVertical: space.sm }}>
                    {boundaryIdeas.filter((i) => !data.boundaries.some((b) => b.text === i)).slice(0, 4).map((idea) => (
                      <Pressable key={idea} onPress={() => act((db) => addBoundary(db, idea))} accessibilityRole="button" accessibilityLabel={`Add boundary: ${idea}`} style={styles.idea}>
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
                    placeholderTextColor={colors.muted}
                    style={styles.inlineInput}
                    maxLength={140}
                    accessibilityLabel="New boundary"
                    onSubmitEditing={() => addBoundaryText(boundaryText)}
                    returnKeyType="done"
                  />
                  <Button title="Add" small disabled={!boundaryText.trim()} onPress={() => addBoundaryText(boundaryText)} />
                </View>
              </Paper>
            </View>

            {/* Reflection + review */}
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Pressable style={{ flex: 1 }} onPress={() => setBurnout(true)} accessibilityRole="button">
                <Paper style={{ flex: 1 }}>
                  <Txt variant="heading">Energy check</Txt>
                  <Txt variant="caption" style={{ marginTop: 4 }}>
                    {data.lastBurnout ? `Last reflected ${stamp(data.lastBurnout.day)}` : 'How full is your cup lately?'}
                  </Txt>
                </Paper>
              </Pressable>
              <Pressable style={{ flex: 1 }} onPress={() => setReview(true)} accessibilityRole="button">
                <Paper style={{ flex: 1 }}>
                  <Txt variant="heading">Weekly review</Txt>
                  <Txt variant="caption" style={{ marginTop: 4 }}>
                    {reviewDue(data.lastReview) ? 'Celebrate your week' : `Done ${stamp(data.lastReview!.day)}`}
                  </Txt>
                </Paper>
              </Pressable>
            </View>
            {data.lastReview && data.lastReview.data.need ? (
              <Paper>
                <Txt variant="label">What you said you need this week</Txt>
                <Txt variant="hand" style={{ marginTop: 6 }}>{data.lastReview.data.need}</Txt>
              </Paper>
            ) : null}
          </>
        )}

        {tab === 'caring' && (
          <CaregivingTab
            tasks={data.tasks}
            careEvents={data.careEvents}
            journal={data.journal}
            onCompleteTask={(id) => act((db) => toggleTask(db, id, true))}
            onClearDone={() => act(clearDoneTasks)}
            onEditTask={setTaskDraft}
            onAddEvent={() => openEvent(['caregiving'])}
            onEditEvent={editEvent}
          />
        )}

        {tab === 'support' && <SupportTab contacts={data.contacts} onEditContact={setContactDraft} />}
      </Screen>

      <EventSheet
        draft={eventDraft}
        kinds={eventKinds}
        onSave={async (d) => { if (await act(andSyncReminders((db) => saveEvent(db, d)))) setEventDraft(null); }}
        onDelete={async (id) => { if (await act(andSyncReminders((db) => deleteEvent(db, id)))) setEventDraft(null); }}
        onClose={() => setEventDraft(null)}
      />
      <TaskSheet
        draft={taskDraft}
        onSave={async (d) => { if (await act((db) => saveTask(db, d))) setTaskDraft(null); }}
        onDelete={async (id) => { if (await act((db) => deleteTask(db, id))) setTaskDraft(null); }}
        onClose={() => setTaskDraft(null)}
      />
      <ContactSheet
        draft={contactDraft}
        onSave={async (d) => { if (await act((db) => saveContact(db, d))) setContactDraft(null); }}
        onDelete={async (id) => { if (await act((db) => deleteContact(db, id))) setContactDraft(null); }}
        onClose={() => setContactDraft(null)}
      />
      <BurnoutSheet
        visible={burnout}
        onSave={async (count) => { await act((db) => saveCheckin(db, 'burnout', { count })); }}
        onClose={() => setBurnout(false)}
        onSupport={() => { setBurnout(false); setTab('support'); }}
      />
      <ReviewSheet
        visible={review}
        onSave={async (r) => { if (await act((db) => saveCheckin(db, 'weekly_review', r))) { setReview(false); kindNote.show('Review saved. Here’s to a lovely week ahead.'); } }}
        onClose={() => setReview(false)}
      />
      <EveryoneFirstSheet
        visible={everyone}
        onClose={(res) => { setEveryone(false); if (res) act((db) => logEveryoneFirst(db, res.action, res.accepted)); }}
      />
    </View>
  );
}


function WellbeingReply({ w, onBreak, onSupport }: { w: Wellbeing; onBreak: () => void; onSupport: () => void }) {
  const low = w.energy <= 2 || w.stress >= 4;
  const alone = w.support <= 2;
  return (
    <View style={{ marginTop: space.lg, gap: space.sm }}>
      <Txt variant="hand" style={{ color: colors.forest }}>
        {low && alone
          ? 'A full plate. Lean on your people, and take 15 minutes just for you.'
          : low
            ? 'Your energy is low. A 15-minute break would help.'
            : alone
              ? 'Who would love to hear from you today?'
              : 'You’re holding steady. Keep a little of that energy for yourself.'}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {low && <Button title="Take 15 for me" small onPress={onBreak} />}
        {alone && <Button title="My people" small kind="secondary" onPress={onSupport} />}
      </View>
    </View>
  );
}





const styles = StyleSheet.create({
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
});

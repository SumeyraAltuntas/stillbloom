import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Paper } from '@/components/scrapbook';
import { SectionLabel, TextLink, Txt } from '@/components/ui';
import { kindOf } from '@/content/kinds';
import type { CareTask, Contact, ContactDraft, TaskDraft } from '@/db/care';
import type { EventFull } from '@/db/events';
import { stamp, type Letter } from '@/db/letters';
import { eventWhen } from '@/lib/dates';
import { colors, fonts, radius, space } from '@/theme';

// The Caregiving and Support tabs of Care & Balance. They show data and report what the
// person tapped; the Care screen owns saving and the edit sheets.

/** Caregiving journal entries shown at first, and how many more each "Show more" adds. */
const JOURNAL_PREVIEW = 3;
const JOURNAL_PAGE = 30;

export function CaregivingTab({
  tasks,
  careEvents,
  journal,
  onCompleteTask,
  onClearDone,
  onEditTask,
  onAddEvent,
  onEditEvent,
}: {
  tasks: CareTask[];
  careEvents: EventFull[];
  journal: Letter[];
  onCompleteTask: (id: number) => void;
  onClearDone: () => void;
  onEditTask: (draft: TaskDraft) => void;
  onAddEvent: () => void;
  onEditEvent: (e: EventFull) => void;
}) {
  const [shownCount, setShownCount] = useState(JOURNAL_PREVIEW);
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const shown = journal.slice(0, shownCount);

  return (
    <>
      <Txt variant="caption">For the person you care for. Kept separate from your own wellbeing.</Txt>

      <View>
        {/* A new task defaults to whoever the latest task was for. */}
        <SectionLabel action={<TextLink label="+ Add" onPress={() => onEditTask({ title: '', recipient: tasks[0]?.recipient ?? '', due: null })} />}>
          Caregiving tasks
        </SectionLabel>
        <Paper style={{ paddingVertical: space.sm }}>
          {open.length === 0 && <Txt variant="caption" style={{ paddingVertical: space.md }}>All clear! Nothing on the list.</Txt>}
          {open.map((t) => (
            <View key={t.id} style={styles.taskRow}>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onCompleteTask(t.id);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: false }}
                accessibilityLabel={`Mark done: ${t.title}`}
                hitSlop={8}
                style={styles.box}
              />
              <Pressable
                style={{ flex: 1 }}
                onPress={() => onEditTask({ id: t.id, title: t.title, recipient: t.recipient ?? '', due: t.due_at ? new Date(t.due_at) : null })}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${t.title}`}
              >
                <Txt variant="body">{t.title}</Txt>
                {(t.recipient || t.due_at) && (
                  <Txt variant="caption">{[t.recipient, t.due_at ? eventWhen(t.due_at) : null].filter(Boolean).join(' · ')}</Txt>
                )}
              </Pressable>
            </View>
          ))}
          {done.length > 0 && (
            <View style={styles.doneRow}>
              <Txt variant="caption">{done.length} done</Txt>
              <TextLink label="Clear done" onPress={onClearDone} />
            </View>
          )}
        </Paper>
      </View>

      <View>
        <SectionLabel action={<TextLink label="+ Add" onPress={onAddEvent} />}>Caregiving appointments</SectionLabel>
        <Paper>
          <EventList events={careEvents} empty="No caregiving appointments coming up." onPress={onEditEvent} />
        </Paper>
      </View>

      <View>
        <SectionLabel action={<TextLink label="+ Write" onPress={() => router.push({ pathname: '/letter/[id]', params: { id: 'new', kind: 'care_journal' } })} />}>
          Private caregiving journal
        </SectionLabel>
        <Paper>
          {journal.length === 0 ? (
            <Txt variant="caption">Your private space for the big days, the funny moments and everything in between.</Txt>
          ) : (
            <>
              {shown.map((j) => (
                <Pressable key={j.id} onPress={() => router.push({ pathname: '/letter/[id]', params: { id: String(j.id) } })} accessibilityRole="button" style={{ paddingVertical: 8 }}>
                  <Txt variant="caption">{stamp(j.created_at)}</Txt>
                  <Txt variant="body" numberOfLines={2}>{j.body}</Txt>
                </Pressable>
              ))}
              {journal.length > shownCount ? (
                <TextLink
                  label={`Show older entries (${journal.length - shownCount} more)`}
                  onPress={() => setShownCount((n) => n + JOURNAL_PAGE)}
                  style={{ paddingTop: space.sm, alignSelf: 'flex-start' }}
                />
              ) : (
                journal.length > JOURNAL_PREVIEW && (
                  <TextLink label="Show fewer" onPress={() => setShownCount(JOURNAL_PREVIEW)} style={{ paddingTop: space.sm, alignSelf: 'flex-start' }} />
                )
              )}
            </>
          )}
        </Paper>
      </View>
    </>
  );
}

export function SupportTab({ contacts, onEditContact }: { contacts: Contact[]; onEditContact: (draft: ContactDraft) => void }) {
  const backups = contacts.filter((c) => c.is_backup);
  const network = contacts.filter((c) => !c.is_backup);
  const blank = (isBackup: boolean): ContactDraft => ({ name: '', role: '', phone: '', isBackup, notes: '' });

  return (
    <>
      <Txt variant="caption">Your crew: the people who cheer you on and step in so you can have a day off.</Txt>
      <View>
        <SectionLabel action={<TextLink label="+ Add" onPress={() => onEditContact(blank(true))} />}>Backup caregivers</SectionLabel>
        <Paper>
          {backups.length === 0 ? (
            <Txt variant="caption">Who could step in so you can enjoy a day off? Even one name is a win.</Txt>
          ) : (
            backups.map((c) => <ContactRow key={c.id} c={c} onEdit={() => onEditContact(toContactDraft(c))} />)
          )}
        </Paper>
      </View>
      <View>
        <SectionLabel action={<TextLink label="+ Add" onPress={() => onEditContact(blank(false))} />}>Support network</SectionLabel>
        <Paper>
          {network.length === 0 ? (
            <Txt variant="caption">Friends, family, neighbors, your doctor, your group chat. Your favorite people.</Txt>
          ) : (
            network.map((c) => <ContactRow key={c.id} c={c} onEdit={() => onEditContact(toContactDraft(c))} />)
          )}
        </Paper>
      </View>
      <Paper>
        <Txt variant="label" style={{ color: colors.charcoal }}>You deserve support too</Txt>
        <Txt variant="body" style={{ marginTop: 6 }}>
          Leaning on others is a strength. A friend, your doctor, a counselor or a caregiver group can make the load feel lighter, and remind you that you are not alone.
        </Txt>
      </Paper>
    </>
  );
}

/** Upcoming events with their color bar; used on several Care tabs. */
export function EventList({ events, empty, onPress }: { events: EventFull[]; empty: string; onPress: (e: EventFull) => void }) {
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

function toContactDraft(c: Contact): ContactDraft {
  return { id: c.id, name: c.name, role: c.role ?? '', phone: c.phone ?? '', isBackup: !!c.is_backup, notes: c.notes ?? '' };
}

/** Keeps only digits and "+", so tel: and sms: links always work. */
function dialable(phone: string) {
  return phone.replace(/[^0-9+]/g, '');
}

function ContactRow({ c, onEdit }: { c: Contact; onEdit: () => void }) {
  const phone = c.phone ? dialable(c.phone) : '';
  return (
    <View style={styles.contact}>
      <Pressable style={{ flex: 1 }} onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Edit ${c.name}`}>
        <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{c.name}</Txt>
        {c.role ? <Txt variant="caption">{c.role}</Txt> : null}
        {c.notes ? <Txt variant="caption" numberOfLines={1}>{c.notes}</Txt> : null}
      </Pressable>
      {phone !== '' && (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Pressable onPress={() => Linking.openURL(`sms:${phone}`)} accessibilityRole="button" accessibilityLabel={`Text ${c.name}`} style={styles.callBtn}>
            <Txt variant="link">Text</Txt>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(`tel:${phone}`)} accessibilityRole="button" accessibilityLabel={`Call ${c.name}`} style={[styles.callBtn, { backgroundColor: colors.forest }]}>
            <Txt variant="caption" style={{ color: colors.ivory, fontFamily: fonts.sansMedium }}>Call</Txt>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, minHeight: 48 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.control, backgroundColor: colors.paper },
  doneRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 8, minHeight: 44 },
  bar: { width: 4, height: 32, borderRadius: 2 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  callBtn: { borderWidth: 1, borderColor: colors.forest, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 34, justifyContent: 'center' },
});

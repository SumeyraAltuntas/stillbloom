import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, TextInput, useColorScheme, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useKindNote } from '@/components/KindNote';
import { Button, Screen, SectionLabel, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { Chips, ErrorText, Field, Segment, Toggle } from '@/components/form';
import { clearSetting, getSetting, setSetting } from '@/db/home';
import { eraseAll } from '@/db/account';
import { BackupError, restoreBackup, saveBackup } from '@/lib/backup';
import { cleanUpAfterErase } from '@/lib/cleanup';
import { canLock, lockMethodName, saveAppLock, useAppLockEnabled, verifyOwner } from '@/lib/appLock';
import { askPermission, defaultPrefs, loadPrefs, permissionStatus, rescheduleAll, savePrefs, type ReminderPrefs } from '@/lib/reminders';
import { BRAND } from '@/content/brand';
import { colors, fonts, radius, space, usePalette } from '@/theme';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function timeDate(h: number, m: number) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export default function Settings() {
  const kindNote = useKindNote();
  const lockOn = useAppLockEnabled();
  const [lockName, setLockName] = useState('Face ID');
  useEffect(() => {
    lockMethodName().then(setLockName).catch(() => {});
  }, []);
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [nameSaved, setNameSaved] = useState(false);
  const [prefs, setPrefs] = useState<ReminderPrefs>(defaultPrefs);
  const [perm, setPerm] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [scheduled, setScheduled] = useState<number | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [erasing, setErasing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setName((await getSetting(db, 'name')) ?? '');
      setPrefs(await loadPrefs(db));
      setPerm(await permissionStatus());
    })().catch(() => setMessage('Your settings couldn’t be loaded just now. Please try again.'));
  }, [db]);

  // Coming back from iPhone Settings (where notifications may have been turned on or off):
  // show the current permission and bring the scheduled reminders in line with it.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      permissionStatus()
        .then(async (p) => {
          setPerm(p);
          setScheduled(await rescheduleAll(db));
        })
        .catch(() => {});
    });
    return () => sub.remove();
  }, [db]);

  async function update(next: ReminderPrefs) {
    const turningOn = Object.values(next).some((v) => v.on);
    if (turningOn && perm !== 'granted') {
      const ok = await askPermission();
      setPerm(ok ? 'granted' : await permissionStatus());
      if (!ok) {
        setMessage(`Notifications are turned off for ${BRAND.name} in your iPhone settings, so reminders can’t appear yet.`);
        return;
      }
    }
    setPrefs(next);
    setMessage(null);
    try {
      await savePrefs(db, next);
      setScheduled(await rescheduleAll(db));
    } catch {
      setMessage('Your reminder settings didn’t save. Please try again.');
    }
  }

  async function saveName() {
    const n = name.trim();
    if (n.length > 40) return;
    try {
      if (n) await setSetting(db, 'name', n);
      else await clearSetting(db, 'name'); // a name is optional
      setNameSaved(true);
    } catch {
      kindNote.show('Your name didn’t save. Please try again.');
    }
  }

  async function toggleLock(on: boolean) {
    if (on && !(await canLock())) {
      kindNote.show('Set up Face ID or a passcode in iPhone Settings first.');
      return;
    }
    // Confirm it's really you, both to turn it on and to turn it off.
    if (!(await verifyOwner(on ? 'Turn on app lock' : 'Turn off app lock'))) return;
    try {
      await saveAppLock(db, on);
    } catch {
      kindNote.show('That didn’t save. Please try again.');
    }
  }

  async function doBackup() {
    try {
      await saveBackup(db);
    } catch {
      kindNote.show('The backup didn’t work. Please try again.');
    }
  }

  async function doRestore() {
    try {
      if (!(await restoreBackup(db))) return;
      kindNote.show('Welcome back. Your backup is restored.');
      router.dismissAll();
      router.replace('/');
    } catch (e) {
      kindNote.show(e instanceof BackupError ? e.message : 'The backup couldn’t be restored, so nothing was changed.');
    }
  }

  async function doErase() {
    setErasing(true);
    try {
      await eraseAll(db);
    } catch {
      // The erase runs as one transaction, so a failure here really did leave everything in place.
      setErasing(false);
      kindNote.show('Erasing didn’t finish, so nothing was deleted. Please try again.');
      return;
    }
    // Everything you wrote is erased. Now clear reminders (upcoming and delivered) and any
    // temporary backup files. If that doesn't finish, say so; it's retried on the next launch.
    await saveAppLock(db, false).catch(() => {});
    const cleared = await cleanUpAfterErase(db);
    router.dismissAll();
    router.replace('/welcome');
    if (!cleared) {
      kindNote.show('Everything you wrote is erased. Some reminders couldn’t be cleared yet; that will finish next time you open the app.');
    }
  }

  return (
    <Screen header>

      {/* Name */}
      <Paper>
        <Field label="Your name" value={name} onChangeText={(t) => { setName(t); setNameSaved(false); }} maxLength={40} onSubmitEditing={saveName} returnKeyType="done" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md }}>
          <Button title="Save" small onPress={saveName} disabled={!name.trim()} />
          {nameSaved && <Txt variant="caption" style={{ color: colors.forest }}>Saved.</Txt>}
        </View>
      </Paper>

      {/* Reminders */}
      <View>
        <SectionLabel>Gentle reminders</SectionLabel>
        <Paper style={{ gap: space.md }}>
          <Txt variant="caption" style={{ color: colors.charcoal }}>
            All off by default. {BRAND.name} only asks for notification permission when you turn one on, and reminders are scheduled on this phone only.
          </Txt>
          {perm === 'denied' && (
            <View style={styles.warn}>
              <Txt variant="caption" style={{ color: colors.charcoal }}>Notifications are off for {BRAND.name} in iPhone Settings.</Txt>
              <Button title="Open iPhone Settings" small kind="secondary" onPress={() => Linking.openSettings()} style={{ alignSelf: 'flex-start' }} />
            </View>
          )}
          {message && <ErrorText>{message}</ErrorText>}

          <Toggle label="Personal breaks" hint={`Every ${prefs.breaks.everyHours} hours, ${prefs.breaks.from}:00–${prefs.breaks.to}:00`} value={prefs.breaks.on} onChange={(on) => update({ ...prefs, breaks: { ...prefs.breaks, on } })} />
          {prefs.breaks.on && (
            <Segment<'2' | '3' | '4'>
              options={[{ key: '2', label: 'Every 2h' }, { key: '3', label: 'Every 3h' }, { key: '4', label: 'Every 4h' }]}
              value={String(prefs.breaks.everyHours) as '2' | '3' | '4'}
              onChange={(v) => update({ ...prefs, breaks: { ...prefs.breaks, everyHours: Number(v) as 2 | 3 | 4 } })}
            />
          )}
          <Toggle label="Water" hint="10:30, 1:30 and 4:30" value={prefs.water.on} onChange={(on) => update({ ...prefs, water: { on } })} />
          <Toggle label="Meals" hint="Lunch at 12:30, dinner at 6:30" value={prefs.meals.on} onChange={(on) => update({ ...prefs, meals: { on } })} />

          <Toggle label="Morning rituals" value={prefs.morning.on} onChange={(on) => update({ ...prefs, morning: { ...prefs.morning, on } })} />
          {prefs.morning.on && (
            <TimeRow value={timeDate(prefs.morning.hour, prefs.morning.minute)} onChange={(d) => update({ ...prefs, morning: { on: true, hour: d.getHours(), minute: d.getMinutes() } })} />
          )}
          <Toggle label="Evening wind-down" value={prefs.evening.on} onChange={(on) => update({ ...prefs, evening: { ...prefs.evening, on } })} />
          {prefs.evening.on && (
            <TimeRow value={timeDate(prefs.evening.hour, prefs.evening.minute)} onChange={(d) => update({ ...prefs, evening: { on: true, hour: d.getHours(), minute: d.getMinutes() } })} />
          )}

          <Toggle label="Weekly check-in" hint={`${weekdays[prefs.weekly.weekday - 1]} at ${prefs.weekly.hour > 12 ? prefs.weekly.hour - 12 : prefs.weekly.hour}${prefs.weekly.hour >= 12 ? 'pm' : 'am'}`} value={prefs.weekly.on} onChange={(on) => update({ ...prefs, weekly: { ...prefs.weekly, on } })} />
          {prefs.weekly.on && (
            <>
              <Chips
                options={weekdays.map((w, i) => ({ key: String(i + 1), label: w }))}
                value={String(prefs.weekly.weekday)}
                onChange={(v) => update({ ...prefs, weekly: { ...prefs.weekly, weekday: Number(v) } })}
              />
              <TimeRow value={timeDate(prefs.weekly.hour, 0)} onChange={(d) => update({ ...prefs, weekly: { ...prefs.weekly, hour: d.getHours() } })} />
            </>
          )}

          <Toggle label="Appointments & plans" hint="Before calendar events. Titles never show on the lock screen." value={prefs.events.on} onChange={(on) => update({ ...prefs, events: { ...prefs.events, on } })} />
          {prefs.events.on && (
            <Segment<'15' | '30' | '60'>
              options={[{ key: '15', label: '15 min' }, { key: '30', label: '30 min' }, { key: '60', label: '1 hour' }]}
              value={String(prefs.events.minutesBefore) as '15' | '30' | '60'}
              onChange={(v) => update({ ...prefs, events: { ...prefs.events, minutesBefore: Number(v) as 15 | 30 | 60 } })}
            />
          )}
          {scheduled != null && <Txt variant="caption">{scheduled === 0 ? 'No reminders scheduled.' : `${scheduled} reminders scheduled on this phone.`}</Txt>}
        </Paper>
      </View>

      {/* Privacy */}
      <View>
        <SectionLabel>Privacy</SectionLabel>
        <Paper style={{ gap: space.sm }}>
          <Toggle
            label={`Lock with ${lockName}`}
            hint="Asks when you open the app, and after a minute away. Also hides your entries in the app switcher."
            value={lockOn === true}
            onChange={toggleLock}
          />
          <Txt variant="body">Everything in {BRAND.name} is stored on your iPhone. There is no account, no tracking and no analytics, and nothing is ever sent to us. If iCloud Backup is on, your entries are included in your iPhone’s backup, so they come with you to a new phone.</Txt>
          <Txt variant="caption">
            {BRAND.name} is a gentle companion for everyday care. It isn’t a medical record or medical advice, and it isn’t meant for emergencies. If you ever need urgent help, please contact your local emergency services.
          </Txt>
        </Paper>
      </View>

      {/* Data */}
      <View>
        <SectionLabel>Your data</SectionLabel>
        <Paper style={{ gap: space.md }}>
          <Txt variant="caption">
            Save a backup file of everything to Files or iCloud Drive. You can restore it later, on this phone or a new one.
          </Txt>
          <Button title="Save a backup" kind="secondary" onPress={doBackup} />
          <Button title="Restore from a backup" kind="ghost" onPress={doRestore} />
        </Paper>
      </View>

      <Paper style={{ gap: space.md }}>
        <Txt variant="heading">Erase everything</Txt>
        <Txt variant="caption" style={{ color: colors.charcoal }}>
          This permanently deletes all rituals, moods, joys, letters, caregiving records, contacts and reminders from this phone. It cannot be undone. Consider saving a backup first.
        </Txt>
        <Txt variant="label" nativeID="eraseLabel">Type ERASE to confirm</Txt>
        <TextInput
          value={confirmText}
          onChangeText={setConfirmText}
          autoCapitalize="characters"
          style={styles.input}
          accessibilityLabelledBy="eraseLabel"
          accessibilityLabel="Type ERASE to confirm"
        />
        <Button title="Erase all my data" onPress={doErase} disabled={confirmText.trim() !== 'ERASE' || erasing} style={{ backgroundColor: colors.danger }} />
      </Paper>

      <Txt variant="caption" style={{ textAlign: 'center', marginTop: space.lg }}>{BRAND.name} · {BRAND.tagline}</Txt>
    </Screen>
  );
}

function TimeRow({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const pal = usePalette();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Txt variant="caption">At</Txt>
      <DateTimePicker value={value} mode="time" display="compact" minuteInterval={5} accentColor={pal.forest} themeVariant={scheme} onValueChange={(_e, d) => onChange(d)} />
    </View>
  );
}

const styles = StyleSheet.create({
  warn: { backgroundColor: colors.paper, borderRadius: radius.md, padding: space.md, gap: space.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 12,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.charcoal,
  },
});

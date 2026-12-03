import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { BackHeader, Button, Screen, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { Sprig } from '@/components/icons';
import { Chips, DeleteConfirm, ErrorText, Field } from '@/components/form';
import {
  deleteLetter,
  getLetter,
  kindLabel,
  letterKinds,
  openWhenTopics,
  saveLetter,
  stamp,
  validateLetter,
  type Letter,
  type LetterDraft,
  type LetterKind,
} from '@/db/letters';
import { colors, space } from '@/theme';

export default function LetterScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string; kind?: string }>();
  const isNew = params.id === 'new';
  const [letter, setLetter] = useState<Letter | null>(null);
  const [mode, setMode] = useState<'read' | 'edit'>(isNew ? 'edit' : 'read');
  const [d, setD] = useState<LetterDraft>({
    kind: (params.kind as LetterKind) || 'journal',
    title: '',
    body: '',
    openWhen: '',
  });
  const [customTopic, setCustomTopic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (isNew) return;
    let alive = true;
    getLetter(db, Number(params.id)).then((l) => {
      if (!alive) return;
      if (!l) return setMissing(true);
      setLetter(l);
      setD({ id: l.id, kind: l.kind, title: l.title ?? '', body: l.body, openWhen: l.open_when ?? '' });
      setCustomTopic(!!l.open_when && !openWhenTopics.includes(l.open_when));
    });
    return () => {
      alive = false;
    };
  }, [db, isNew, params.id]);

  const set = (patch: Partial<LetterDraft>) => {
    setD((cur) => ({ ...cur, ...patch }));
    setError(null);
  };

  async function save() {
    const err = validateLetter(d);
    if (err) return setError(err);
    setBusy(true);
    try {
      await saveLetter(db, d);
      router.back();
    } catch {
      setError('That did not save. Please try again.');
      setBusy(false);
    }
  }

  async function remove() {
    if (d.id == null) return;
    await deleteLetter(db, d.id);
    router.back();
  }

  if (missing) {
    return (
      <Screen>
        <BackHeader title="Not found" onBack={() => router.back()} />
        <Txt variant="body">This entry no longer exists.</Txt>
      </Screen>
    );
  }

  // Reading view
  if (mode === 'read') {
    if (!letter) return <Screen><Txt variant="hand" style={{ marginTop: 40 }}>Opening…</Txt></Screen>;
    const isOpenWhen = letter.kind === 'open_when';
    return (
      <Screen>
        <BackHeader title={isOpenWhen ? `Open when ${letter.open_when}` : letter.title || kindLabel(letter.kind)} eyebrow={kindLabel(letter.kind)} onBack={() => router.back()} />
        <Txt variant="caption">{stamp(letter.created_at)}</Txt>
        {isOpenWhen && (
          <Txt variant="hand" style={{ fontSize: 21, color: colors.forest }}>You wrote this for a moment just like this one.</Txt>
        )}
        <Paper tone={letter.kind === 'affirmation' ? 'sage' : isOpenWhen ? 'butter' : letter.kind === 'letter' ? 'blush' : 'paper'}>
          <Txt variant={letter.kind === 'affirmation' ? 'quote' : 'body'} style={{ fontSize: letter.kind === 'affirmation' ? 24 : 17, lineHeight: letter.kind === 'affirmation' ? 32 : 27 }} selectable>
            {letter.body}
          </Txt>
        </Paper>
        <View style={{ alignItems: 'center' }}>
          <Sprig size={44} />
        </View>
        <Button title="Edit" kind="secondary" onPress={() => setMode('edit')} />
      </Screen>
    );
  }

  const isCare = d.kind === 'care_journal';
  const prompt = isCare ? 'How are you, really, in all of this?' : letterKinds.find((k) => k.key === d.kind)?.prompt;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <BackHeader title={isNew ? 'New entry' : 'Edit entry'} eyebrow={isCare ? 'Private caregiving journal' : 'Letters to Self'} onBack={() => (isNew || !letter ? router.back() : setMode('read'))} />

        {isNew && !isCare && (
          <Chips label="Kind" options={letterKinds.map((k) => ({ key: k.key, label: k.label }))} value={d.kind as never} onChange={(k) => set({ kind: k })} />
        )}

        {d.kind === 'open_when' ? (
          <View style={{ gap: space.md }}>
            <Chips
              label="Open when…"
              options={[...openWhenTopics.map((t) => ({ key: t, label: t })), { key: '__custom', label: 'Something else' }]}
              value={customTopic ? '__custom' : d.openWhen || null}
              onChange={(t) => {
                if (t === '__custom') {
                  setCustomTopic(true);
                  set({ openWhen: '' });
                } else {
                  setCustomTopic(false);
                  set({ openWhen: t });
                }
              }}
            />
            {customTopic && <Field label="Open when…" value={d.openWhen} onChangeText={(t) => set({ openWhen: t })} placeholder="e.g. it’s my birthday" maxLength={60} />}
          </View>
        ) : d.kind !== 'affirmation' ? (
          <Field label="Title (optional)" value={d.title} onChangeText={(t) => set({ title: t })} placeholder={stamp(new Date().toISOString())} maxLength={120} />
        ) : null}

        <Field
          label={d.kind === 'affirmation' ? 'Your affirmation' : 'Your words'}
          value={d.body}
          onChangeText={(t) => set({ body: t })}
          placeholder={prompt}
          multiline
          style={styles.body}
          autoFocus={isNew}
        />

        {error && <ErrorText>{error}</ErrorText>}
        <Button title="Save" onPress={save} disabled={busy} />
        {!isNew && <DeleteConfirm what="entry" onDelete={remove} />}
        <Txt variant="caption" style={{ textAlign: 'center' }}>Private. Stored only on this phone.</Txt>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { minHeight: 240, fontSize: 17, lineHeight: 26 },
});

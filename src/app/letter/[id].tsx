import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, PageTitle, Screen, Txt } from '@/components/ui';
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
import { libraryLetter, type LibraryLetter } from '@/content/library';
import { BRAND } from '@/content/brand';
import { colors, fonts, space } from '@/theme';

export default function LetterScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string; kind?: string; title?: string }>();
  const isNew = params.id === 'new';
  const lib = libraryLetter(params.id);
  const [letter, setLetter] = useState<Letter | null>(null);
  const [mode, setMode] = useState<'read' | 'edit'>(isNew ? 'edit' : 'read');
  const [d, setD] = useState<LetterDraft>({
    kind: (params.kind as LetterKind) || 'journal',
    title: params.title ?? '',
    body: '',
    openWhen: '',
  });
  const [customTopic, setCustomTopic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (isNew || lib) return;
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
  }, [db, isNew, lib, params.id]);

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
    try {
      await deleteLetter(db, d.id);
      router.back();
    } catch {
      setError('That did not delete. Please try again.');
    }
  }

  if (lib) return <LibraryRead lib={lib} />;

  if (missing) {
    return (
      <Screen header>
        <PageTitle title="Not found" />
        <Txt variant="body">This entry no longer exists.</Txt>
      </Screen>
    );
  }

  // Reading view
  if (mode === 'read') {
    if (!letter) return <Screen header>{null}</Screen>;
    const isOpenWhen = letter.kind === 'open_when';
    return (
      <Screen header>
        <PageTitle title={isOpenWhen ? `Open when ${letter.open_when}` : letter.title || kindLabel(letter.kind)} eyebrow={kindLabel(letter.kind)} />
        <Txt variant="caption">{stamp(letter.created_at)}</Txt>
        {isOpenWhen && (
          <Txt variant="hand" style={{ color: colors.forest }}>You wrote this for a moment just like this one.</Txt>
        )}
        <Paper>
          <Txt variant={letter.kind === 'affirmation' ? 'quote' : 'body'} selectable>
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
      <Screen header>
        <PageTitle title={isNew ? 'New entry' : 'Edit entry'} eyebrow={isCare ? 'Private caregiving journal' : 'Letters to Self'} />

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
        {!isNew && letter && <Button title="Cancel" kind="ghost" onPress={() => setMode('read')} />}
        {!isNew && <DeleteConfirm what="entry" onDelete={remove} />}
        <Txt variant="caption" style={{ textAlign: 'center' }}>Private. Stored only on this phone.</Txt>
      </Screen>
    </KeyboardAvoidingView>
  );
}

function LibraryRead({ lib }: { lib: LibraryLetter }) {
  return (
    <Screen header>
      <PageTitle title={lib.title} eyebrow={lib.kind === 'open_when' ? 'Open when…' : `A love letter from ${BRAND.name}`} />
      <Paper>
        <Txt variant="body" style={{ fontFamily: fonts.serif }} selectable>
          {lib.body}
        </Txt>
      </Paper>
      <View style={{ alignItems: 'center' }}>
        <Sprig size={44} />
      </View>
      <Button
        title="Write back to yourself"
        kind="secondary"
        onPress={() => router.replace({ pathname: '/letter/[id]', params: { id: 'new', kind: 'letter', title: `Reply: ${lib.title}` } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { minHeight: 240, fontSize: 16, lineHeight: 24 },
});

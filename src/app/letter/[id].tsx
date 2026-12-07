import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, PageTitle, Screen, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { Sprig } from '@/components/icons';
import { Chips, DeleteConfirm, ErrorText, Field } from '@/components/form';
import {
  clearDraft,
  deleteLetter,
  draftKey,
  loadDraft,
  saveDraft,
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

function toDraft(l: Letter): LetterDraft {
  return { id: l.id, kind: l.kind, title: l.title ?? '', body: l.body, openWhen: l.open_when ?? '' };
}

function sameDraft(a: LetterDraft, b: LetterDraft) {
  return a.kind === b.kind && a.title === b.title && a.body === b.body && a.openWhen === b.openWhen;
}

export default function LetterScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string; kind?: string; title?: string }>();
  const isNew = params.id === 'new';
  const lib = libraryLetter(params.id);
  const [letter, setLetter] = useState<Letter | null>(null);
  const [mode, setMode] = useState<'read' | 'edit'>(isNew ? 'edit' : 'read');
  const [blank] = useState<LetterDraft>(() => ({
    kind: (params.kind as LetterKind) || 'journal',
    title: params.title ?? '',
    body: '',
    openWhen: '',
  }));
  const [d, setD] = useState<LetterDraft>(blank);
  const [customTopic, setCustomTopic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const key = draftKey(isNew ? 'new' : Number(params.id), blank.kind);

  // Unsaved words are precious: ask before leaving them behind.
  const baseline = letter ? toDraft(letter) : blank;
  const dirty = mode === 'edit' && !sameDraft(d, baseline);
  const [discarding, setDiscarding] = useState(false);
  const allowLeave = usePreventRemove(dirty && !discarding, ({ repeat }) => {
    Alert.alert('Discard this entry?', 'Your words haven’t been saved yet.', [
      { text: 'Keep writing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setDiscarding(true); // per the hook's docs: stop preventing, then repeat the blocked action
          clearDraft(db).catch(() => {});
          repeat();
        },
      },
    ]);
  });

  useEffect(() => {
    if (lib) return;
    let alive = true;
    (async () => {
      try {
        const l = isNew ? null : await getLetter(db, Number(params.id));
        if (!alive) return;
        if (!isNew && !l) return setMissing(true);
        const saved = l ? toDraft(l) : blank;
        if (l) {
          setLetter(l);
          setCustomTopic(!!l.open_when && !openWhenTopics.includes(l.open_when));
        }
        // Words that weren't saved last time (the app was closed mid-entry) come back here.
        const draft = await loadDraft(db, key).catch(() => null);
        if (!alive) return;
        if (draft && !sameDraft(draft, saved)) {
          setD({ ...draft, id: saved.id });
          setCustomTopic(draft.kind === 'open_when' && !!draft.openWhen && !openWhenTopics.includes(draft.openWhen));
          setMode('edit');
          setRecovered(true);
        } else {
          setD(saved);
        }
      } catch {
        if (alive) setLoadFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [db, isNew, lib, params.id, key, blank]);

  // Keep unsaved words safe on this iPhone as you type, in case the app is closed before Save.
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => saveDraft(db, key, d).catch(() => {}), 800);
    return () => clearTimeout(t);
  }, [db, key, d, dirty]);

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
      await clearDraft(db).catch(() => {});
      allowLeave();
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
      await clearDraft(db).catch(() => {});
      allowLeave();
      router.back();
    } catch {
      setError('That did not delete. Please try again.');
    }
  }

  if (lib) return <LibraryRead lib={lib} />;

  if (loadFailed) {
    return (
      <Screen header>
        <PageTitle title="Couldn’t open this entry" />
        <Txt variant="body">Something went wrong while opening it. Your entry is still saved. Please go back and try again.</Txt>
      </Screen>
    );
  }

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

        {recovered && (
          <Txt variant="caption" style={{ color: colors.forest }} accessibilityLiveRegion="polite">
            {isNew ? 'We kept the words you hadn’t saved yet. Save to keep them.' : 'We kept the words you hadn’t saved yet. Save to keep them, or Cancel to let them go.'}
          </Txt>
        )}
        {error && <ErrorText>{error}</ErrorText>}
        <Button title="Save" onPress={save} disabled={busy} />
        {!isNew && letter && (
          <Button
            title="Cancel"
            kind="ghost"
            onPress={() => {
              // Throw away unsaved changes so they don't come back on the next Edit.
              setD(toDraft(letter));
              setCustomTopic(!!letter.open_when && !openWhenTopics.includes(letter.open_when));
              setError(null);
              setRecovered(false);
              clearDraft(db).catch(() => {});
              setMode('read');
            }}
          />
        )}
        {!isNew && <DeleteConfirm what="entry" onDelete={remove} />}
        <Txt variant="caption" style={{ textAlign: 'center' }}>Private. Saved on your iPhone.</Txt>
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

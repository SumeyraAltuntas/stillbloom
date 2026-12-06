import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import { Button, Screen, SectionLabel, TextLink, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { EditorialPhoto } from '@/components/EditorialPhoto';
import { Sprig, StarMark } from '@/components/icons';
import { useLoad } from '@/lib/useLoad';
import { useDebounced } from '@/lib/useDebounced';
import { dayOfYear } from '@/lib/dates';
import { affirmations as libraryAffirmations, journalPrompts, loveLetters, openWhenLetters } from '@/content/library';
import { getFavorites, kindLabel, LETTER_PAGE, letterKinds, listLetters, stamp, toggleFavorite, type Letter, type LetterKind } from '@/db/letters';
import { BRAND } from '@/content/brand';
import { colors, fonts, radius, space } from '@/theme';

type Envelope = { id: string; topic: string; mine: boolean };

export default function Letters() {
  const [kind, setKind] = useState<LetterKind | null>(null);
  const [typed, setTyped] = useState('');
  const q = useDebounced(typed, 250); // search once typing pauses
  const [shown, setShown] = useState(LETTER_PAGE);
  const { data, error, reload, act } = useLoad(async (db) => {
    const [list, ownOpenWhen, ownAffirmations, favorites] = await Promise.all([
      // One extra row tells us whether there are more to show.
      listLetters(db, { kind, q, preview: true, limit: shown + 1 }),
      listLetters(db, { kind: 'open_when', preview: true }),
      listLetters(db, { kind: 'affirmation' }),
      getFavorites(db),
    ]);
    return { list, ownOpenWhen, ownAffirmations, favorites };
  });

  useEffect(() => {
    reload();
  }, [kind, q, shown, reload]);

  const [affIndex, setAffIndex] = useState(() => dayOfYear());
  const [favOnly, setFavOnly] = useState(false);
  const [promptShift, setPromptShift] = useState(0);

  const allAffirmations = [
    ...libraryAffirmations,
    ...(data?.ownAffirmations ?? []).map((a) => ({ id: `own-${a.id}`, text: a.body })),
  ];
  const favs = data?.favorites ?? [];
  const affPool = favOnly ? allAffirmations.filter((a) => favs.includes(a.id)) : allAffirmations;
  const affirmation = affPool.length ? affPool[affIndex % affPool.length] : null;
  const prompt = journalPrompts[(dayOfYear() + promptShift) % journalPrompts.length];

  const envelopes: Envelope[] = [
    ...(data?.ownOpenWhen ?? []).map((l) => ({ id: String(l.id), topic: l.open_when ?? '', mine: true })),
    ...openWhenLetters.map((l) => ({ id: l.id, topic: l.topic ?? '', mine: false })),
  ];

  function write(k: LetterKind, title?: string) {
    router.push({ pathname: '/letter/[id]', params: title ? { id: 'new', kind: k, title } : { id: 'new', kind: k } });
  }

  async function onFav(id: string) {
    Haptics.selectionAsync();
    await act((db) => toggleFavorite(db, id));
  }

  return (
    <Screen>
      <View style={{ gap: 6, marginTop: space.sm }}>
        <Txt variant="label">Letters to Self</Txt>
        <Txt variant="display" accessibilityRole="header">Words for you</Txt>
      </View>

      <EditorialPhoto scene="letters" />

      <Txt variant="quote">Letters, affirmations and little notes, ready whenever you need them.</Txt>

      {/* Open when */}
      <View style={{ gap: space.sm }}>
        <SectionLabel>Open when…</SectionLabel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.page }}>
          {envelopes.map((e) => (
            <EnvelopeCard key={e.id} e={e} />
          ))}
          <Pressable
            onPress={() => write('open_when')}
            accessibilityRole="button"
            accessibilityLabel="Write your own open-when letter"
            style={({ pressed }) => [styles.envelope, styles.envelopeAdd, pressed && { opacity: 0.7 }]}
          >
            <Txt variant="heading" style={{ color: colors.forest }}>+</Txt>
            <Txt variant="caption" style={{ textAlign: 'center', color: colors.forest }}>Write your own</Txt>
          </Pressable>
        </ScrollView>
      </View>

      {/* Affirmations */}
      <View>
        <SectionLabel
          action={
            <Pressable onPress={() => { setFavOnly((f) => !f); setAffIndex(0); }} accessibilityRole="button" accessibilityState={{ selected: favOnly }} hitSlop={8}>
              <Txt variant="link">
                {favOnly ? 'Show all' : `Favorites${favs.length ? ` (${favs.length})` : ''}`}
              </Txt>
            </Pressable>
          }
        >
          Affirmations
        </SectionLabel>
        <Paper style={{ minHeight: 150, justifyContent: 'space-between' }}>
          {affirmation ? (
            <>
              <Txt variant="quote">{affirmation.text}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg }}>
                <Pressable
                  onPress={() => onFav(affirmation.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: favs.includes(affirmation.id) }}
                  accessibilityLabel={favs.includes(affirmation.id) ? 'Remove from favorites' : 'Add to favorites'}
                  hitSlop={10}
                >
                  <Heart filled={favs.includes(affirmation.id)} />
                </Pressable>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Button title="+ My own" small kind="secondary" onPress={() => write('affirmation')} />
                  <Button title="Next" small onPress={() => { Haptics.selectionAsync(); setAffIndex((i) => i + 1); }} />
                </View>
              </View>
            </>
          ) : (
            <Txt variant="hand">No favorites yet. Tap the heart on any affirmation you love.</Txt>
          )}
        </Paper>
      </View>

      {/* Love letters */}
      <View style={{ gap: space.sm }}>
        <SectionLabel>Love letters to you</SectionLabel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.page }}>
          {loveLetters.map((l) => (
            <Pressable
              key={l.id}
              onPress={() => router.push({ pathname: '/letter/[id]', params: { id: l.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Love letter: ${l.title}`}
              style={({ pressed }) => [styles.loveCard, pressed && { transform: [{ scale: 0.97 }] }]}
            >
              <Txt variant="label" style={{ color: colors.terracottaText }}>From {BRAND.name}</Txt>
              <Txt variant="heading">{l.title}</Txt>
              <Txt variant="caption" numberOfLines={2}>{l.body.split('\n').filter(Boolean)[1]}</Txt>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Journal prompt */}
      <Paper>
        <SectionLabel
          action={
            <Pressable onPress={() => setPromptShift((n) => n + 1)} accessibilityRole="button" accessibilityLabel="Another prompt" hitSlop={8}>
              <Txt variant="link">Another</Txt>
            </Pressable>
          }
        >
          Today’s journal prompt
        </SectionLabel>
        <Txt variant="title">{prompt}</Txt>
        <Button title="Write about this" small style={{ alignSelf: 'flex-start', marginTop: space.lg }} onPress={() => write('journal', prompt)} />
      </Paper>

      {/* Your own words */}
      <View style={{ gap: space.md }}>
        <SectionLabel>Your own words</SectionLabel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.page }}>
          {letterKinds.map((k, i) => (
            <Pressable
              key={k.key}
              onPress={() => write(k.key)}
              accessibilityRole="button"
              accessibilityLabel={`Write a new ${k.label}`}
              style={({ pressed }) => [styles.writeBtn, i === 0 && { backgroundColor: colors.forest, borderColor: colors.forest }, pressed && { opacity: 0.75 }]}
            >
              <Txt variant="caption" style={{ color: i === 0 ? colors.ivory : colors.forest, fontFamily: fonts.sansMedium }}>+ {k.label}</Txt>
            </Pressable>
          ))}
        </ScrollView>

        {error && <Txt variant="caption">We couldn’t load your letters just now. They’re safe on this iPhone; please try again.</Txt>}

        {data && (data.list.length > 0 || q || kind) && (
          <>
            <TextInput
              value={typed}
              onChangeText={(t) => { setTyped(t); setShown(LETTER_PAGE); }}
              placeholder="Search your words"
              placeholderTextColor={colors.muted}
              style={styles.search}
              accessibilityLabel="Search your letters"
              clearButtonMode="while-editing"
              returnKeyType="search"
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.page }}>
              <Filter label="All" on={!kind} onPress={() => { setKind(null); setShown(LETTER_PAGE); }} />
              {letterKinds.map((k) => (
                <Filter key={k.key} label={k.plural} on={kind === k.key} onPress={() => { setKind(kind === k.key ? null : k.key); setShown(LETTER_PAGE); }} />
              ))}
            </ScrollView>
          </>
        )}

        {!data ? (
          null
        ) : data.list.length === 0 ? (
          <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
            <Sprig size={48} />
            <Txt variant="hand" style={{ textAlign: 'center' }}>
              {q ? 'Nothing matches that search.' : 'Your own pages will live here. Start whenever the mood strikes.'}
            </Txt>
          </View>
        ) : (
          <View style={{ gap: space.md }}>
            {data.list.slice(0, shown).map((l) => (
              <EntryCard key={l.id} l={l} />
            ))}
            {data.list.length > shown && (
              <TextLink label="Show more" onPress={() => setShown((n) => n + LETTER_PAGE)} style={{ alignSelf: 'center', paddingVertical: space.sm }} />
            )}
          </View>
        )}
      </View>
    </Screen>
  );
}

function EntryCard({ l }: { l: Letter }) {
  const sealed = l.kind === 'open_when';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/letter/[id]', params: { id: String(l.id) } })}
      accessibilityRole="button"
      accessibilityLabel={`${kindLabel(l.kind)}${l.title ? `: ${l.title}` : ''}, ${stamp(l.created_at)}`}
      style={({ pressed }) => pressed && { opacity: 0.8 }}
    >
      <Paper style={{ paddingVertical: space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
          <Txt variant="label">{kindLabel(l.kind)}</Txt>
          <Txt variant="caption">{stamp(l.created_at)}</Txt>
        </View>
        {l.title ? <Txt variant="heading" style={{ marginTop: 6 }}>{l.title}</Txt> : null}
        <Txt variant="body" numberOfLines={sealed ? 1 : 3} style={[{ marginTop: 4, color: colors.muted }, sealed && { fontFamily: fonts.serifItalic }]}>
          {sealed ? 'Sealed with love, for the right moment' : l.body}
        </Txt>
      </Paper>
    </Pressable>
  );
}

const ENV_W = 160;

function topicSize(topic: string) {
  const n = topic.length;
  const size = n <= 12 ? 22 : n <= 22 ? 19 : 17;
  return { fontSize: size, lineHeight: Math.round(size * 1.1) };
}

function EnvelopeCard({ e }: { e: Envelope }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/letter/[id]', params: { id: e.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Open when ${e.topic}${e.mine ? ', written by you' : ''}`}
      style={({ pressed }) => [styles.envelope, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      <Svg width={ENV_W} height={40} viewBox={`0 0 ${ENV_W} 40`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Path d={`M0 0 L${ENV_W / 2} 36 L${ENV_W} 0`} stroke={colors.taupe} strokeWidth={1} fill="none" />
      </Svg>
      <View style={[styles.seal, e.mine && { backgroundColor: colors.forest }]}>
        <StarMark color={colors.ivory} size={13} />
      </View>
      {e.mine && (
        <View style={styles.mineTag}>
          <Txt variant="label" style={{ color: colors.forest }}>From you</Txt>
        </View>
      )}
      {/* The section title already says "Open when…", so each envelope shows just its moment. */}
      {/* No auto-shrink: iOS can draw nothing when it can't fit. Pick a size by length instead. */}
      <Txt style={[styles.topic, topicSize(e.topic)]} numberOfLines={3} maxFontSizeMultiplier={1.25}>
        {e.topic.charAt(0).toUpperCase() + e.topic.slice(1)}
      </Txt>
    </Pressable>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      <Path
        d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.6 12 20 12 20Z"
        fill={filled ? colors.terracotta : 'none'}
        stroke={filled ? colors.terracotta : colors.forest}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Filter({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.filter, on && { backgroundColor: colors.forest, borderColor: colors.forest }]}
    >
      <Txt variant="caption" style={{ color: on ? colors.ivory : colors.charcoal }}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  writeBtn: { borderWidth: 1, borderColor: colors.forest, borderRadius: radius.pill, paddingHorizontal: space.lg, minHeight: 40, justifyContent: 'center' },
  search: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: 12,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.charcoal,
  },
  filter: {
    paddingHorizontal: space.md,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  envelope: {
    width: ENV_W,
    height: 148,
    backgroundColor: colors.envelope,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.taupe,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingTop: 58, // keeps the words clear of the flap and seal
    paddingBottom: space.sm,
    overflow: 'hidden',
  },
  topic: { fontFamily: fonts.handBold, textAlign: 'center', color: colors.ink, width: '100%' },
  mineTag: { position: 'absolute', top: 6, right: 6, backgroundColor: colors.paper, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 2 },
  envelopeAdd: { backgroundColor: colors.paper, borderStyle: 'dashed', borderColor: colors.forest, justifyContent: 'center', gap: 4, paddingTop: space.md }, // no flap, so no extra top room
  seal: {
    position: 'absolute',
    top: 23,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loveCard: {
    width: 200,
    minHeight: 130,
    backgroundColor: colors.loveCard,
    borderRadius: radius.md,
    padding: space.lg,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
});

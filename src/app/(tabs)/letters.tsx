import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Button, Screen, Txt } from '@/components/ui';
import { Paper } from '@/components/scrapbook';
import { Sprig } from '@/components/icons';
import { useLoad } from '@/lib/useLoad';
import { kindLabel, letterKinds, listLetters, stamp, type Letter, type LetterKind } from '@/db/letters';
import { colors, fonts, radius, space } from '@/theme';

export default function Letters() {
  const [kind, setKind] = useState<LetterKind | null>(null);
  const [q, setQ] = useState('');
  const { data, error, reload } = useLoad(async (db) => {
    const [list, openWhen, affirmations] = await Promise.all([
      listLetters(db, { kind, q }),
      listLetters(db, { kind: 'open_when' }),
      listLetters(db, { kind: 'affirmation' }),
    ]);
    return { list, openWhen, affirmations };
  });

  useEffect(() => {
    reload();
  }, [kind, q, reload]);

  const [affIndex, setAffIndex] = useState(0);
  const affirmation = data?.affirmations.length ? data.affirmations[affIndex % data.affirmations.length] : null;

  function write(k: LetterKind) {
    router.push({ pathname: '/letter/[id]', params: { id: 'new', kind: k } });
  }

  return (
    <Screen>
      <View style={{ gap: 6, marginTop: space.sm }}>
        <Txt variant="label">Letters to Self</Txt>
        <Txt variant="display" accessibilityRole="header">A private place to write</Txt>
        <Txt variant="caption">Everything here stays only on this phone.</Txt>
      </View>

      {/* Write buttons */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.page }}>
        {letterKinds.map((k, i) => (
          <Pressable
            key={k.key}
            onPress={() => write(k.key)}
            accessibilityRole="button"
            accessibilityLabel={`Write a new ${k.label}`}
            style={({ pressed }) => [styles.writeBtn, i === 0 && { backgroundColor: colors.forest, borderColor: colors.forest }, pressed && { opacity: 0.75 }]}
          >
            <Txt variant="caption" style={{ color: i === 0 ? colors.ivory : colors.forest, fontFamily: fonts.sansMedium }}>
              + {k.label}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>

      {error && <Txt variant="caption">Could not load your letters: {error}</Txt>}

      {/* Affirmation spotlight */}
      {affirmation && !q && !kind && (
        <Pressable onPress={() => setAffIndex((i) => i + 1)} accessibilityRole="button" accessibilityHint="Shows another affirmation">
          <Paper tone="sage">
            <Txt variant="label">Your words</Txt>
            <Txt variant="quote" style={{ marginTop: space.sm }}>“{affirmation.body}”</Txt>
            {data!.affirmations.length > 1 && <Txt variant="caption" style={{ marginTop: space.sm }}>Tap for another</Txt>}
          </Paper>
        </Pressable>
      )}

      {/* Open-when envelopes */}
      {data && data.openWhen.length > 0 && !q && !kind && (
        <View style={{ gap: space.sm }}>
          <Txt variant="label">Open when…</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.page }}>
            {data.openWhen.map((l) => (
              <Envelope key={l.id} letter={l} />
            ))}
          </ScrollView>
        </View>
      )}

      {/* Search + filters */}
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search your words"
        placeholderTextColor={colors.taupe}
        style={styles.search}
        accessibilityLabel="Search letters"
        clearButtonMode="while-editing"
        returnKeyType="search"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.page }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.page }}>
        <Filter label="All" on={!kind} onPress={() => setKind(null)} />
        {letterKinds.map((k) => (
          <Filter key={k.key} label={k.plural} on={kind === k.key} onPress={() => setKind(kind === k.key ? null : k.key)} />
        ))}
      </ScrollView>

      {/* List */}
      {!data ? (
        <Txt variant="hand">Opening your letters…</Txt>
      ) : data.list.length === 0 ? (
        <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
          <Sprig size={56} />
          <Txt variant="hand" style={{ textAlign: 'center', fontSize: 20 }}>
            {q ? 'Nothing matches that search.' : 'A blank page, waiting for you.'}
          </Txt>
          {!q && <Button title="Write something" small kind="secondary" onPress={() => write(kind ?? 'journal')} />}
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          {data.list.map((l) => (
            <EntryCard key={l.id} l={l} />
          ))}
        </View>
      )}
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
      <Paper tone={l.kind === 'affirmation' ? 'sage' : l.kind === 'letter' ? 'blush' : sealed ? 'butter' : 'paper'} style={{ paddingVertical: space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
          <Txt variant="label">{kindLabel(l.kind)}</Txt>
          <Txt variant="caption" style={{ fontSize: 12 }}>{stamp(l.created_at)}</Txt>
        </View>
        {l.title ? <Txt variant="heading" style={{ marginTop: 6 }}>{l.title}</Txt> : null}
        <Txt variant="body" numberOfLines={sealed ? 1 : 3} style={[{ marginTop: 4, color: colors.muted }, sealed && { fontFamily: fonts.hand, fontSize: 18 }]}>
          {sealed ? 'Sealed until you need it' : l.body}
        </Txt>
      </Paper>
    </Pressable>
  );
}

function Envelope({ letter }: { letter: Letter }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/letter/[id]', params: { id: String(letter.id) } })}
      accessibilityRole="button"
      accessibilityLabel={`Open when ${letter.open_when}`}
      style={({ pressed }) => [styles.envelope, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      <Svg width={150} height={44} viewBox="0 0 150 44" style={{ position: 'absolute', top: 0, left: 0 }}>
        <Path d="M0 0 L75 40 L150 0" stroke={colors.taupe} strokeWidth={1} fill="none" />
      </Svg>
      <View style={styles.seal}>
        <Txt style={{ color: colors.ivory, fontSize: 13 }}>間</Txt>
      </View>
      <Txt variant="caption" style={{ textAlign: 'center' }}>Open when</Txt>
      <Txt style={{ fontFamily: fonts.handBold, fontSize: 21, lineHeight: 24, textAlign: 'center', color: colors.ink }} numberOfLines={2}>
        {letter.open_when}
      </Txt>
    </Pressable>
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
    width: 150,
    height: 120,
    backgroundColor: '#FAF3DE',
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.taupe,
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: space.md,
    overflow: 'hidden',
  },
  seal: {
    position: 'absolute',
    top: 28,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

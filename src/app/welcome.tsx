import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Screen, TextLink, Txt } from '@/components/ui';
import { useKindNote } from '@/components/KindNote';
import { BackupError, restoreBackup } from '@/lib/backup';
import { EditorialPhoto } from '@/components/EditorialPhoto';
import { Wordmark } from '@/components/Wordmark';
import { BRAND } from '@/content/brand';
import { setSetting } from '@/db/home';
import { colors, fonts, radius, space } from '@/theme';

/** A quick look at what's inside, so the first screen explains the app. */
const INSIDE = [
  { title: 'Daily rituals', text: 'Small, steady care for morning, afternoon and evening.', color: colors.sage },
  { title: 'Little joys', text: 'Ideas and plans to look forward to, chosen by you.', color: colors.butter },
  { title: 'Words for you', text: 'Letters, affirmations and a private journal.', color: colors.blush },
  { title: 'Care & balance', text: 'Check-ins, breaks and your support people.', color: colors.lavender },
];

export default function Welcome() {
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const kindNote = useKindNote();

  async function restore() {
    try {
      if (!(await restoreBackup(db))) return;
      await setSetting(db, 'onboarded', '1');
      kindNote.show('Welcome back. Your backup is restored.');
      router.replace('/');
    } catch (e) {
      kindNote.show(e instanceof BackupError ? e.message : 'The backup couldn’t be restored, so nothing was changed.');
    }
  }

  async function begin() {
    const n = name.trim();
    if (n.length > 40) {
      setError('That is a little long. Try 40 characters or fewer.');
      return;
    }
    try {
      if (n) await setSetting(db, 'name', n);
      await setSetting(db, 'onboarded', '1');
      router.replace('/');
    } catch {
      setError('That did not save. Please try again.');
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ gap: space.md }}>
          <Txt variant="label">Welcome to</Txt>
          <Wordmark size={62} />
          <EditorialPhoto scene="joy" />
          <Txt variant="quote">{BRAND.tagline}</Txt>
          <Txt variant="body" style={{ marginTop: space.sm }}>{BRAND.about}</Txt>
        </View>

        <View style={{ gap: space.md }} accessible accessibilityLabel={`Inside: ${INSIDE.map((i) => i.title).join(', ')}`}>
          {INSIDE.map((item) => (
            <View key={item.title} style={styles.insideRow}>
              <View style={[styles.dot, { backgroundColor: item.color }]} />
              <View style={{ flex: 1 }}>
                <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{item.title}</Txt>
                <Txt variant="caption">{item.text}</Txt>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: space.sm, marginTop: space.lg }}>
          <Txt variant="label" nativeID="nameLabel">What should we call you? (optional)</Txt>
          <TextInput
            value={name}
            onChangeText={(t) => { setName(t); setError(null); }}
            placeholder="Your name or nickname"
            placeholderTextColor={colors.muted}
            style={[styles.input, error && { borderColor: colors.rose }]}
            accessibilityLabelledBy="nameLabel"
            accessibilityLabel="Your name"
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={begin}
            maxLength={60}
          />
          {error && <Txt variant="caption" style={{ color: colors.danger }} accessibilityLiveRegion="polite">{error}</Txt>}
        </View>

        <Button title="Begin" onPress={begin} style={{ marginTop: space.sm }} />
        <TextLink label="New phone? Restore from a backup" onPress={restore} style={{ alignSelf: 'center', paddingVertical: space.sm }} />

        <View style={styles.privacy}>
          <Txt variant="caption">
            Everything you write stays private on your iPhone. No account, no tracking, and nothing is ever sent to us.
          </Txt>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.charcoal,
  },
  insideRow: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 7 },
  privacy: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.lg, marginTop: space.lg },
});

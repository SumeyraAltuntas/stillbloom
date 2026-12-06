import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Screen, Txt } from '@/components/ui';
import { EditorialPhoto } from '@/components/EditorialPhoto';
import { Wordmark } from '@/components/Wordmark';
import { BRAND } from '@/content/brand';
import { setSetting } from '@/db/home';
import { colors, fonts, radius, space } from '@/theme';

export default function Welcome() {
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function begin() {
    const n = name.trim();
    if (!n) {
      setError('Please add a name, or a word you would like to be called.');
      return;
    }
    if (n.length > 40) {
      setError('That is a little long. Try 40 characters or fewer.');
      return;
    }
    try {
      await setSetting(db, 'name', n);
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

        <View style={{ gap: space.sm, marginTop: space.lg }}>
          <Txt variant="label" nativeID="nameLabel">What should we call you?</Txt>
          <TextInput
            value={name}
            onChangeText={(t) => { setName(t); setError(null); }}
            placeholder="Your name"
            placeholderTextColor={colors.muted}
            style={[styles.input, error && { borderColor: colors.rose }]}
            accessibilityLabelledBy="nameLabel"
            accessibilityLabel="Your name"
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={begin}
            maxLength={60}
          />
          {error && <Txt variant="caption" style={{ color: '#8A5A5C' }} accessibilityLiveRegion="polite">{error}</Txt>}
        </View>

        <Button title="Begin" onPress={begin} style={{ marginTop: space.sm }} />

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
  privacy: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.lg, marginTop: space.lg },
});

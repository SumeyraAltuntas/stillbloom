import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Screen, Txt } from '@/components/ui';
import { Sprig } from '@/components/icons';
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
    await setSetting(db, 'name', n);
    router.replace('/');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ alignItems: 'flex-start', marginTop: space.xxl }}>
          <Sprig size={80} />
        </View>
        <View style={{ gap: space.md }}>
          <Txt variant="label">Welcome to</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
            <Txt style={styles.wordmark}>Ma</Txt>
            <Txt style={styles.kanji} accessibilityLabel="Japanese character ma">間</Txt>
          </View>
          <Txt variant="quote">The art of making room for yourself.</Txt>
          <Txt variant="body" style={{ marginTop: space.sm }}>
            In Japanese, ma is the meaningful space between things. The pause that gives everything else its shape.
            This is a place to keep that space for you.
          </Txt>
        </View>

        <View style={{ gap: space.sm, marginTop: space.lg }}>
          <Txt variant="label" nativeID="nameLabel">What should we call you?</Txt>
          <TextInput
            value={name}
            onChangeText={(t) => { setName(t); setError(null); }}
            placeholder="Your name"
            placeholderTextColor={colors.taupe}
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
            Everything you write stays on this phone. There is no account and nothing is sent anywhere.
            Ma is a personal companion, not a medical record or an emergency service.
          </Txt>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wordmark: { fontFamily: fonts.serif, fontSize: 72, lineHeight: 78, color: colors.charcoal },
  kanji: { fontSize: 34, color: colors.forest, fontWeight: '300' },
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

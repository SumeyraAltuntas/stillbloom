import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { everyoneFirst } from '@/content/messages';
import { colors, fonts, radius, space } from '@/theme';
import { Button, Txt } from './ui';
import { Sheet } from './form';

function pick(avoid?: string) {
  const options = everyoneFirst.actions.filter((a) => a !== avoid);
  return options[Math.floor(Math.random() * options.length)];
}

export function EveryoneFirstSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: (result: { action: string; accepted: boolean } | null) => void;
}) {
  const [action, setAction] = useState(() => pick());
  const [accepted, setAccepted] = useState(false);

  return (
    <Sheet
      visible={visible}
      title={everyoneFirst.title}
      onClose={() => onClose(accepted ? { action, accepted: true } : null)}
      onShow={() => {
        setAction(pick());
        setAccepted(false);
      }}
    >
      <Txt variant="body">{everyoneFirst.message}</Txt>

      <View style={styles.action}>
        <Txt variant="label">Your little treat</Txt>
        <Txt variant="quote">{action}</Txt>
        {!accepted && (
          <Pressable onPress={() => setAction((a) => pick(a))} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
            <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansMedium }}>Show me another</Txt>
          </Pressable>
        )}
      </View>

      {accepted ? (
        <>
          <Txt variant="body" style={{ color: colors.forest }}>Enjoy every second. Everything else can wait a little.</Txt>
          <Button title="Done" kind="secondary" onPress={() => onClose({ action, accepted: true })} />
        </>
      ) : (
        <View style={{ gap: space.sm }}>
          <Button title="I’ll do it now" onPress={() => setAccepted(true)} />
          <Button title="Maybe later" kind="ghost" onPress={() => onClose({ action, accepted: false })} />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  action: { backgroundColor: colors.paper, borderRadius: radius.md, padding: space.lg, gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { everyoneFirst } from '@/content/messages';
import { colors, radius, space } from '@/theme';
import { Button, Txt } from './ui';
import { Sprig } from './icons';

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
  const insets = useSafeAreaInsets();
  const [action, setAction] = useState(() => pick());
  const [accepted, setAccepted] = useState(false);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => onClose(null)}
      onShow={() => { setAction(pick()); setAccepted(false); }}
    >
      <Pressable style={styles.backdrop} onPress={() => onClose(null)} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]} accessibilityViewIsModal>
        <View style={styles.handle} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Txt variant="title" style={{ flex: 1 }} accessibilityRole="header">You matter here too.</Txt>
          <Sprig size={48} />
        </View>
        <Txt variant="body">{everyoneFirst.message}</Txt>

        <View style={styles.action}>
          <Txt variant="label">One small thing, right now</Txt>
          <Txt variant="quote" style={{ fontSize: 21 }}>{action}</Txt>
          {!accepted && (
            <Pressable onPress={() => setAction((a) => pick(a))} accessibilityRole="button" hitSlop={8}>
              <Txt variant="caption" style={{ textDecorationLine: 'underline' }}>Something else</Txt>
            </Pressable>
          )}
        </View>

        {accepted ? (
          <>
            <Txt variant="body" style={{ color: colors.forest }}>
              Lovely. Take your time. Everything else can wait a few minutes.
            </Txt>
            <Button title="Close" kind="secondary" onPress={() => onClose({ action, accepted: true })} />
          </>
        ) : (
          <View style={{ gap: space.sm }}>
            <Button title="I'll do this now" onPress={() => setAccepted(true)} />
            <Button title="Not right now" kind="ghost" onPress={() => onClose({ action, accepted: false })} />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(48,51,47,0.28)' },
  sheet: {
    backgroundColor: colors.ivory,
    borderTopLeftRadius: radius.lg + 6,
    borderTopRightRadius: radius.lg + 6,
    padding: space.xl,
    gap: space.lg,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, marginBottom: space.sm },
  action: { backgroundColor: colors.sageSoft, borderRadius: radius.md, padding: space.lg, gap: space.sm },
});

import { ReactNode, useState } from 'react';
import {
  useColorScheme,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ColorValue,
  type TextInputProps,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, space, usePalette } from '@/theme';
import { LockShield } from './AppLock';
import { Button, Txt } from './ui';

/**
 * A native iOS page sheet (swipe down to dismiss), used for every add/edit form.
 * `action` is an optional primary button shown in the sheet's top bar.
 */
export function Sheet({
  visible,
  title,
  onClose,
  onShow,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onShow?: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onShow={onShow}>
      <View style={styles.sheet} accessibilityViewIsModal>
        <View style={styles.grabber} />
        <View style={styles.sheetHead}>
          <Txt variant="title" accessibilityRole="header" style={{ flex: 1 }} numberOfLines={2}>{title}</Txt>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={styles.closeBtn}>
            <Txt variant="caption" style={{ color: colors.forest, fontFamily: fonts.sansSemi }}>Close</Txt>
          </Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{ gap: space.lg, paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.xxl }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
        {/* Sheets sit in their own window above the app, so they draw the lock cover themselves. */}
        <LockShield />
      </View>
    </Modal>
  );
}

let fieldId = 0;
export function Field({
  label,
  error,
  multiline,
  ...rest
}: TextInputProps & { label: string; error?: string | null }) {
  const [id] = useState(() => `field${++fieldId}`);
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="label" nativeID={id}>{label}</Txt>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabelledBy={id}
        accessibilityLabel={label}
        multiline={multiline}
        {...rest}
        style={[styles.input, multiline && styles.multiline, error ? { borderColor: colors.rose } : null, rest.style]}
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <Txt variant="caption" style={{ color: colors.danger }} accessibilityLiveRegion="polite">
      {children}
    </Txt>
  );
}

export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { key: T; label: string; color?: ColorValue }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: space.sm }}>
      {label && <Txt variant="label">{label}</Txt>}
      <View style={styles.chips} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = o.key === value;
          return (
            <Pressable
              key={o.key}
              onPress={() => onChange(o.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={o.label}
              style={[styles.chip, on && { borderColor: colors.forest, backgroundColor: colors.paper }]}
            >
              {o.color && <View style={[styles.dot, { backgroundColor: o.color }]} />}
              <Txt variant="caption" style={on ? { color: colors.forest, fontFamily: fonts.sansMedium } : { color: colors.charcoal }}>
                {o.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Segment<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: space.sm }}>
      {label && <Txt variant="label">{label}</Txt>}
      <View style={styles.segment} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = o.key === value;
          return (
            <Pressable
              key={o.key}
              onPress={() => onChange(o.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[styles.segItem, on && styles.segOn]}
            >
              <Txt
                variant="caption"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[{ color: colors.charcoal }, on && { color: colors.ivory, fontFamily: fonts.sansMedium }]}
              >
                {o.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Date + time pickers in the phone's own timezone. `value` null means "not set". */
export function DateTimeField({
  label,
  value,
  onChange,
  withTime = true,
  optional = false,
}: {
  label: string;
  value: Date | null;
  onChange: (d: Date | null) => void;
  withTime?: boolean;
  optional?: boolean;
}) {
  const pal = usePalette();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  if (!value) {
    return (
      <View style={{ gap: space.sm }}>
        <Txt variant="label">{label}</Txt>
        <Button
          title="+ Choose a date"
          kind="secondary"
          small
          style={{ alignSelf: 'flex-start' }}
          onPress={() => {
            const d = new Date();
            d.setMinutes(0, 0, 0);
            d.setHours(Math.min(d.getHours() + 1, 23));
            onChange(d);
          }}
        />
      </View>
    );
  }
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="label">{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <DateTimePicker
          value={value}
          mode="date"
          display="compact"
          accentColor={pal.forest}
          themeVariant={scheme}
          onValueChange={(_e, d) => {
            const next = new Date(value);
            next.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
            onChange(next);
          }}
        />
        {withTime && (
          <DateTimePicker
            value={value}
            mode="time"
            display="compact"
            accentColor={pal.forest}
            themeVariant={scheme}
            minuteInterval={5}
            onValueChange={(_e, d) => {
              const next = new Date(value);
              next.setHours(d.getHours(), d.getMinutes(), 0, 0);
              onChange(next);
            }}
          />
        )}
        {optional && (
          <Pressable onPress={() => onChange(null)} accessibilityRole="button" accessibilityLabel="Clear date" hitSlop={8}>
            <Txt variant="link">Clear</Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Two-step delete so nothing disappears by accident. */
export function DeleteConfirm({ what, onDelete }: { what: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button title={`Delete ${what}`} kind="ghost" onPress={() => setAsking(true)} />;
  return (
    <View style={styles.confirm}>
      <Txt variant="caption" style={{ color: colors.charcoal }}>Delete this {what}? This can’t be undone.</Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button title="Delete" small onPress={onDelete} style={{ backgroundColor: colors.danger }} />
        <Button title="Keep it" small kind="secondary" onPress={() => setAsking(false)} />
      </View>
    </View>
  );
}

export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}
    >
      <View style={{ flex: 1 }}>
        <Txt variant="body">{label}</Txt>
        {hint && <Txt variant="caption">{hint}</Txt>}
      </View>
      <View style={[styles.track, value && { backgroundColor: colors.forest }]}>
        <View style={[styles.knob, value && { transform: [{ translateX: 18 }] }]} />
      </View>
    </Pressable>
  );
}

export function parseMoney(text: string): number | null | 'invalid' {
  const t = text.replace(/[^0-9.,]/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return 'invalid';
  return Math.round(n * 100) / 100;
}

export function money(n: number) {
  try {
    return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: n % 1 ? 2 : 0 });
  } catch {
    return `$${n.toFixed(n % 1 ? 2 : 0)}`;
  }
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.ivory },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: colors.line, marginTop: space.sm },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.lg },
  closeBtn: { minHeight: 44, justifyContent: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 13,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.charcoal,
  },
  multiline: { minHeight: 110, textAlignVertical: 'top', lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    minHeight: 36,
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  segment: { flexDirection: 'row', backgroundColor: colors.cream, borderRadius: radius.pill, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill, paddingHorizontal: 4 },
  segOn: { backgroundColor: colors.forest },
  confirm: { backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: space.lg, gap: space.md },
  track: { width: 44, height: 26, borderRadius: 13, backgroundColor: colors.line, padding: 3 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.paper },
});

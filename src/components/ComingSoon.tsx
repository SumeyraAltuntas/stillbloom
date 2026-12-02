import { View } from 'react-native';
import { Card, Screen, Txt } from './ui';
import { Sprig } from './icons';
import { space } from '@/theme';

export function ComingSoon({ eyebrow, title, intro, items }: { eyebrow: string; title: string; intro: string; items: string[] }) {
  return (
    <Screen>
      <View style={{ gap: space.sm, marginTop: space.lg }}>
        <Txt variant="label">{eyebrow}</Txt>
        <Txt variant="display" accessibilityRole="header">{title}</Txt>
        <Txt variant="body" style={{ marginTop: space.sm }}>{intro}</Txt>
      </View>
      <Card tone="cream" style={{ gap: space.md }}>
        <Txt variant="label">Being prepared</Txt>
        {items.map((i) => (
          <Txt key={i} variant="body">·  {i}</Txt>
        ))}
      </Card>
      <View style={{ alignItems: 'center', marginTop: space.xl }}>
        <Sprig size={72} />
      </View>
    </Screen>
  );
}

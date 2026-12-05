import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BRAND } from '@/content/brand';
import { colors, fonts } from '@/theme';
import { Txt } from './ui';

export function Wordmark({ size = 40 }: { size?: number }) {
  const glintSize = size * 0.26;
  return (
    <View accessible accessibilityLabel={BRAND.name} style={{ alignSelf: 'flex-start' }}>
      <Txt style={{ color: colors.charcoal, fontFamily: fonts.serifItalic, fontSize: size, lineHeight: Math.ceil(size * 1.15) }}>
        {BRAND.name}
      </Txt>
      <Svg
        width={glintSize}
        height={glintSize}
        viewBox="0 0 12 12"
        style={{ position: 'absolute', right: 0, top: size * 0.01 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Path fill={colors.terracotta} d="M6 0C6.5 4.3 7.5 5.4 11 6C7.5 6.6 6.5 7.7 6 12C5.5 7.7 4.5 6.6 1 6C4.5 5.4 5.5 4.3 6 0Z" />
      </Svg>
    </View>
  );
}

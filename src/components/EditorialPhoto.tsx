import { Image, StyleSheet, useColorScheme, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';
import { colors, radius } from '@/theme';

/** Daytime scenes, with edges painted out into the light page color. */
const day = {
  rituals: require('../../assets/editorial/rituals.jpg'),
  joy: require('../../assets/editorial/joy.jpg'),
  letters: require('../../assets/editorial/letters.jpg'),
  care: require('../../assets/editorial/care.jpg'),
};

export type Scene = keyof typeof day;

/**
 * Evening scenes for dark mode, with edges painted out into the dark page color.
 * A scene without an evening version is shown as a framed print instead.
 */
const evening: Partial<Record<Scene, ImageSourcePropType>> = {};

export function EditorialPhoto({ scene, height, style }: { scene: Scene; height?: number; style?: StyleProp<ImageStyle> }) {
  const dark = useColorScheme() === 'dark';
  const night = dark ? evening[scene] : undefined;
  // Blended scenes sit on the page with no frame; a daytime scene in dark mode gets a soft frame.
  const framed = dark && !night;
  return (
    <Image
      source={night ?? day[scene]}
      accessible={false}
      importantForAccessibility="no"
      resizeMode="cover"
      style={[styles.photo, framed ? styles.framed : styles.blended, height != null && { height, aspectRatio: undefined }, style]}
    />
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: undefined,
    aspectRatio: 2.35,
    maxHeight: 270,
  },
  blended: { borderRadius: 0, backgroundColor: 'transparent' },
  // A gently dimmed print with rounded corners, so a light picture sits calmly on a dark page.
  framed: { borderRadius: radius.lg, backgroundColor: colors.cream, opacity: 0.92 },
});

import { Image, StyleSheet, useColorScheme, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Each scene has a daytime and an evening (dark mode) version. Both have their edges
 * painted out into their page color, so they sit on the page with no frame.
 * Used on the welcome screen. Full-size originals live in assets/editorial/originals/scenes-v4;
 * the final recolored Rituals, Letters and Care scenes are kept in originals/final-recolored.
 */
const scenes = {
  joy: {
    day: require('../../assets/editorial/joy.jpg'),
    night: require('../../assets/editorial/night/joy.jpg'),
  },
};

export type Scene = keyof typeof scenes;

export function EditorialPhoto({ scene, height, style }: { scene: Scene; height?: number; style?: StyleProp<ImageStyle> }) {
  const mode = useColorScheme() === 'dark' ? 'night' : 'day';
  return (
    <Image
      source={scenes[scene][mode]}
      accessible={false}
      importantForAccessibility="no"
      resizeMode="cover"
      style={[styles.photo, height != null && { height, aspectRatio: undefined }, style]}
    />
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: undefined,
    aspectRatio: 21 / 9,
    maxHeight: 270,
  },
});

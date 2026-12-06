import { Image, StyleSheet, useColorScheme, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Each scene has a daytime and an evening (dark mode) version. Both have their edges
 * painted out into their page color, so they sit on the page with no frame.
 * Full-size originals live in assets/editorial/originals/scenes-v4.
 */
const scenes = {
  care: {
    day: require('../../assets/editorial/care.jpg'),
    night: require('../../assets/editorial/night/care.jpg'),
  },
  letters: {
    day: require('../../assets/editorial/letters.jpg'),
    night: require('../../assets/editorial/night/letters.jpg'),
  },
  joy: {
    day: require('../../assets/editorial/joy.jpg'),
    night: require('../../assets/editorial/night/joy.jpg'),
  },
  rituals: {
    day: require('../../assets/editorial/rituals.jpg'),
    night: require('../../assets/editorial/night/rituals.jpg'),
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

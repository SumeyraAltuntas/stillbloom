import { Image, StyleSheet, type ImageStyle, type StyleProp } from 'react-native';
import { colors, radius } from '@/theme';

const photos = {
  home: require('../../assets/editorial/home.jpg'),
  rituals: require('../../assets/editorial/rituals.jpg'),
  joy: require('../../assets/editorial/joy.jpg'),
  letters: require('../../assets/editorial/letters.jpg'),
  care: require('../../assets/editorial/care.jpg'),
};

export type Scene = keyof typeof photos;

// These scenes have their edges painted out into the page color, so they sit on the page with no frame.
const blended: Scene[] = ['rituals', 'joy', 'letters', 'care'];

export function EditorialPhoto({ scene, height, style }: { scene: Scene; height?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={photos[scene]}
      accessible={false}
      importantForAccessibility="no"
      resizeMode="cover"
      style={[styles.photo, blended.includes(scene) && styles.blended, height != null && { height, aspectRatio: undefined }, style]}
    />
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: undefined,
    aspectRatio: 2.35,
    maxHeight: 270,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
  },
  blended: { borderRadius: 0, backgroundColor: 'transparent' },
});

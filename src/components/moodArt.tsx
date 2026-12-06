import { Image, type ImageSourcePropType } from 'react-native';

const stickers: Record<number, ImageSourcePropType> = {
  1: require('../../assets/moods/peaceful.png'),
  2: require('../../assets/moods/happy.png'),
  3: require('../../assets/moods/okay.png'),
  4: require('../../assets/moods/tired.png'),
  5: require('../../assets/moods/overwhelmed.png'),
};

/**
 * Each sticker is centered with ~4% transparent space around it. `flush` pulls the drawing
 * back so its visible edge lines up with text on the same margin.
 */
export function MoodArt({ mood, size, flush = false }: { mood: number; size: number; flush?: boolean }) {
  const inset = Math.round(size * 0.04);
  return (
    <Image
      source={stickers[mood]}
      style={{ width: size, height: size, marginLeft: flush ? -inset : 0, marginRight: flush ? -inset : 0 }}
      resizeMode="contain"
      accessible={false}
      importantForAccessibility="no"
    />
  );
}

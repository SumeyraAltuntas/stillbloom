import { Image } from 'react-native';

const stages = [
  require('../../assets/botanical/stage-0.png'),
  require('../../assets/botanical/stage-1.png'),
  require('../../assets/botanical/stage-2.png'),
  require('../../assets/botanical/stage-3.png'),
  require('../../assets/botanical/stage-4.png'),
  require('../../assets/botanical/stage-5.png'),
];

/**
 * A little potted plant that grows with today's care.
 * Stage 0 is a sprout (never an empty or wilted pot), stage 5 is in full bloom.
 */
export function Plant({ done, total, size = 104 }: { done: number; total: number; size?: number }) {
  const ratio = total === 0 ? 0 : done / total;
  const stage = Math.min(5, Math.ceil(ratio * 5));
  return (
    <Image
      source={stages[stage]}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        stage === 5 ? 'Your plant is in full bloom' : `Your plant is growing: ${done} of ${total} rituals done`
      }
    />
  );
}

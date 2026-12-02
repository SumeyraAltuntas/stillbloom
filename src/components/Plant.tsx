import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { colors } from '@/theme';

/**
 * A little potted plant that grows with today's care.
 * Stage 0 is a sprout (never an empty or wilted pot), stage 5 is in full bloom.
 */
export function Plant({ done, total, size = 104 }: { done: number; total: number; size?: number }) {
  const ratio = total === 0 ? 0 : done / total;
  const stage = Math.min(5, Math.ceil(ratio * 5));
  const stemTop = 64 - stage * 8; // stem grows upward from y=70
  const leaf = (x: number, y: number, flip: boolean) => (
    <Path
      d={flip ? `M${x} ${y}c-10-1-14-8-13-13 8 0 13 5 13 13Z` : `M${x} ${y}c10-1 14-8 13-13-8 0-13 5-13 13Z`}
      fill="#BCC5AF"
      stroke={colors.forest}
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
  );
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityLabel={
        stage === 5 ? 'Your plant is in full bloom' : `Your plant is growing: ${done} of ${total} rituals done`
      }
    >
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        {/* stem */}
        <Path d={`M50 72 C50 ${(72 + stemTop) / 2} 48 ${stemTop + 6} 50 ${stemTop}`} stroke={colors.forest} strokeWidth={1.6} strokeLinecap="round" />
        {/* sprout leaves always present */}
        {stage < 2 && (
          <G>
            <Path d={`M50 ${stemTop}c-6 0-10-4-10-9 6 0 10 4 10 9Z`} fill="#BCC5AF" stroke={colors.forest} strokeWidth={1.2} />
            <Path d={`M50 ${stemTop}c6 0 10-4 10-9-6 0-10 4-10 9Z`} fill="#BCC5AF" stroke={colors.forest} strokeWidth={1.2} />
          </G>
        )}
        {stage >= 2 && leaf(50, 62, true)}
        {stage >= 3 && leaf(50, 52, false)}
        {stage >= 4 && leaf(50, 44, true)}
        {/* bud */}
        {stage === 4 && <Ellipse cx={50} cy={stemTop - 3} rx={4} ry={6} fill={colors.blush} stroke={colors.rose} strokeWidth={1.2} />}
        {/* bloom */}
        {stage === 5 && (
          <G>
            {[0, 72, 144, 216, 288].map((a) => (
              <Ellipse
                key={a}
                cx={50}
                cy={stemTop - 8}
                rx={5}
                ry={8}
                fill={colors.blush}
                stroke={colors.rose}
                strokeWidth={1}
                transform={`rotate(${a} 50 ${stemTop})`}
              />
            ))}
            <Circle cx={50} cy={stemTop} r={4} fill={colors.butter} stroke={colors.terracotta} strokeWidth={1} />
          </G>
        )}
        {/* pot */}
        <Path d="M33 72h34l-4 20H37l-4-20Z" fill={colors.terracotta} />
        <Path d="M31 68h38v6H31z" fill="#B66D4F" />
        <Path d="M38 80h24" stroke="#E2A98F" strokeWidth={1.2} strokeLinecap="round" strokeDasharray="2 3" />
      </Svg>
    </View>
  );
}

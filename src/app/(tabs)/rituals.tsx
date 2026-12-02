import { ComingSoon } from '@/components/ComingSoon';

export default function Rituals() {
  return (
    <ComingSoon
      eyebrow="Daily Rituals"
      title="Small, steady care"
      intro="Morning, afternoon and evening rituals that reset each day, without guilt."
      items={['Edit and reorder your rituals', 'Hydration, meals, movement, sleep and rest', 'Mood with an optional reflection', 'A gentle weekly view']}
    />
  );
}

import { ComingSoon } from '@/components/ComingSoon';

export default function Letters() {
  return (
    <ComingSoon
      eyebrow="Letters to Self"
      title="A private place to write"
      intro="Journal entries, affirmations and open-when letters. Kept only on this phone."
      items={['Journal and date-stamped notes', 'Saved affirmations', 'Open when exhausted, overwhelmed, or in need of encouragement', 'Search and filter']}
    />
  );
}

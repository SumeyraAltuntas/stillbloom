import { ComingSoon } from '@/components/ComingSoon';

export default function Joy() {
  return (
    <ComingSoon
      eyebrow="The Joy Edit"
      title="Things to look forward to"
      intro="A curated list of experiences, little gifts and solo dates, planned with care."
      items={['Wishlist by category', 'Planned, completed and postponed', 'A surprise generator', 'Monthly self-gifting budget', 'Memories of what you did']}
    />
  );
}

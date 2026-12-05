import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Screen, SectionLabel, Txt } from '@/components/ui';
import { Paper, Stamp } from '@/components/scrapbook';
import { MoodArt } from '@/components/moodArt';
import { Sprig, PeonyMark } from '@/components/icons';
import { useLoad } from '@/lib/useLoad';
import { moods } from '@/content/messages';
import { joyCategoryOf } from '@/content/kinds';
import { loadJourney } from '@/db/journey';
import { colors, fonts, radius, space } from '@/theme';

export default function Journey() {
  const { data } = useLoad(loadJourney);
  const monthName = new Date().toLocaleDateString(undefined, { month: 'long' });

  if (!data) return <Screen header>{null}</Screen>;

  const reached = data.milestones.filter((m) => m.reached);
  const next = data.milestones.find((m) => !m.reached);
  const moodTotal = Object.values(data.month.moods).reduce((a, b) => a + b, 0);
  const top = moods.find((m) => m.value === data.week.topMood);

  return (
    <Screen header>
      <Txt variant="hand">Not a scorecard. A celebration of every way you’ve treated yourself well.</Txt>

      {/* Week highlights */}
      <View>
        <SectionLabel>Your light this week</SectionLabel>
        <Paper style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            {top && (
              <Stamp width={56} height={64}>
                <MoodArt mood={top.value} size={44} />
              </Stamp>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="heading">{data.week.acts} acts of care</Txt>
              {top && <Txt variant="caption">You felt mostly {top.label.toLowerCase()} this week.</Txt>}
              {data.week.bestDay && (
                <Txt variant="caption">
                  Your fullest day was {new Date(`${data.week.bestDay}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })}.
                </Txt>
              )}
            </View>
          </View>
          {data.week.joys.length > 0 && (
            <Txt variant="hand">Joy you lived: {data.week.joys.join(', ')}.</Txt>
          )}
          {data.week.acts === 0 && data.week.joys.length === 0 && (
            <Txt variant="hand">A restful week. Gorgeous.</Txt>
          )}
        </Paper>
      </View>

      {/* Monthly reflection */}
      <View>
        <SectionLabel>{`${monthName} reflection`}</SectionLabel>
        <Paper style={{ gap: space.md }}>
          <View style={styles.stats}>
            <Stat n={data.month.acts} label="acts of care" />
            <Stat n={data.month.joys} label="joys lived" />
            <Stat n={data.month.letters} label="letters" />
          </View>
          {moodTotal > 0 && (
            <View style={{ gap: space.sm }}>
              <Txt variant="label">How {monthName} felt</Txt>
              <View style={styles.moodBar} accessible accessibilityLabel={moods.filter((m) => data.month.moods[m.value]).map((m) => `${m.label} ${data.month.moods[m.value]} days`).join(', ')}>
                {moods.map((m) =>
                  data.month.moods[m.value] ? (
                    <View key={m.value} style={{ flex: data.month.moods[m.value], backgroundColor: m.color }} />
                  ) : null,
                )}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
                {moods.filter((m) => data.month.moods[m.value]).map((m) => (
                  <View key={m.value} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View style={[styles.dot, { backgroundColor: m.color }]} />
                    <Txt variant="caption">{m.label} · {data.month.moods[m.value]}</Txt>
                  </View>
                ))}
              </View>
            </View>
          )}
          <Button
            title={`Write a ${monthName} reflection`}
            kind="secondary"
            small
            style={{ alignSelf: 'flex-start' }}
            onPress={() => router.push({ pathname: '/letter/[id]', params: { id: 'new', kind: 'journal' } })}
          />
        </Paper>
      </View>

      {/* Milestones */}
      <View>
        <SectionLabel>{`Milestones · ${reached.length}`}</SectionLabel>
        <Paper style={{ gap: space.md }}>
          {reached.length === 0 && <Txt variant="caption">Your first milestone is one small step away.</Txt>}
          {reached.map((m) => (
            <View key={m.key} style={styles.milestone}>
              <View style={styles.seal}><PeonyMark color={colors.ivory} size={18} /></View>
              <View style={{ flex: 1 }}>
                <Txt variant="body" style={{ fontFamily: fonts.sansMedium }}>{m.title}</Txt>
                <Txt variant="caption">{m.detail}</Txt>
              </View>
            </View>
          ))}
          {next && (
            <View style={[styles.milestone, { opacity: 0.75 }]}>
              <View style={[styles.seal, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.forest, borderStyle: 'dashed' }]} />
              <View style={{ flex: 1 }}>
                <Txt variant="caption" style={{ color: colors.charcoal }}>Next, whenever it happens: {next.title}</Txt>
                <Txt variant="caption">{next.detail}</Txt>
              </View>
            </View>
          )}
        </Paper>
      </View>

      {/* Memories */}
      <View>
        <SectionLabel>Your memories</SectionLabel>
        {data.memories.length === 0 ? (
          <Paper>
            <Txt variant="hand">Finish something from the Joy Edit and it lands here, like a page in your photo album.</Txt>
          </Paper>
        ) : (
          <View style={styles.grid}>
            {data.memories.map((m) => (
              <View key={m.id} style={[styles.memory, { borderTopColor: joyCategoryOf(m.category).color }]}>
                <Txt variant="caption">
                  {new Date(m.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </Txt>
                <Txt variant="body" style={{ fontFamily: fonts.serifSemi }}>{m.title}</Txt>
                {m.memory && <Txt style={{ fontFamily: fonts.hand, fontSize: 21, lineHeight: 24, color: colors.ink }} numberOfLines={4}>“{m.memory}”</Txt>}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* All-time */}
      <Paper>
        <Txt variant="label">Since you began</Txt>
        <Txt variant="body" style={{ marginTop: 6 }}>
          {data.totals.acts} acts of care · {data.totals.joys} joys lived · {data.totals.letters} letters · {data.totals.water} glasses of water
        </Txt>
      </Paper>
      <View style={{ alignItems: 'center' }}>
        <Sprig size={44} />
      </View>
    </Screen>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Txt style={{ fontFamily: fonts.serif, fontSize: 34, lineHeight: 38 }}>{n}</Txt>
      <Txt variant="caption" style={{ textAlign: 'center' }}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row' },
  moodBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.cream },
  dot: { width: 8, height: 8, borderRadius: 4 },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  seal: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.terracotta, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  memory: {
    width: '47.5%',
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    padding: space.md,
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderTopWidth: 4,
  },
});

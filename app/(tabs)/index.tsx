import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { Page } from '@/components/Page';
import { colors, radius, spacing } from '@/theme/tokens';

export default function DashboardScreen() {
  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>CYCLESYNC</Text>
            <Text style={styles.heading}>Your cycle, at a glance</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>♡</Text>
          </View>
        </View>

        <Card style={styles.hero}>
          <Text style={styles.heroLabel}>YOUR CYCLE</Text>
          <Text style={styles.heroTitle}>Your space, your pace.</Text>
          <Text style={styles.heroCopy}>
            Your cycle insights will appear here once you add your first period.
          </Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Getting started</Text>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>A little at a time</Text>
        <Card>
          <Text style={styles.cardTitle}>Start with a period date</Text>
          <Text style={styles.cardCopy}>
            Add the first day of your most recent period to begin building your cycle history.
          </Text>
        </Card>
        <Card>
          <Text style={styles.cardTitle}>Daily check-ins are optional</Text>
          <Text style={styles.cardCopy}>
            Mood, symptoms, energy and notes can help you spot patterns over time. Your private
            notes stay private.
          </Text>
        </Card>
        <Text style={styles.disclaimer}>
          Cycle estimates are informational only and are not medical advice or contraception.
        </Text>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  heading: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.plum, fontSize: 23 },
  hero: { backgroundColor: colors.lavender, borderColor: colors.lavender },
  heroLabel: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  heroTitle: {
    color: colors.ink,
    fontSize: 27,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  heroCopy: {
    color: colors.secondaryInk,
    fontSize: 15,
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  pillText: { color: colors.plum, fontWeight: '700', fontSize: 12 },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  cardCopy: {
    color: colors.secondaryInk,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
  },
  disclaimer: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
});

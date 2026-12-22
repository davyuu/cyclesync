import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { Page } from '@/components/Page';
import { colors, spacing } from '@/theme/tokens';
type Props = { eyebrow: string; title: string; description: string; note: string };
export function PlaceholderScreen({ eyebrow, title, description, note }: Props) {
  return (
    <Page>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <Card>
          <Text style={styles.noteTitle}>Coming in a later milestone</Text>
          <Text style={styles.note}>{note}</Text>
        </Card>
      </View>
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
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '700' },
  description: { color: colors.secondaryInk, fontSize: 16, lineHeight: 24 },
  noteTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  note: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21 },
});

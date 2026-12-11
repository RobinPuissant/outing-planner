import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '../theme/theme';
import { Outing } from '../types/outing';
import { buildOutingSummary } from '../utils/summary';

interface OutingCardProps {
  outing: Outing;
  onPress: (outingId: string) => void;
}

const STATUS_META = {
  voting: { label: 'Vote ouvert', bg: '#153254', fg: colors.skySoft },
  decided: { label: 'Décidée', bg: '#124628', fg: colors.successSoft },
  done: { label: 'Terminée', bg: '#232838', fg: colors.textSecondary },
} as const;

export const OutingCard: React.FC<OutingCardProps> = ({ outing, onPress }) => {
  const summary = buildOutingSummary(outing);
  const badge = STATUS_META[outing.status];
  const totalVotes =
    outing.slots.reduce((acc, s) => acc + s.votes.length, 0) +
    outing.places.reduce((acc, p) => acc + p.votes.length, 0);

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.82}
      onPress={() => onPress(outing.id)}
    >
      <View style={styles.topRow}>
        <Text style={styles.title} numberOfLines={1}>
          {outing.title}
        </Text>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.fg }]}>{badge.label}</Text>
        </View>
      </View>

      <Text style={styles.preview} numberOfLines={1}>
        {summary.selectedSlot ? summary.selectedSlot.label : 'Aucun créneau'} •{' '}
        {summary.selectedPlace ? summary.selectedPlace.label : 'Aucun lieu'}
      </Text>

      <View style={styles.metaRow}>
        <Text style={styles.metaText} numberOfLines={1}>
          {outing.budgetCap ? `Max ~${outing.budgetCap} €` : 'Budget libre'}
          {summary.outdoorWarning ? ' • Plan B conseillé' : ''}
        </Text>
        <Text style={styles.metaText}>
          {summary.totalAdvanced > 0
            ? `Avancé : ${summary.totalAdvanced} €`
            : `${totalVotes} vote${totalVotes > 1 ? 's' : ''}`}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 7,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  preview: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
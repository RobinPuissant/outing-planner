import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius } from '../theme/theme';
import { VoteOption } from '../types/outing';

interface VoteOptionRowProps {
  option: VoteOption;
  currentVoter: string;
  isLeader: boolean;
  isBackup?: boolean;
  budgetCap?: number | null;
  disabled?: boolean;
  onToggleVote: (optionId: string) => void;
}

export const VoteOptionRow: React.FC<VoteOptionRowProps> = ({
  option,
  currentVoter,
  isLeader,
  isBackup = false,
  budgetCap = null,
  disabled = false,
  onToggleVote,
}) => {
  const cleanVoter = currentVoter.trim().toLowerCase();
  const hasVoted =
    cleanVoter.length > 0 &&
    option.votes.some((v) => v.toLowerCase() === cleanVoter);

  const overBudget =
    typeof budgetCap === 'number' &&
    budgetCap > 0 &&
    typeof option.estimatedCost === 'number' &&
    option.estimatedCost > budgetCap;

  return (
    <TouchableOpacity
      style={[
        styles.row,
        hasVoted && styles.rowVoted,
        isLeader && styles.rowLeader,
      ]}
      activeOpacity={0.8}
      disabled={disabled}
      onPress={() => onToggleVote(option.id)}
    >
      <View style={styles.left}>
        <View style={styles.titleLine}>
          <Text style={styles.label}>{option.label}</Text>
          {isLeader && (
            <View style={styles.leaderTag}>
              <Text style={styles.leaderTagText}>En tête</Text>
            </View>
          )}
          {isBackup && !isLeader && (
            <View style={styles.backupTag}>
              <Text style={styles.backupTagText}>Plan B</Text>
            </View>
          )}
          {overBudget && (
            <View style={styles.warnTag}>
              <Text style={styles.warnTagText}>~{option.estimatedCost} €</Text>
            </View>
          )}
        </View>
        <Text style={styles.voters} numberOfLines={1}>
          {option.votes.length > 0
            ? `Votants : ${option.votes.join(', ')}`
            : 'Aucun vote pour l’instant'}
        </Text>
      </View>

      <View style={[styles.countPill, hasVoted && styles.countPillVoted]}>
        <Text style={[styles.countText, hasVoted && styles.countTextVoted]}>
          {option.votes.length} {option.votes.length > 1 ? 'voix' : 'voix'}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  rowVoted: {
    borderColor: colors.sky,
    backgroundColor: colors.surfaceAccent,
  },
  rowLeader: {
    borderColor: colors.borderSuccess,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  leaderTag: {
    backgroundColor: '#124628',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  leaderTagText: {
    color: colors.successSoft,
    fontSize: 10,
    fontWeight: '700',
  },
  backupTag: {
    backgroundColor: colors.purpleBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  backupTagText: {
    color: colors.purple,
    fontSize: 10,
    fontWeight: '700',
  },
  warnTag: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  warnTagText: {
    color: colors.warning,
    fontSize: 10,
    fontWeight: '700',
  },
  voters: {
    fontSize: 12,
    color: colors.textMuted,
  },
  countPill: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  countPillVoted: {
    backgroundColor: '#0284C7',
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  countTextVoted: {
    color: colors.textPrimary,
  },
});
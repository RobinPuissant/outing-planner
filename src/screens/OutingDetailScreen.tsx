import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SpotMapPicker } from '../components/SpotMapPicker';
import { VoteOptionRow } from '../components/VoteOptionRow';
import { colors, radius, spacing } from '../theme/theme';
import { Outing } from '../types/outing';
import {
  addExpenseItem,
  buildOutingSummary,
  cloneOutingForNextTime,
  createId,
  pickRandomLeader,
  toggleVoteOnOption,
} from '../utils/summary';

interface OutingDetailScreenProps {
  outing: Outing;
  onBack: () => void;
  onUpdateOuting: (updated: Outing) => void;
  onDuplicateOuting: (cloned: Outing) => void;
  onDeleteOuting: (id: string) => void;
}

export const OutingDetailScreen: React.FC<OutingDetailScreenProps> = ({
  outing,
  onBack,
  onUpdateOuting,
  onDuplicateOuting,
  onDeleteOuting,
}) => {
  const [voterName, setVoterName] = useState(outing.participants[0] ?? 'Moi');
  const [copiedMode, setCopiedMode] = useState<'short' | 'full' | null>(null);
  const [expenseLabel, setExpenseLabel] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [mapOpen, setMapOpen] = useState(false);

  const summary = buildOutingSummary(outing);
  const isLocked = outing.status !== 'voting';

  const quickVoters = useMemoizedVoters(outing.participants, voterName);

  const syncVoterInParticipants = (existing: string[], name: string): string[] => {
    const clean = name.trim();
    if (!clean) return existing;
    const exists = existing.some((p) => p.toLowerCase() === clean.toLowerCase());
    return exists ? existing : [...existing, clean];
  };

  const handleToggleSlot = (slotId: string) => {
    if (isLocked) return;
    const cleanName = voterName.trim();
    if (!cleanName) {
      Alert.alert('Prénom manquant', 'Indique ou sélectionne un prénom avant de voter.');
      return;
    }

    onUpdateOuting({
      ...outing,
      participants: syncVoterInParticipants(outing.participants, cleanName),
      slots: toggleVoteOnOption(outing.slots, slotId, cleanName),
    });
  };

  const handleTogglePlace = (placeId: string) => {
    if (isLocked) return;
    const cleanName = voterName.trim();
    if (!cleanName) {
      Alert.alert('Prénom manquant', 'Indique ou sélectionne un prénom avant de voter.');
      return;
    }

    onUpdateOuting({
      ...outing,
      participants: syncVoterInParticipants(outing.participants, cleanName),
      places: toggleVoteOnOption(outing.places, placeId, cleanName),
    });
  };

  const handleAddSpotFromMap = (spotLabel: string, isOutdoor: boolean) => {
    const cleanLabel = spotLabel.trim();
    if (!cleanLabel) return;

    const alreadyExists = outing.places.some(
      (p) => p.label.toLowerCase() === cleanLabel.toLowerCase()
    );
    if (alreadyExists) {
      setMapOpen(false);
      return;
    }

    onUpdateOuting({
      ...outing,
      places: [
        ...outing.places,
        {
          id: createId('place'),
          label: cleanLabel,
          votes: voterName.trim() ? [voterName.trim()] : [],
          estimatedCost: null,
          isOutdoor,
        },
      ],
    });
    setMapOpen(false);
  };

  const handleDrawTieBreaker = () => {
    const drawnSlot = summary.hasSlotTie ? pickRandomLeader(outing.slots) : null;
    const drawnPlace = summary.hasPlaceTie ? pickRandomLeader(outing.places) : null;

    const boostedSlots = drawnSlot
      ? outing.slots.map((s) =>
          s.id === drawnSlot.id
            ? { ...s, votes: [...s.votes, 'Tirage'] }
            : s
        )
      : outing.slots;

    const boostedPlaces = drawnPlace
      ? outing.places.map((p) =>
          p.id === drawnPlace.id
            ? { ...p, votes: [...p.votes, 'Tirage'] }
            : p
        )
      : outing.places;

    onUpdateOuting({
      ...outing,
      slots: boostedSlots,
      places: boostedPlaces,
    });
  };

  const handleDecideOuting = () => {
    onUpdateOuting({
      ...outing,
      status: 'decided',
      decidedAt: new Date().toISOString(),
    });
  };

  const handleReopenVote = () => {
    onUpdateOuting({
      ...outing,
      status: 'voting',
    });
  };

  const handleMarkDone = () => {
    onUpdateOuting({
      ...outing,
      status: 'done',
    });
  };

  const handleAddExpense = () => {
    const amount = Number(expenseAmount.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Montant invalide', 'Entre un montant supérieur à 0 €.');
      return;
    }
    onUpdateOuting({
      ...outing,
      participants: syncVoterInParticipants(outing.participants, voterName),
      expenses: addExpenseItem(outing.expenses, voterName, expenseLabel, amount),
    });
    setExpenseLabel('');
    setExpenseAmount('');
  };

  const handleCopy = async (mode: 'short' | 'full') => {
    const text = mode === 'short' ? summary.shortShareText : summary.fullShareText;
    await Clipboard.setStringAsync(text);
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleConfirmDelete = () => {
    Alert.alert(
      'Supprimer cette sortie ?',
      'Cette action supprimera définitivement la sortie.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => onDeleteOuting(outing.id),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <View style={styles.topActions}>
          <TouchableOpacity onPress={() => setMapOpen(true)}>
            <Text style={styles.mapActionText}>+ Carte</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDuplicateOuting(cloneOutingForNextTime(outing))}>
            <Text style={styles.cloneText}>Dupliquer</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleConfirmDelete}>
            <Text style={styles.deleteText}>Supprimer</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.title}>{outing.title}</Text>
      <Text style={styles.meta}>
        {outing.status === 'voting'
          ? 'Vote ouvert'
          : outing.status === 'decided'
          ? 'Décidée'
          : 'Terminée'}
        {outing.vibe ? ` • ${outing.vibe}` : ''}
        {outing.budgetCap ? ` • Max ~${outing.budgetCap} €/pers.` : ''}
      </Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>RÉSUMÉ & PLAN B</Text>
        <Text style={styles.summaryText}>{summary.shortShareText}</Text>

        {(summary.backupSlot || summary.backupPlace) && (
          <Text style={styles.backupText}>
            Plan B : {summary.backupSlot ? summary.backupSlot.label : summary.selectedSlot?.label} •{' '}
            {summary.backupPlace ? summary.backupPlace.label : summary.selectedPlace?.label}
          </Text>
        )}

        {summary.outdoorWarning && (
          <Text style={styles.warnText}>
            Option extérieure détectée : garde le Plan B au chaud si la météo tourne.
          </Text>
        )}

        {(summary.hasSlotTie || summary.hasPlaceTie) && outing.status === 'voting' && (
          <View style={styles.tieBox}>
            <Text style={styles.tieNote}>Égalité sur le vote.</Text>
            <TouchableOpacity style={styles.tieBtn} onPress={handleDrawTieBreaker}>
              <Text style={styles.tieBtnText}>Tirer au sort</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.copyRow}>
          <TouchableOpacity style={styles.copyBtn} onPress={() => handleCopy('short')}>
            <Text style={styles.copyBtnText}>
              {copiedMode === 'short' ? 'Copié !' : 'Copier court'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.copyAltBtn} onPress={() => handleCopy('full')}>
            <Text style={styles.copyAltBtnText}>
              {copiedMode === 'full' ? 'Fiche copiée !' : 'Copier fiche groupe'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {!isLocked && (
        <View style={styles.voterBox}>
          <Text style={styles.sectionTitle}>Qui vote ?</Text>
          {quickVoters.length > 0 && (
            <View style={styles.pillsRow}>
              {quickVoters.map((name) => {
                const active = voterName.trim().toLowerCase() === name.toLowerCase();
                return (
                  <TouchableOpacity
                    key={name}
                    style={[styles.voterPill, active && styles.voterPillActive]}
                    onPress={() => setVoterName(name)}
                  >
                    <Text
                      style={[
                        styles.voterPillText,
                        active && styles.voterPillTextActive,
                      ]}
                    >
                      {name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          <TextInput
            style={styles.voterInput}
            value={voterName}
            onChangeText={setVoterName}
            placeholder="Ou tape un prénom"
            placeholderTextColor="#64748B"
          />
        </View>
      )}

      <Text style={styles.sectionTitle}>Créneaux</Text>
      <View style={styles.groupList}>
        {summary.rankedSlots.map((slot, idx) => (
          <VoteOptionRow
            key={slot.id}
            option={slot}
            currentVoter={voterName}
            isLeader={summary.topSlots.some((s) => s.id === slot.id)}
            isBackup={idx === 1 && !summary.topSlots.some((s) => s.id === slot.id)}
            disabled={isLocked}
            onToggleVote={handleToggleSlot}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>Lieux / idées</Text>
      <View style={styles.groupList}>
        {summary.rankedPlaces.map((place, idx) => (
          <VoteOptionRow
            key={place.id}
            option={place}
            currentVoter={voterName}
            isLeader={summary.topPlaces.some((p) => p.id === place.id)}
            isBackup={idx === 1 && !summary.topPlaces.some((p) => p.id === place.id)}
            budgetCap={outing.budgetCap}
            disabled={isLocked}
            onToggleVote={handleTogglePlace}
          />
        ))}
      </View>

      <View style={styles.expenseCard}>
        <Text style={styles.sectionTitle}>
          Avances & tickets {summary.totalAdvanced > 0 ? `(Total : ${summary.totalAdvanced} €)` : ''}
        </Text>
        {summary.fairSharePerPerson !== null && (
          <Text style={styles.fairShareText}>
            Repère moyen : ~{summary.fairSharePerPerson} € par participant ({outing.participants.length})
          </Text>
        )}
        {outing.expenses.map((exp) => (
          <View key={exp.id} style={styles.expenseRow}>
            <Text style={styles.expenseText}>
              {exp.paidBy} • {exp.label}
            </Text>
            <Text style={styles.expenseAmount}>{exp.amount} €</Text>
          </View>
        ))}

        <View style={styles.expenseInputs}>
          <TextInput
            style={[styles.voterInput, { flex: 1.4 }]}
            placeholder="Ex. Résa / tournée"
            placeholderTextColor="#64748B"
            value={expenseLabel}
            onChangeText={setExpenseLabel}
          />
          <TextInput
            style={[styles.voterInput, { flex: 0.7 }]}
            placeholder="€"
            placeholderTextColor="#64748B"
            keyboardType="numeric"
            value={expenseAmount}
            onChangeText={setExpenseAmount}
          />
          <TouchableOpacity style={styles.addExpBtn} onPress={handleAddExpense}>
            <Text style={styles.addExpBtnText}>+ Noter</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.actionsBox}>
        {outing.status === 'voting' && (
          <TouchableOpacity style={styles.primaryAction} onPress={handleDecideOuting}>
            <Text style={styles.actionText}>Valider le plan</Text>
          </TouchableOpacity>
        )}

        {outing.status === 'decided' && (
          <>
            <TouchableOpacity style={styles.doneAction} onPress={handleMarkDone}>
              <Text style={styles.actionText}>Marquer comme terminée</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryAction} onPress={handleReopenVote}>
              <Text style={styles.secondaryActionText}>Rouvrir le vote</Text>
            </TouchableOpacity>
          </>
        )}

        {outing.status === 'done' && (
          <TouchableOpacity style={styles.secondaryAction} onPress={handleReopenVote}>
            <Text style={styles.secondaryActionText}>Remettre en vote</Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
        <SpotMapPicker
          initialLocationLabel={outing.title}
          onClose={() => setMapOpen(false)}
          onSelectSpotLabel={handleAddSpotFromMap}
        />
      </Modal>
    </ScrollView>
  );
};

function useMemoizedVoters(participants: string[], current: string): string[] {
  const list = [...participants];
  const cleanCurrent = current.trim();
  if (
    cleanCurrent &&
    !list.some((item) => item.toLowerCase() === cleanCurrent.toLowerCase())
  ) {
    list.push(cleanCurrent);
  }
  return list;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 48,
    gap: 12,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backText: {
    color: colors.skySoft,
    fontSize: 15,
    fontWeight: '600',
  },
  mapActionText: {
    color: colors.successSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  cloneText: {
    color: colors.skySoft,
    fontSize: 13,
    fontWeight: '600',
  },
  deleteText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 13,
    color: colors.textMuted,
  },
  summaryCard: {
    backgroundColor: colors.surfaceAccent,
    borderWidth: 1,
    borderColor: '#1E40AF',
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 8,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.skySoft,
    letterSpacing: 0.6,
  },
  summaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 21,
  },
  backupText: {
    fontSize: 13,
    color: colors.purple,
  },
  warnText: {
    fontSize: 12,
    color: colors.warning,
  },
  tieBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1B4B',
    padding: 10,
    borderRadius: 10,
    gap: 8,
  },
  tieNote: {
    fontSize: 12,
    color: colors.warning,
    flex: 1,
  },
  tieBtn: {
    backgroundColor: '#D97706',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  tieBtnText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  copyRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  copyBtn: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  copyBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  copyAltBtn: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  copyAltBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  voterBox: {
    gap: 8,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  voterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  voterPillActive: {
    backgroundColor: '#0284C7',
    borderColor: colors.sky,
  },
  voterPillText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  voterPillTextActive: {
    color: colors.textPrimary,
  },
  voterInput: {
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
  },
  groupList: {
    gap: 8,
  },
  expenseCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
    marginTop: 4,
  },
  fairShareText: {
    fontSize: 12,
    color: colors.skySoft,
  },
  expenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  expenseText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  expenseAmount: {
    color: colors.successSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  expenseInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  addExpBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.md,
  },
  addExpBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  actionsBox: {
    marginTop: 10,
    gap: 10,
  },
  primaryAction: {
    backgroundColor: colors.success,
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  doneAction: {
    backgroundColor: '#334155',
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  secondaryAction: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 13,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  actionText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryActionText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
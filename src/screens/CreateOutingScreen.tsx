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
import { colors, radius, spacing } from '../theme/theme';
import { Outing } from '../types/outing';
import { createId, detectOutdoorOption } from '../utils/summary';

interface CreateOutingScreenProps {
  onCancel: () => void;
  onCreate: (outing: Outing) => void;
}

const VIBES = ['Posé', 'Festif', 'Actif', 'Food'];
const SLOT_PRESETS = ['Ven 19h30', 'Ven 21h00', 'Sam 19h30', 'Dim 17h30'];
const PLACE_PRESETS = [
  'Terrasse du coin',
  'Bar à jeux',
  'Resto street-food',
  'Chez un pote',
];

function appendPreset(currentText: string, preset: string): string {
  const parts = currentText
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.some((p) => p.toLowerCase() === preset.toLowerCase())) {
    return currentText;
  }
  return parts.length === 0 ? preset : `${parts.join(', ')}, ${preset}`;
}

export const CreateOutingScreen: React.FC<CreateOutingScreenProps> = ({
  onCancel,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [vibe, setVibe] = useState('Posé');
  const [budgetText, setBudgetText] = useState('20');
  const [slotsText, setSlotsText] = useState('Ven 19h30, Sam 19h30');
  const [placesText, setPlacesText] = useState('Terrasse du coin, Bar à jeux');
  const [mapOpen, setMapOpen] = useState(false);

  const handleSubmit = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert('Titre requis', 'Donne un nom court à la sortie (ex. Verre vendredi).');
      return;
    }

    const slots = slotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({
        id: createId('slot'),
        label,
        votes: [],
        isOutdoor: detectOutdoorOption(label),
      }));

    const places = placesText
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((label) => ({
        id: createId('place'),
        label,
        votes: [],
        estimatedCost: null,
        isOutdoor: detectOutdoorOption(label),
      }));

    if (slots.length === 0 || places.length === 0) {
      Alert.alert(
        'Options incomplètes',
        'Ajoute au moins 1 créneau et 1 lieu (via les boutons rapides ou virgules).'
      );
      return;
    }

    const parsedBudget = Number(budgetText.replace(',', '.'));
    const budgetCap =
      Number.isFinite(parsedBudget) && parsedBudget > 0
        ? Math.round(parsedBudget)
        : null;

    const newOuting: Outing = {
      id: createId('outing'),
      title: cleanTitle,
      vibe,
      budgetCap,
      status: 'voting',
      participants: [],
      slots,
      places,
      expenses: [],
      createdAt: new Date().toISOString(),
    };

    onCreate(newOuting);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onCancel}>
          <Text style={styles.cancelText}>Annuler</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Nouvelle sortie</Text>
        <View style={{ width: 56 }} />
      </View>

      <Text style={styles.label}>Nom de la sortie</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex. Kebab + balade au lac"
        placeholderTextColor="#64748B"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Ambiance</Text>
      <View style={styles.chipsRow}>
        {VIBES.map((item) => {
          const active = vibe === item;
          return (
            <TouchableOpacity
              key={item}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setVibe(item)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Budget max indicatif (€ / personne)</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex. 20 (vide = budget libre)"
        placeholderTextColor="#64748B"
        keyboardType="numeric"
        value={budgetText}
        onChangeText={setBudgetText}
      />

      <Text style={styles.label}>Créneaux (ajout rapide ou virgules)</Text>
      <View style={styles.chipsRow}>
        {SLOT_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset}
            style={styles.presetChip}
            onPress={() => setSlotsText((prev) => appendPreset(prev, preset))}
          >
            <Text style={styles.presetChipText}>+ {preset}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        style={[styles.input, styles.multiline]}
        multiline
        value={slotsText}
        onChangeText={setSlotsText}
      />

      <View style={styles.placeHeaderRow}>
        <Text style={styles.label}>Lieux / idées</Text>
        <TouchableOpacity style={styles.mapOpenBtn} onPress={() => setMapOpen(true)}>
          <Text style={styles.mapOpenBtnText}>Carte & horaires</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipsRow}>
        {PLACE_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset}
            style={styles.presetChip}
            onPress={() => setPlacesText((prev) => appendPreset(prev, preset))}
          >
            <Text style={styles.presetChipText}>+ {preset}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        style={[styles.input, styles.multiline]}
        multiline
        value={placesText}
        onChangeText={setPlacesText}
      />

      <TouchableOpacity
        style={styles.submitBtn}
        activeOpacity={0.85}
        onPress={handleSubmit}
      >
        <Text style={styles.submitText}>Lancer le vote</Text>
      </TouchableOpacity>

      <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
        <SpotMapPicker
          initialLocationLabel={title}
          onClose={() => setMapOpen(false)}
          onSelectSpotLabel={(spotLabel) => {
            setPlacesText((prev) => appendPreset(prev, spotLabel));
            setMapOpen(false);
          }}
        />
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 40,
    gap: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cancelText: {
    color: colors.skySoft,
    fontSize: 15,
    fontWeight: '600',
  },
  screenTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
  },
  placeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  mapOpenBtn: {
    backgroundColor: colors.surfaceAccent,
    borderWidth: 1,
    borderColor: colors.sky,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  mapOpenBtnText: {
    color: colors.skySoft,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  multiline: {
    minHeight: 62,
    textAlignVertical: 'top',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: '#3B82F6',
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.textPrimary,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAccent,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  presetChipText: {
    color: colors.skySoft,
    fontSize: 12,
    fontWeight: '600',
  },
  submitBtn: {
    marginTop: 18,
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  submitText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
});
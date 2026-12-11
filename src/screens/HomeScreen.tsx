import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { OutingCard } from '../components/OutingCard';
import { colors, radius, spacing } from '../theme/theme';
import { Outing } from '../types/outing';

interface HomeScreenProps {
  outings: Outing[];
  onOpenOuting: (id: string) => void;
  onOpenCreate: () => void;
  onOpenMap: () => void;
}

type FilterTab = 'active' | 'done';

const STATUS_PRIORITY: Record<Outing['status'], number> = {
  voting: 0,
  decided: 1,
  done: 2,
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  outings,
  onOpenOuting,
  onOpenCreate,
  onOpenMap,
}) => {
  const [tab, setTab] = useState<FilterTab>('active');
  const [query, setQuery] = useState('');

  const filteredOutings = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();
    const base = outings.filter((o) => {
      const matchesTab = tab === 'done' ? o.status === 'done' : o.status !== 'done';
      if (!matchesTab) return false;
      if (!cleanQ) return true;

      const inTitle = o.title.toLowerCase().includes(cleanQ);
      const inVibe = o.vibe.toLowerCase().includes(cleanQ);
      const inPlaces = o.places.some((p) => p.label.toLowerCase().includes(cleanQ));
      return inTitle || inVibe || inPlaces;
    });

    return [...base].sort(
      (a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]
    );
  }, [outings, tab, query]);

  const openVotesCount = outings.filter((o) => o.status === 'voting').length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.appTitle}>Sorties Potes</Text>
            <Text style={styles.subtitle}>
              {openVotesCount > 0
                ? `${openVotesCount} vote${openVotesCount > 1 ? 's' : ''} en attente`
                : 'Aucune décision en attente'}
            </Text>
          </View>

          <TouchableOpacity style={styles.mapShortcut} onPress={onOpenMap}>
            <Text style={styles.mapShortcutText}>Carte & horaires</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Filtrer par sortie, lieu ou ambiance..."
          placeholderTextColor="#64748B"
        />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'active' && styles.tabBtnActive]}
          onPress={() => setTab('active')}
        >
          <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>
            En cours ({outings.filter((o) => o.status !== 'done').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'done' && styles.tabBtnActive]}
          onPress={() => setTab('done')}
        >
          <Text style={[styles.tabText, tab === 'done' && styles.tabTextActive]}>
            Passées ({outings.filter((o) => o.status === 'done').length})
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredOutings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Aucune sortie ici</Text>
            <Text style={styles.emptyDesc}>
              Lance une sortie rapide ou ouvre la carte pour repérer un spot ouvert.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <OutingCard outing={item} onPress={onOpenOuting} />
        )}
      />

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={onOpenCreate}
      >
        <Text style={styles.fabText}>+ Nouvelle sortie</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 8,
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  appTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  mapShortcut: {
    backgroundColor: colors.surfaceAccent,
    borderWidth: 1,
    borderColor: colors.sky,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  mapShortcutText: {
    color: colors.skySoft,
    fontSize: 12,
    fontWeight: '700',
  },
  searchInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginVertical: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.primarySoft,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 6,
    paddingBottom: 100,
  },
  emptyBox: {
    marginTop: 44,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 20,
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
});
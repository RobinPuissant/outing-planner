import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SpotMapPicker } from './src/components/SpotMapPicker';
import { CreateOutingScreen } from './src/screens/CreateOutingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OutingDetailScreen } from './src/screens/OutingDetailScreen';
import { loadOutings, saveOutings } from './src/storage/outingStorage';
import { colors } from './src/theme/theme';
import { Outing } from './src/types/outing';
import { createId } from './src/utils/summary';

type ActiveRoute =
  | { name: 'home' }
  | { name: 'create' }
  | { name: 'detail'; outingId: string };

export default function App() {
  const [outings, setOutings] = useState<Outing[]>([]);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<ActiveRoute>({ name: 'home' });
  const [standaloneMapOpen, setStandaloneMapOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadOutings().then((items) => {
      if (mounted) {
        setOutings(items);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = async (next: Outing[]) => {
    setOutings(next);
    await saveOutings(next);
  };

  const handleCreateOuting = async (newOuting: Outing) => {
    const next = [newOuting, ...outings];
    await persist(next);
    setRoute({ name: 'detail', outingId: newOuting.id });
  };

  const handleUpdateOuting = async (updated: Outing) => {
    const next = outings.map((item) => (item.id === updated.id ? updated : item));
    await persist(next);
  };

  const handleDeleteOuting = async (id: string) => {
    const next = outings.filter((item) => item.id !== id);
    await persist(next);
    setRoute({ name: 'home' });
  };

  const handleCreateFromMapSpot = async (spotLabel: string, isOutdoor: boolean) => {
    const fresh: Outing = {
      id: createId('outing'),
      title: `Sortie : ${spotLabel}`,
      vibe: 'Posé',
      budgetCap: 20,
      status: 'voting',
      participants: ['Moi'],
      slots: [
        { id: createId('slot'), label: 'Ce soir 20h00', votes: ['Moi'] },
        { id: createId('slot'), label: 'Demain 19h30', votes: [] },
      ],
      places: [
        {
          id: createId('place'),
          label: spotLabel,
          votes: ['Moi'],
          estimatedCost: null,
          isOutdoor,
        },
      ],
      expenses: [],
      createdAt: new Date().toISOString(),
    };
    setStandaloneMapOpen(false);
    await handleCreateOuting(fresh);
  };

  const selectedOuting = useMemo(() => {
    if (route.name !== 'detail') return null;
    return outings.find((o) => o.id === route.outingId) ?? null;
  }, [outings, route]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.sky} />
          </View>
        ) : route.name === 'create' ? (
          <CreateOutingScreen
            onCancel={() => setRoute({ name: 'home' })}
            onCreate={handleCreateOuting}
          />
        ) : route.name === 'detail' && selectedOuting ? (
          <OutingDetailScreen
            outing={selectedOuting}
            onBack={() => setRoute({ name: 'home' })}
            onUpdateOuting={handleUpdateOuting}
            onDuplicateOuting={handleCreateOuting}
            onDeleteOuting={handleDeleteOuting}
          />
        ) : (
          <HomeScreen
            outings={outings}
            onOpenOuting={(outingId) => setRoute({ name: 'detail', outingId })}
            onOpenCreate={() => setRoute({ name: 'create' })}
            onOpenMap={() => setStandaloneMapOpen(true)}
          />
        )}

        <Modal
          visible={standaloneMapOpen}
          animationType="slide"
          onRequestClose={() => setStandaloneMapOpen(false)}
        >
          <SpotMapPicker
            onClose={() => setStandaloneMapOpen(false)}
            onSelectSpotLabel={handleCreateFromMapSpot}
          />
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loader: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
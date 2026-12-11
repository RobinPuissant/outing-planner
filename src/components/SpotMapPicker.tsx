import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { colors, radius, spacing } from '../theme/theme';
import { NearbySpot, SpotCategory } from '../types/outing';
import {
  DEFAULT_CENTER,
  evaluateOpenAtTime,
  fetchNearbySpots,
  geocodeLocation,
  GeoCenter,
  parseSearchQuery,
} from '../utils/spotSearch';

interface SpotMapPickerProps {
  initialLocationLabel?: string;
  onSelectSpotLabel: (label: string, isOutdoor: boolean) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<SpotCategory | 'all', string> = {
  all: 'Tout',
  kebab: 'Kebab / Snack',
  restaurant: 'Resto',
  lake: 'Lac / Parc',
  shop: 'Magasin',
};

export const SpotMapPicker: React.FC<SpotMapPickerProps> = ({
  initialLocationLabel = '',
  onSelectSpotLabel,
  onClose,
}) => {
  const [searchInput, setSearchInput] = useState(
    initialLocationLabel ? `${initialLocationLabel} 21:00` : 'kebab 21:00'
  );
  const [center, setCenter] = useState<GeoCenter>(DEFAULT_CENTER);
  const [spots, setSpots] = useState<NearbySpot[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<SpotCategory | 'all'>('all');
  const [selectedSpot, setSelectedSpot] = useState<NearbySpot | null>(null);
  const [onlyOpenAtTime, setOnlyOpenAtTime] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsed = useMemo(() => parseSearchQuery(searchInput), [searchInput]);

  const loadForCenter = async (targetCenter: GeoCenter) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const results = await fetchNearbySpots(targetCenter, 3500);
      setSpots(results);
      setSelectedSpot(results[0] ?? null);
    } catch {
      setErrorMsg('Impossible de charger les spots autour (vérifie la connexion).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForCenter(DEFAULT_CENTER);
  }, []);

  const handleSearchSubmit = async () => {
    if (parsed.categoryFilter !== 'all') {
      setSelectedCategory(parsed.categoryFilter);
    }

    if (parsed.locationQuery) {
      setLoading(true);
      setErrorMsg(null);
      try {
        const found = await geocodeLocation(parsed.locationQuery);
        if (found) {
          setCenter(found);
          await loadForCenter(found);
          return;
        }
      } finally {
        setLoading(false);
      }
    }

    await loadForCenter(center);
  };

  const filteredSpots = useMemo(() => {
    return spots.filter((spot) => {
      if (selectedCategory !== 'all' && spot.category !== selectedCategory) {
        return false;
      }
      if (onlyOpenAtTime && parsed.targetMinutes !== null) {
        const evalRes = evaluateOpenAtTime(spot.openingHoursRaw, parsed.targetMinutes);
        if (evalRes.status === 'closed') {
          return false;
        }
      }
      return true;
    });
  }, [spots, selectedCategory, onlyOpenAtTime, parsed.targetMinutes]);

  const activeSpot =
    selectedSpot && filteredSpots.some((s) => s.id === selectedSpot.id)
      ? selectedSpot
      : filteredSpots[0] ?? null;

  const activeEval = activeSpot
    ? evaluateOpenAtTime(activeSpot.openingHoursRaw, parsed.targetMinutes)
    : null;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.closeText}>← Fermer</Text>
        </TouchableOpacity>
        <Text style={styles.zoneText} numberOfLines={1}>
          {center.label}
        </Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Ex. kebab 22:30, lac 17h, magasin 19:00, Nantes"
          placeholderTextColor="#64748B"
          returnKeyType="search"
          onSubmitEditing={handleSearchSubmit}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={handleSearchSubmit}>
          <Text style={styles.searchBtnText}>Chercher</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {(Object.keys(CATEGORY_LABELS) as Array<SpotCategory | 'all'>).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {CATEGORY_LABELS[cat]}
              </Text>
            </TouchableOpacity>
          );
        })}

        {parsed.formattedTime && (
          <TouchableOpacity
            style={[styles.filterChip, onlyOpenAtTime && styles.timeChipActive]}
            onPress={() => setOnlyOpenAtTime((v) => !v)}
          >
            <Text style={styles.filterTextActive}>
              {onlyOpenAtTime ? `Libre à ${parsed.formattedTime}` : `Heure ${parsed.formattedTime} (tous)`}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <View style={styles.mapBox}>
        <MapView
          style={styles.map}
          region={{
            latitude: activeSpot ? activeSpot.latitude : center.latitude,
            longitude: activeSpot ? activeSpot.longitude : center.longitude,
            latitudeDelta: 0.035,
            longitudeDelta: 0.035,
          }}
        >
          <UrlTile
            urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maximumZ={19}
          />
          {filteredSpots.map((spot) => (
            <Marker
              key={spot.id}
              coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
              title={spot.name}
              description={spot.openingHoursRaw ?? CATEGORY_LABELS[spot.category]}
              onPress={() => setSelectedSpot(spot)}
            />
          ))}
        </MapView>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color={colors.sky} />
          </View>
        )}
      </View>

      {filteredSpots.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickSpotsRow}
        >
          {filteredSpots.slice(0, 12).map((spot) => {
            const isSel = activeSpot?.id === spot.id;
            return (
              <TouchableOpacity
                key={spot.id}
                style={[styles.quickSpotPill, isSel && styles.quickSpotPillActive]}
                onPress={() => setSelectedSpot(spot)}
              >
                <Text
                  style={[styles.quickSpotText, isSel && styles.quickSpotTextActive]}
                  numberOfLines={1}
                >
                  {spot.name} ({spot.distanceMeters} m)
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

      {activeSpot && activeEval ? (
        <View style={styles.spotCard}>
          <View style={styles.spotHeader}>
            <Text style={styles.spotName} numberOfLines={1}>
              {activeSpot.name}
            </Text>
            <Text style={styles.spotDist}>{activeSpot.distanceMeters} m</Text>
          </View>

          <Text style={styles.spotCat}>
            {CATEGORY_LABELS[activeSpot.category]}
            {parsed.formattedTime ? ` • Cible : ${parsed.formattedTime}` : ''}
          </Text>

          <Text
            style={[
              styles.hoursText,
              activeEval.status === 'open' && styles.openText,
              activeEval.status === 'closed' && styles.closedText,
            ]}
          >
            {activeEval.label}
          </Text>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() =>
              onSelectSpotLabel(
                activeSpot.name,
                activeSpot.category === 'lake'
              )
            }
          >
            <Text style={styles.addBtnText}>+ Ajouter ce lieu</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.emptySpot}>
          <Text style={styles.emptySpotText}>
            Aucun lieu trouvé avec ces filtres. Essaie une autre heure ou catégorie.
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeText: {
    color: colors.skySoft,
    fontSize: 14,
    fontWeight: '700',
  },
  zoneText: {
    color: colors.textMuted,
    fontSize: 12,
    maxWidth: 190,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  searchBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  searchBtnText: {
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  filterChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: '#3B82F6',
  },
  timeChipActive: {
    backgroundColor: '#15803D',
    borderColor: '#22C55E',
  },
  filterText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  mapBox: {
    height: 205,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(9, 13, 26, 0.85)',
    padding: 8,
    borderRadius: radius.pill,
  },
  quickSpotsRow: {
    gap: 6,
    paddingVertical: 2,
  },
  quickSpotPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    maxWidth: 200,
  },
  quickSpotPillActive: {
    backgroundColor: colors.surfaceAccent,
    borderColor: colors.sky,
  },
  quickSpotText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  quickSpotTextActive: {
    color: colors.skySoft,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
  },
  spotCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  spotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  spotName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  spotDist: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  spotCat: {
    fontSize: 12,
    color: colors.skySoft,
  },
  hoursText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  openText: {
    color: colors.successSoft,
    fontWeight: '600',
  },
  closedText: {
    color: colors.danger,
    fontWeight: '600',
  },
  addBtn: {
    marginTop: 4,
    backgroundColor: colors.success,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  addBtnText: {
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  emptySpot: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptySpotText: {
    color: colors.textMuted,
    fontSize: 13,
  },
});
import { NearbySpot, SpotCategory } from '../types/outing';

export interface GeoCenter { latitude: number; longitude: number; label: string; }
export interface ParsedSearchQuery {
  targetMinutes: number | null;
  formattedTime: string | null;
  categoryFilter: SpotCategory | 'all';
  locationQuery: string;
}
export type OpenAvailability = 'open' | 'closed' | 'unknown';

export const DEFAULT_CENTER: GeoCenter = {
  latitude: 47.258,
  longitude: -1.519,
  label: 'Saint-Joseph / Carquefou',
};

export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  let working = rawQuery.trim();
  let targetMinutes: number | null = null;
  let formattedTime: string | null = null;

  const timeMatch = working.match(/\b([01]?\d|2[0-3])\s*[:hH]\s*([0-5]\d)?\b/);
  if (timeMatch) {
    const hours = Number(timeMatch[1]);
    const mins = timeMatch[2] ? Number(timeMatch[2]) : 0;
    targetMinutes = hours * 60 + mins;
    formattedTime = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    working = working.replace(timeMatch[0], ' ').trim();
  }

  const lower = working.toLowerCase();
  let categoryFilter: SpotCategory | 'all' = 'all';
  if (/\b(kebab|snack|tacos|burger|fast[\s-]?food)\b/.test(lower)) {
    categoryFilter = 'kebab';
    working = working.replace(/\b(kebab|snack|tacos|burger|fast[\s-]?food)\b/gi, ' ').trim();
  } else if (/\b(resto|restaurant|pizzeria|brasserie|bouffe)\b/.test(lower)) {
    categoryFilter = 'restaurant';
    working = working.replace(/\b(resto|restaurant|pizzeria|brasserie|bouffe)\b/gi, ' ').trim();
  } else if (/\b(lac|etang|étang|eau|plage|parc|riviere|rivière)\b/.test(lower)) {
    categoryFilter = 'lake';
    working = working.replace(/\b(lac|etang|étang|eau|plage|parc|riviere|rivière)\b/gi, ' ').trim();
  } else if (/\b(magasin|supermarche|supermarché|epicerie|épicerie|boutique|shop)\b/.test(lower)) {
    categoryFilter = 'shop';
    working = working.replace(/\b(magasin|supermarche|supermarché|epicerie|épicerie|boutique|shop)\b/gi, ' ').trim();
  }

  return { targetMinutes, formattedTime, categoryFilter, locationQuery: working.replace(/\s{2,}/g, ' ').trim() };
}

function parseClockToMinutes(clock: string): number | null {
  const match = clock.trim().match(/^([01]?\d|2[0-3])(?::([0-5]\d))?$/);
  if (!match) return null;
  return Number(match[1]) * 60 + (match[2] ? Number(match[2]) : 0);
}

export function evaluateOpenAtTime(openingHours: string | null, targetMinutes: number | null): { status: OpenAvailability; label: string } {
  if (!openingHours || !openingHours.trim()) return { status: 'unknown', label: 'Horaires non renseignés' };
  const raw = openingHours.trim();
  if (raw === '24/7') return { status: 'open', label: 'Ouvert 24h/24 • 24/7' };
  if (targetMinutes === null) return { status: 'unknown', label: raw };

  const rangeRegex = /\b([01]?\d|2[0-3](?::[0-5]\d)?)\s*-\s*([01]?\d|2[0-4](?::[0-5]\d)?)\b/g;
  const ranges: Array<{ start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = rangeRegex.exec(raw)) !== null) {
    const start = parseClockToMinutes(m[1] ?? '');
    const endRaw = m[2] ?? '';
    const end = endRaw === '24:00' || endRaw === '24' ? 1440 : parseClockToMinutes(endRaw);
    if (start !== null && end !== null) ranges.push({ start, end });
  }
  if (ranges.length === 0) return { status: 'unknown', label: raw };

  const isOpen = ranges.some((r) => (r.end >= r.start ? targetMinutes >= r.start && targetMinutes <= r.end : targetMinutes >= r.start || targetMinutes <= r.end));
  return isOpen
    ? { status: 'open', label: `Ouvert à l'heure visée • ${raw}` }
    : { status: 'closed', label: `Fermé à l'heure visée • ${raw}` };
}

export function distanceBetweenMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function geocodeLocation(query: string): Promise<GeoCenter | null> {
  const clean = query.trim();
  if (!clean) return null;
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(clean)}`, {
    headers: { 'User-Agent': 'SortiesPotesApp/1.3' },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) return null;
  const lat = Number(data[0].lat);
  const lon = Number(data[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const shortName = String(data[0].display_name ?? clean).split(',').slice(0, 2).join(',').trim();
  return { latitude: lat, longitude: lon, label: shortName || clean };
}

function classifyOsmTags(tags: Record<string, string>): SpotCategory | null {
  const cuisine = (tags.cuisine ?? '').toLowerCase();
  if (tags.amenity === 'fast_food' || cuisine.includes('kebab') || cuisine.includes('burger') || cuisine.includes('tacos')) return 'kebab';
  if (tags.amenity === 'restaurant') return 'restaurant';
  if (tags.natural === 'water' || tags.leisure === 'park') return 'lake';
  if (tags.shop) return 'shop';
  return null;
}

export async function fetchNearbySpots(center: GeoCenter, radiusMeters = 3500): Promise<NearbySpot[]> {
  const overpassQuery = `[out:json][timeout:12];(node["amenity"="fast_food"](around:${radiusMeters},${center.latitude},${center.longitude});node["amenity"="restaurant"](around:${radiusMeters},${center.latitude},${center.longitude});node["shop"](around:${radiusMeters},${center.latitude},${center.longitude});way["natural"="water"]["name"](around:${radiusMeters},${center.latitude},${center.longitude});node["natural"="water"]["name"](around:${radiusMeters},${center.latitude},${center.longitude}););out center 50;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'SortiesPotesApp/1.3' },
    body: `data=${encodeURIComponent(overpassQuery)}`,
  });
  if (!res.ok) throw new Error('Service carte temporairement indisponible');
  const json = await res.json();
  const elements = Array.isArray(json.elements) ? json.elements : [];
  const spots: NearbySpot[] = [];

  for (const el of elements) {
    const tags = (el.tags ?? {}) as Record<string, string>;
    const category = classifyOsmTags(tags);
    const name = (tags.name ?? '').trim();
    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lon = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (!category || !name || typeof lat !== 'number' || typeof lon !== 'number') continue;

    spots.push({
      id: `${el.type ?? 'node'}_${el.id}`,
      name,
      category,
      latitude: lat,
      longitude: lon,
      openingHoursRaw: tags.opening_hours ?? null,
      distanceMeters: distanceBetweenMeters(center.latitude, center.longitude, lat, lon),
    });
  }
  return spots.sort((a, b) => a.distanceMeters - b.distanceMeters);
}
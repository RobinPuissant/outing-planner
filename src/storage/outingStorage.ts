import AsyncStorage from '@react-native-async-storage/async-storage';
import { Outing } from '../types/outing';

const STORAGE_KEY = '@outing_planner_v1_items';

const SEED_OUTINGS: Outing[] = [
  {
    id: 'seed_1',
    title: 'Apéro & tapas vendredi',
    vibe: 'Posé',
    budgetCap: 22,
    status: 'voting',
    participants: ['Léo', 'Camille', 'Sam'],
    slots: [
      { id: 's1', label: 'Ven 19h30', votes: ['Léo', 'Camille'] },
      { id: 's2', label: 'Ven 20h30', votes: ['Sam', 'Léo'] },
      { id: 's3', label: 'Sam 19h00', votes: ['Camille'] },
    ],
    places: [
      { id: 'p1', label: 'Terrasse du Comptoir', votes: ['Léo', 'Camille'], estimatedCost: 20, isOutdoor: true },
      { id: 'p2', label: 'Chez Marco (intérieur)', votes: ['Sam'], estimatedCost: 28, isOutdoor: false },
    ],
    expenses: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed_2',
    title: 'Ciné + burger',
    vibe: 'Classique',
    budgetCap: 25,
    status: 'decided',
    participants: ['Léo', 'Camille', 'Sam', 'Nora'],
    slots: [
      { id: 's4', label: 'Dim 18h00', votes: ['Léo', 'Camille', 'Nora'] },
      { id: 's5', label: 'Dim 20h00', votes: ['Sam'] },
    ],
    places: [
      { id: 'p3', label: 'Ciné Pathé + Smash Burger', votes: ['Léo', 'Camille', 'Sam', 'Nora'], estimatedCost: 24 },
      { id: 'p4', label: 'Kebab & jeux chez Léo', votes: ['Sam'], estimatedCost: 12 },
    ],
    expenses: [{ id: 'e1', paidBy: 'Léo', label: 'Places ciné groupées', amount: 44 }],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    decidedAt: new Date().toISOString(),
  },
];

function normalizeOuting(raw: Partial<Outing>): Outing {
  return {
    id: raw.id ?? `outing_${Date.now()}`,
    title: raw.title ?? 'Sortie sans titre',
    vibe: raw.vibe ?? 'Posé',
    budgetCap: typeof raw.budgetCap === 'number' ? raw.budgetCap : null,
    status: raw.status ?? 'voting',
    participants: Array.isArray(raw.participants) ? raw.participants : [],
    slots: Array.isArray(raw.slots) ? raw.slots : [],
    places: Array.isArray(raw.places) ? raw.places : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    createdAt: raw.createdAt ?? new Date().toISOString(),
    decidedAt: raw.decidedAt,
  };
}

export async function loadOutings(): Promise<Outing[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      await saveOutings(SEED_OUTINGS);
      return SEED_OUTINGS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((item) => normalizeOuting(item)) : SEED_OUTINGS;
  } catch {
    return SEED_OUTINGS;
  }
}

export async function saveOutings(outings: Outing[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(outings));
}
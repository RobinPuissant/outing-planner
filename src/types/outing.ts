export type OutingStatus = 'voting' | 'decided' | 'done';
export type SpotCategory = 'kebab' | 'restaurant' | 'lake' | 'shop';

export interface NearbySpot {
  id: string;
  name: string;
  category: SpotCategory;
  latitude: number;
  longitude: number;
  openingHoursRaw: string | null;
  distanceMeters: number;
}

export interface VoteOption {
  id: string;
  label: string;
  votes: string[];
  estimatedCost?: number | null;
  isOutdoor?: boolean;
}

export interface AdvanceExpense {
  id: string;
  paidBy: string;
  label: string;
  amount: number;
}

export interface Outing {
  id: string;
  title: string;
  vibe: string;
  budgetCap: number | null;
  status: OutingStatus;
  participants: string[];
  slots: VoteOption[];
  places: VoteOption[];
  expenses: AdvanceExpense[];
  createdAt: string;
  decidedAt?: string;
}

export interface OutingSummaryResult {
  rankedSlots: VoteOption[];
  rankedPlaces: VoteOption[];
  topSlots: VoteOption[];
  topPlaces: VoteOption[];
  hasSlotTie: boolean;
  hasPlaceTie: boolean;
  selectedSlot: VoteOption | null;
  selectedPlace: VoteOption | null;
  backupSlot: VoteOption | null;
  backupPlace: VoteOption | null;
  outdoorWarning: boolean;
  overBudgetPlaces: string[];
  totalAdvanced: number;
  fairSharePerPerson: number | null;
  shortShareText: string;
  fullShareText: string;
}
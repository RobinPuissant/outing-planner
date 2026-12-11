import { AdvanceExpense, Outing, OutingSummaryResult, VoteOption } from '../types/outing';

const OUTDOOR_KEYWORDS = [
  'terrasse', 'parc', 'rooftop', 'plage', 'balade', 'pique-nique',
  'piquenique', 'extérieur', 'exterieur', 'jardin', 'quai', 'forêt', 'foret', 'lac', 'étang', 'etang',
];

export function detectOutdoorOption(label: string, explicitFlag?: boolean): boolean {
  if (typeof explicitFlag === 'boolean') return explicitFlag;
  const lower = label.toLowerCase();
  return OUTDOOR_KEYWORDS.some((kw) => lower.includes(kw));
}

export function rankOptions(options: VoteOption[]): VoteOption[] {
  return [...options].sort((a, b) => b.votes.length - a.votes.length);
}

export function getLeadingOptions(options: VoteOption[]): {
  leaders: VoteOption[];
  maxVotes: number;
  hasTie: boolean;
} {
  if (options.length === 0) return { leaders: [], maxVotes: 0, hasTie: false };
  let maxVotes = 0;
  for (const opt of options) {
    if (opt.votes.length > maxVotes) maxVotes = opt.votes.length;
  }
  if (maxVotes === 0) return { leaders: options, maxVotes: 0, hasTie: options.length > 1 };
  const leaders = options.filter((opt) => opt.votes.length === maxVotes);
  return { leaders, maxVotes, hasTie: leaders.length > 1 };
}

export function pickRandomLeader(options: VoteOption[]): VoteOption | null {
  const { leaders } = getLeadingOptions(options);
  if (leaders.length === 0) return null;
  return leaders[Math.floor(Math.random() * leaders.length)] ?? null;
}

export function buildOutingSummary(outing: Outing): OutingSummaryResult {
  const rankedSlots = rankOptions(outing.slots);
  const rankedPlaces = rankOptions(outing.places);
  const slotEval = getLeadingOptions(outing.slots);
  const placeEval = getLeadingOptions(outing.places);

  const selectedSlot = rankedSlots[0] ?? null;
  const selectedPlace = rankedPlaces[0] ?? null;
  const backupSlot = rankedSlots.find((s) => s.id !== selectedSlot?.id) ?? null;
  const backupPlace = rankedPlaces.find((p) => p.id !== selectedPlace?.id) ?? null;

  const outdoorWarning =
    (selectedPlace ? detectOutdoorOption(selectedPlace.label, selectedPlace.isOutdoor) : false) ||
    (selectedSlot ? detectOutdoorOption(selectedSlot.label, selectedSlot.isOutdoor) : false);

  const overBudgetPlaces: string[] = [];
  if (outing.budgetCap && outing.budgetCap > 0) {
    for (const p of outing.places) {
      if (typeof p.estimatedCost === 'number' && p.estimatedCost > outing.budgetCap) {
        overBudgetPlaces.push(`${p.label} (~${p.estimatedCost} €)`);
      }
    }
  }

  const expenses = Array.isArray(outing.expenses) ? outing.expenses : [];
  const totalAdvanced = Math.round(expenses.reduce((acc, e) => acc + e.amount, 0) * 100) / 100;
  const memberCount = outing.participants.length;
  const fairSharePerPerson =
    totalAdvanced > 0 && memberCount > 0
      ? Math.round((totalAdvanced / memberCount) * 100) / 100
      : null;

  const budgetPart = outing.budgetCap && outing.budgetCap > 0 ? ` (~${outing.budgetCap} € max/pers.)` : '';
  const slotLabel = selectedSlot ? selectedSlot.label : 'Créneau à définir';
  const placeLabel = selectedPlace ? selectedPlace.label : 'Lieu à définir';
  const vibeLabel = outing.vibe.trim() ? ` [${outing.vibe.trim()}]` : '';
  const shortShareText = `${outing.title}${vibeLabel} — ${slotLabel} • ${placeLabel}${budgetPart}`;

  const lines: string[] = [
    `📌 ${outing.title}${vibeLabel}`,
    `🕒 Créneau : ${slotLabel}`,
    `📍 Lieu : ${placeLabel}`,
  ];
  if (outing.budgetCap && outing.budgetCap > 0) lines.push(`💶 Budget max : ~${outing.budgetCap} € / pers.`);
  if (backupPlace || backupSlot) {
    lines.push(`🛟 Plan B : ${backupSlot ? backupSlot.label : slotLabel} • ${backupPlace ? backupPlace.label : placeLabel}`);
  }
  if (totalAdvanced > 0) {
    lines.push(fairSharePerPerson !== null ? `🧾 Avances : ${totalAdvanced} € (~${fairSharePerPerson} € / pers.)` : `🧾 Avances : ${totalAdvanced} €`);
  }
  if (outing.participants.length > 0) lines.push(`👥 Participants : ${outing.participants.join(', ')}`);

  return {
    rankedSlots, rankedPlaces,
    topSlots: slotEval.leaders, topPlaces: placeEval.leaders,
    hasSlotTie: slotEval.hasTie, hasPlaceTie: placeEval.hasTie,
    selectedSlot, selectedPlace, backupSlot, backupPlace,
    outdoorWarning, overBudgetPlaces, totalAdvanced, fairSharePerPerson,
    shortShareText, fullShareText: lines.join('\n'),
  };
}

export function toggleVoteOnOption(options: VoteOption[], optionId: string, voterName: string): VoteOption[] {
  const cleanVoter = voterName.trim();
  if (!cleanVoter) return options;
  return options.map((opt) => {
    if (opt.id !== optionId) return opt;
    const already = opt.votes.some((v) => v.toLowerCase() === cleanVoter.toLowerCase());
    return {
      ...opt,
      votes: already
        ? opt.votes.filter((v) => v.toLowerCase() !== cleanVoter.toLowerCase())
        : [...opt.votes, cleanVoter],
    };
  });
}

export function addExpenseItem(expenses: AdvanceExpense[], paidBy: string, label: string, amount: number): AdvanceExpense[] {
  if (!Number.isFinite(amount) || amount <= 0) return expenses;
  return [
    ...expenses,
    { id: createId('exp'), paidBy: paidBy.trim() || 'Moi', label: label.trim() || 'Avance groupe', amount: Math.round(amount * 100) / 100 },
  ];
}

export function cloneOutingForNextTime(source: Outing): Outing {
  return {
    id: createId('outing'),
    title: source.title,
    vibe: source.vibe,
    budgetCap: source.budgetCap,
    status: 'voting',
    participants: [...source.participants],
    slots: source.slots.map((s) => ({ id: createId('slot'), label: s.label, votes: [], isOutdoor: s.isOutdoor })),
    places: source.places.map((p) => ({ id: createId('place'), label: p.label, votes: [], estimatedCost: p.estimatedCost ?? null, isOutdoor: p.isOutdoor })),
    expenses: [],
    createdAt: new Date().toISOString(),
  };
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
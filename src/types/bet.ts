export type BetResult = 'WIN' | 'LOSS' | 'PUSH' | 'PENDING';

export interface Bet {
  id: string;
  user_id: string;
  bet_date: string;
  match_name: string;
  sport: string;
  league: string | null;
  bet_type: string;
  selection: string;
  odds_taken: number;
  units: number;
  odds_open: number | null;
  odds_close_book: number | null;
  odds_close_fair: number | null;
  result: BetResult;
  profit: number;
  notes: string | null;
  legs: ParlayLegData[] | null;
  created_at: string;
  updated_at: string;
}

export type LegResult = 'WIN' | 'LOSS' | 'PUSH' | 'PENDING';

export interface ParlayLegData {
  id: string;
  match_name: string;
  sport: string;
  league: string;
  bet_type: string;
  selection: string;
  odds: number;
  result?: LegResult;
}

export interface BetFormData {
  bet_date: string;
  match_name: string;
  sport: string;
  league: string;
  bet_type: string;
  selection: string;
  odds_taken: number;
  units: number;
  odds_open?: number;
  odds_close_book?: number;
  odds_close_fair?: number;
  result: BetResult;
  notes?: string;
  legs?: ParlayLegData[];
}

export interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  initial_bankroll: number;
  currency: string;
  preferred_odds_format: 'EU' | 'US';
  created_at: string;
  updated_at: string;
}

export interface BetStats {
  totalBets: number;
  wins: number;
  losses: number;
  pushes: number;
  pending: number;
  totalProfit: number;
  totalUnits: number;
  roi: number;
  yield: number;
  avgOdds: number;
  currentBankroll: number;
  initialBankroll: number;
  winRate: number;
  clvBeats: number;
  clvBehind: number;
  clvOnLine: number;
}

export const SPORTS = [
  { value: 'baseball', label: '⚾ Baseball', icon: '⚾' },
  { value: 'basketball', label: '🏀 Basketball', icon: '🏀' },
  { value: 'football', label: '🏈 Football Américain', icon: '🏈' },
  { value: 'hockey', label: '🏒 Hockey', icon: '🏒' },
  { value: 'soccer', label: '⚽ Football', icon: '⚽' },
  { value: 'tennis', label: '🎾 Tennis', icon: '🎾' },
  { value: 'mma', label: '🥊 MMA/UFC', icon: '🥊' },
  { value: 'golf', label: '⛳ Golf', icon: '⛳' },
  { value: 'esports', label: '🎮 Esports', icon: '🎮' },
  { value: 'other', label: '🏅 Autre', icon: '🏅' },
];

export const BET_TYPES = [
  { value: 'ML', label: 'Moneyline (1X2)' },
  { value: 'SPREAD', label: 'Spread / Handicap' },
  { value: 'TOTAL', label: 'Over/Under (Total)' },
  { value: 'PROP', label: 'Prop Bet' },
  { value: 'PARLAY', label: 'Parlay / Combiné' },
  { value: 'FUTURES', label: 'Futures / Longue terme' },
  { value: 'LIVE', label: 'Live / En direct' },
  { value: 'OTHER', label: 'Autre' },
];

export const LEAGUES = {
  baseball: ['MLB', 'NPB', 'KBO', 'AAA', 'NCAA Baseball'],
  basketball: ['NBA', 'WNBA', 'NCAA Basketball', 'EuroLeague', 'ACB'],
  football: ['NFL', 'NCAA Football', 'CFL', 'XFL'],
  hockey: ['NHL', 'KHL', 'SHL', 'NCAA Hockey'],
  soccer: ['Premier League', 'La Liga', 'Bundesliga', 'Serie A', 'Ligue 1', 'MLS', 'Champions League', 'Europa League'],
  tennis: ['ATP', 'WTA', 'Grand Slam', 'Challenger'],
  mma: ['UFC', 'Bellator', 'PFL', 'ONE Championship'],
  golf: ['PGA Tour', 'European Tour', 'LIV Golf', 'LPGA'],
  esports: ['LoL', 'CS2', 'Dota 2', 'Valorant', 'Overwatch'],
  other: ['Autre'],
};

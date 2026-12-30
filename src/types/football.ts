export type TabId = 'matches' | 'standings' | 'scorers' | 'tactics' | 'challenge' | 'news'

export interface MatchPrediction {
  matchId: string
  homeScore: number
  awayScore: number
  updatedAt: string
}

export interface MatchComment {
  id: string
  matchId: string
  authorName: string
  content: string
  reaction: string
  createdAt: string
}

export interface SavedLineup {
  id: string
  name: string
  formation: FormationKey
  jerseyId: string
  slots: TacticSlot[]
  createdAt: string
}

export interface TacticalArrow {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
}

export type LeagueId = 'all' | 'ucl' | 'laliga' | 'epl' | 'spl'

export type MatchStatus = 'live' | 'upcoming' | 'finished'

export interface League {
  id: Exclude<LeagueId, 'all'>
  name: string
  shortName: string
  country: string
  accent: string
}

export interface Team {
  id: string
  name: string
  shortName: string
  code: string
  primaryColor: string
  secondaryColor: string
}

export interface MatchEvent {
  id: string
  minute: number
  teamSide: 'home' | 'away'
  type: 'goal' | 'yellow' | 'red' | 'sub'
  player: string
  detail?: string
}

export interface MatchStatRow {
  label: string
  home: number
  away: number
  isPercent?: boolean
}

export interface MatchLineups {
  homeFormation: string
  awayFormation: string
  home: string[]
  away: string[]
}

export interface Match {
  id: string
  leagueId: Exclude<LeagueId, 'all'>
  round: string
  status: MatchStatus
  minute?: number
  kickoff: string
  stadium: string
  referee: string
  homeTeam: Team
  awayTeam: Team
  homeScore: number
  awayScore: number
  featured?: boolean
  events: MatchEvent[]
  stats: MatchStatRow[]
  lineups: MatchLineups
}

export interface StandingRow {
  position: number
  team: Team
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  points: number
  form: ('W' | 'D' | 'L')[]
  zone?: 'champions' | 'europa' | 'relegation'
}

export interface TopScorer {
  rank: number
  player: string
  team: Team
  leagueId: Exclude<LeagueId, 'all'>
  position: string
  goals: number
  assists: number
  matches: number
  penalties: number
}

export interface NewsArticle {
  id: string
  title: string
  summary: string
  body: string[]
  category: 'دوري الأبطال' | 'الدوريات الأوروبية' | 'الدوري السعودي' | 'انتقالات' | 'تحليل تكتيكي'
  timeAgo: string
  readTime: string
  accentFrom: string
  accentTo: string
}

export type FormationKey = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2'

export interface TacticSlot {
  id: string
  name: string
  number: number
  role: string
  x: number // percentage 0..100 (left to right)
  y: number // percentage 0..100 (top to bottom; bottom is GK)
}

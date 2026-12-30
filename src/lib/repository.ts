import type {
  FormationKey,
  MatchComment,
  MatchPrediction,
  SavedLineup,
  TacticSlot,
} from '../types/football'
import { isSupabaseConfigured, supabase } from './supabase'

const CLIENT_ID_KEY = 'malaab_client_id_v1'
const PREDICTIONS_KEY = 'malaab_predictions_v1'
const COMMENTS_KEY = 'malaab_comments_v1'
const LINEUPS_KEY = 'malaab_saved_lineups_v1'
const PENALTY_BEST_KEY = 'malaab_penalty_best_v1'

export function getClientId(): string {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY)
    if (!id) {
      id = `guest_${crypto.randomUUID()}`
      localStorage.setItem(CLIENT_ID_KEY, id)
    }
    return id
  } catch {
    return 'guest_local'
  }
}

const DEFAULT_COMMENTS: MatchComment[] = [
  {
    id: 'c1',
    matchId: 'm1',
    authorName: 'أبو فهد',
    content: 'هدف مبابي الأرضي درس في الإنهاء تحت الضغط! 🔥',
    reaction: '⚽',
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
  },
  {
    id: 'c2',
    matchId: 'm1',
    authorName: 'سارة الحربي',
    content: 'السيتي خطير جداً بالتمريرات القصيرة، الدقائق الأخيرة بتكون نار!',
    reaction: '😱',
    createdAt: new Date(Date.now() - 3 * 60000).toISOString(),
  },
  {
    id: 'c3',
    matchId: 'm2',
    authorName: 'خالد',
    content: 'ديربي الرياض دائماً ما يخيب الظن، سالم ورونالدو في القمة 👏',
    reaction: '👏',
    createdAt: new Date(Date.now() - 12 * 60000).toISOString(),
  },
  {
    id: 'c4',
    matchId: 'm3',
    authorName: 'محمود',
    content: 'صلاح يواصل السحر في أنفيلد، مستوى أسطوري هذا الموسم!',
    reaction: '🔥',
    createdAt: new Date(Date.now() - 6 * 60000).toISOString(),
  },
]

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage errors
  }
}

let cachedTablesReady: boolean | null = null

export async function checkSupabaseTables(force = false): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false
  if (!force && cachedTablesReady !== null) return cachedTablesReady
  try {
    const { error, status } = await supabase
      .from('match_predictions')
      .select('id')
      .limit(1)
    cachedTablesReady = !error && status >= 200 && status < 300
    return cachedTablesReady
  } catch {
    cachedTablesReady = false
    return false
  }
}

// ---------- Predictions ----------
export function loadLocalPredictions(): Record<string, MatchPrediction> {
  return readLocal<Record<string, MatchPrediction>>(PREDICTIONS_KEY, {})
}

export async function savePrediction(
  prediction: MatchPrediction
): Promise<'supabase' | 'local'> {
  const local = loadLocalPredictions()
  local[prediction.matchId] = prediction
  writeLocal(PREDICTIONS_KEY, local)

  if (!isSupabaseConfigured || !supabase || cachedTablesReady === false) return 'local'
  try {
    const { error } = await supabase.from('match_predictions').upsert(
      {
        client_id: getClientId(),
        match_id: prediction.matchId,
        home_score: prediction.homeScore,
        away_score: prediction.awayScore,
        updated_at: prediction.updatedAt,
      },
      { onConflict: 'client_id,match_id' }
    )
    return error ? 'local' : 'supabase'
  } catch {
    return 'local'
  }
}

// ---------- Comments ----------
export function loadLocalComments(matchId: string): MatchComment[] {
  const all = readLocal<MatchComment[]>(COMMENTS_KEY, DEFAULT_COMMENTS)
  return all.filter((c) => c.matchId === matchId)
}

export async function fetchComments(matchId: string): Promise<MatchComment[]> {
  if (isSupabaseConfigured && supabase && cachedTablesReady !== false) {
    try {
      const { data, error } = await supabase
        .from('match_comments')
        .select('id, match_id, author_name, content, reaction, created_at')
        .eq('match_id', matchId)
        .order('created_at', { ascending: false })
        .limit(30)
      if (!error && data) {
        return data.map((row) => ({
          id: String(row.id),
          matchId: String(row.match_id),
          authorName: String(row.author_name),
          content: String(row.content),
          reaction: String(row.reaction),
          createdAt: String(row.created_at),
        }))
      }
    } catch {
      // fall through to local
    }
  }
  return loadLocalComments(matchId)
}

export async function postComment(input: {
  matchId: string
  authorName: string
  content: string
  reaction: string
}): Promise<{ comment: MatchComment; source: 'supabase' | 'local' }> {
  const newComment: MatchComment = {
    id: `c_${Date.now()}`,
    matchId: input.matchId,
    authorName: input.authorName.trim() || 'مشجع مَلعب',
    content: input.content.trim(),
    reaction: input.reaction,
    createdAt: new Date().toISOString(),
  }

  const all = readLocal<MatchComment[]>(COMMENTS_KEY, DEFAULT_COMMENTS)
  writeLocal(COMMENTS_KEY, [newComment, ...all])

  if (isSupabaseConfigured && supabase && cachedTablesReady !== false) {
    try {
      const { data, error } = await supabase
        .from('match_comments')
        .insert({
          match_id: newComment.matchId,
          author_name: newComment.authorName,
          content: newComment.content,
          reaction: newComment.reaction,
        })
        .select('id')
        .single()
      if (!error && data) {
        return {
          comment: { ...newComment, id: String(data.id) },
          source: 'supabase',
        }
      }
    } catch {
      // fall back to local
    }
  }

  return { comment: newComment, source: 'local' }
}

// ---------- Saved Lineups ----------
export async function fetchSavedLineups(): Promise<SavedLineup[]> {
  if (isSupabaseConfigured && supabase && cachedTablesReady !== false) {
    try {
      const { data, error } = await supabase
        .from('saved_lineups')
        .select('id, name, formation, jersey_id, slots, created_at')
        .eq('client_id', getClientId())
        .order('created_at', { ascending: false })
        .limit(20)
      if (!error && data) {
        return data.map((row) => ({
          id: String(row.id),
          name: String(row.name),
          formation: row.formation as FormationKey,
          jerseyId: String(row.jersey_id),
          slots: row.slots as TacticSlot[],
          createdAt: String(row.created_at),
        }))
      }
    } catch {
      // fall back
    }
  }
  return readLocal<SavedLineup[]>(LINEUPS_KEY, [])
}

export async function saveLineupRecord(input: {
  name: string
  formation: FormationKey
  jerseyId: string
  slots: TacticSlot[]
}): Promise<{ lineup: SavedLineup; source: 'supabase' | 'local' }> {
  const lineup: SavedLineup = {
    id: `l_${Date.now()}`,
    name: input.name.trim() || `تشكيلة ${input.formation}`,
    formation: input.formation,
    jerseyId: input.jerseyId,
    slots: input.slots,
    createdAt: new Date().toISOString(),
  }

  const local = readLocal<SavedLineup[]>(LINEUPS_KEY, [])
  writeLocal(LINEUPS_KEY, [lineup, ...local].slice(0, 12))

  if (isSupabaseConfigured && supabase && cachedTablesReady !== false) {
    try {
      const { data, error } = await supabase
        .from('saved_lineups')
        .insert({
          client_id: getClientId(),
          name: lineup.name,
          formation: lineup.formation,
          jersey_id: lineup.jerseyId,
          slots: lineup.slots,
        })
        .select('id')
        .single()
      if (!error && data) {
        return {
          lineup: { ...lineup, id: String(data.id) },
          source: 'supabase',
        }
      }
    } catch {
      // fall back
    }
  }

  return { lineup, source: 'local' }
}

export async function deleteLineupRecord(id: string): Promise<void> {
  const local = readLocal<SavedLineup[]>(LINEUPS_KEY, [])
  writeLocal(
    LINEUPS_KEY,
    local.filter((l) => l.id !== id)
  )

  if (isSupabaseConfigured && supabase && cachedTablesReady !== false) {
    try {
      await supabase.from('saved_lineups').delete().eq('id', id)
    } catch {
      // ignore
    }
  }
}

// ---------- Penalty High Score ----------
export interface PenaltyBest {
  bestScore: number
  bestStreak: number
  totalGoals: number
}

export function loadPenaltyBest(): PenaltyBest {
  return readLocal<PenaltyBest>(PENALTY_BEST_KEY, {
    bestScore: 0,
    bestStreak: 0,
    totalGoals: 0,
  })
}

export async function recordPenaltyRun(run: {
  goals: number
  attempts: number
  streak: number
}): Promise<PenaltyBest> {
  const current = loadPenaltyBest()
  const updated: PenaltyBest = {
    bestScore: Math.max(current.bestScore, run.goals),
    bestStreak: Math.max(current.bestStreak, run.streak),
    totalGoals: current.totalGoals + run.goals,
  }
  writeLocal(PENALTY_BEST_KEY, updated)

  if (isSupabaseConfigured && supabase && cachedTablesReady !== false) {
    try {
      await supabase.from('penalty_scores').insert({
        client_id: getClientId(),
        goals: run.goals,
        attempts: run.attempts,
        streak: run.streak,
      })
    } catch {
      // ignore if table not yet created
    }
  }

  return updated
}

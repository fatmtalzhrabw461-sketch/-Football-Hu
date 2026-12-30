import { useEffect, useState } from 'react'
import {
  Cloud,
  CloudOff,
  Flame,
  Newspaper,
  Radio,
  Search,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { LiveTicker } from './components/LiveTicker'
import { MatchDetailsModal } from './components/MatchDetailsModal'
import { MatchesView } from './components/MatchesView'
import { NewsView } from './components/NewsView'
import { PenaltyGame } from './components/PenaltyGame'
import { ScorersView } from './components/ScorersView'
import { StandingsView } from './components/StandingsView'
import { TacticsBoard } from './components/TacticsBoard'
import { INITIAL_MATCHES } from './data/footballData'
import {
  checkSupabaseTables,
  loadLocalPredictions,
} from './lib/repository'
import type {
  LeagueId,
  Match,
  MatchPrediction,
  MatchStatus,
  TabId,
} from './types/football'

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Radio }[] = [
  { id: 'matches', label: 'المباريات', icon: Radio },
  { id: 'standings', label: 'الترتيب', icon: Trophy },
  { id: 'scorers', label: 'الهدافون', icon: Flame },
  { id: 'tactics', label: 'التكتيك', icon: Users },
  { id: 'challenge', label: 'التحدي', icon: Target },
  { id: 'news', label: 'الأخبار', icon: Newspaper },
]

const FAVORITES_KEY = 'malaab_favorite_matches_v1'

function FootballLogo() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#04453c" />
      <circle cx="20" cy="20" r="12.5" fill="#ecfdf5" stroke="#9afc99" strokeWidth="1.6" />
      <polygon points="20,12.5 26,17 23.8,24.5 16.2,24.5 14,17" fill="#04453c" />
      <line x1="20" y1="12.5" x2="20" y2="7.5" stroke="#04453c" strokeWidth="1.4" />
      <line x1="26" y1="17" x2="31.5" y2="15" stroke="#04453c" strokeWidth="1.4" />
      <line x1="23.8" y1="24.5" x2="27" y2="29.5" stroke="#04453c" strokeWidth="1.4" />
      <line x1="16.2" y1="24.5" x2="13" y2="29.5" stroke="#04453c" strokeWidth="1.4" />
      <line x1="14" y1="17" x2="8.5" y2="15" stroke="#04453c" strokeWidth="1.4" />
    </svg>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('matches')
  const [matches, setMatches] = useState<Match[]>(INITIAL_MATCHES)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | MatchStatus | 'favorites'>('all')
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [liveSimulation, setLiveSimulation] = useState(true)
  const [supabaseReady, setSupabaseReady] = useState<boolean | null>(null)
  const [predictions, setPredictions] = useState<Record<string, MatchPrediction>>(
    () => loadLocalPredictions()
  )
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY)
      return saved ? (JSON.parse(saved) as string[]) : ['m1']
    } catch {
      return ['m1']
    }
  })

  useEffect(() => {
    let alive = true
    void checkSupabaseTables().then((ready) => {
      if (alive) setSupabaseReady(ready)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds))
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteIds])

  useEffect(() => {
    if (!liveSimulation) return
    const timer = window.setInterval(() => {
      setMatches((prev) =>
        prev.map((m) => {
          if (m.status !== 'live' || m.minute === undefined) return m
          if (m.minute >= 90) {
            return { ...m, status: 'finished', minute: 90 }
          }
          return { ...m, minute: m.minute + 1 }
        })
      )
    }, 10000)
    return () => window.clearInterval(timer)
  }, [liveSimulation])

  const toggleFavorite = (matchId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(matchId)
        ? prev.filter((id) => id !== matchId)
        : [...prev, matchId]
    )
  }

  const handlePredictionSaved = (
    prediction: MatchPrediction,
    source: 'supabase' | 'local'
  ) => {
    setPredictions((prev) => ({ ...prev, [prediction.matchId]: prediction }))
    if (source === 'supabase') setSupabaseReady(true)
  }

  const liveCount = matches.filter((m) => m.status === 'live').length
  const selectedMatch =
    matches.find((m) => m.id === selectedMatchId) ?? null

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-pitch-400/15 bg-[#05110e]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <FootballLogo />
            <div>
              <h1 className="text-lg font-black leading-none text-white sm:text-xl">
                مَلعب
              </h1>
              <p className="mt-1 text-[11px] font-semibold text-pitch-300/80">
                نبض كرة القدم المباشر
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 rounded-2xl bg-black/30 p-1 ring-1 ring-white/10 md:flex">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition lg:text-sm ${
                    active
                      ? 'bg-pitch-600 text-[#03241e] shadow-md shadow-pitch-600/20'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {id === 'matches' && liveCount > 0 && (
                    <span
                      className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                        active
                          ? 'bg-[#03241e]/20 text-[#03241e]'
                          : 'bg-red-500/25 text-red-300'
                      }`}
                    >
                      {liveCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right tools */}
          <div className="flex items-center gap-2">
            {/* Search input */}
            <div className="relative hidden w-48 xl:block xl:w-56">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pitch-400/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  if (activeTab !== 'matches') setActiveTab('matches')
                }}
                placeholder="ابحث عن فريق..."
                className="w-full rounded-xl border border-pitch-400/20 bg-pitch-950/50 py-2 pr-9 pl-8 text-xs font-semibold text-white placeholder:text-slate-400 outline-none transition focus:border-pitch-300/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label="مسح البحث"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Supabase sync badge */}
            <span
              title={
                supabaseReady
                  ? 'متصل بجداول Supabase بنجاح'
                  : 'يعمل حالياً بالتخزين المحلي — شغّل ملف supabase/schema.sql لتفعيل المزامنة السحابية'
              }
              className={`hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold ring-1 sm:inline-flex ${
                supabaseReady
                  ? 'bg-pitch-600/15 text-pitch-300 ring-pitch-400/35'
                  : 'bg-white/5 text-slate-400 ring-white/10'
              }`}
            >
              {supabaseReady ? (
                <>
                  <Cloud className="h-3.5 w-3.5" />
                  مزامنة سحابية
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5" />
                  حفظ محلي
                </>
              )}
            </span>

            {/* Mobile Live Pill */}
            {liveCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-300 ring-1 ring-red-500/35 md:hidden">
                <span className="animate-live-dot h-2 w-2 rounded-full bg-red-400" />
                {liveCount} مباشر
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Live Scores Marquee Ticker */}
      <LiveTicker
        matches={matches}
        onOpenMatch={(m) => setSelectedMatchId(m.id)}
      />

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Mobile/Tablet search on matches tab */}
        {activeTab === 'matches' && (
          <div className="relative mb-4 xl:hidden">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pitch-400/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن فريق، ملعب، أو بطولة..."
              className="glass-card w-full rounded-2xl py-2.5 pr-10 pl-9 text-sm text-white placeholder:text-slate-400 outline-none focus:border-pitch-300/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {activeTab === 'matches' && (
          <MatchesView
            matches={matches}
            searchQuery={searchQuery}
            selectedLeague={selectedLeague}
            onSelectLeague={setSelectedLeague}
            statusFilter={statusFilter}
            onSelectStatus={setStatusFilter}
            favoriteIds={favoriteIds}
            predictions={predictions}
            onToggleFavorite={toggleFavorite}
            onOpenMatch={(m) => setSelectedMatchId(m.id)}
            liveSimulation={liveSimulation}
            onToggleSimulation={() => setLiveSimulation((prev) => !prev)}
          />
        )}

        {activeTab === 'standings' && <StandingsView />}
        {activeTab === 'scorers' && <ScorersView />}
        {activeTab === 'tactics' && <TacticsBoard />}
        {activeTab === 'challenge' && <PenaltyGame />}
        {activeTab === 'news' && <NewsView />}
      </main>

      {/* Footer note */}
      <footer className="mx-auto mt-8 max-w-7xl border-t border-white/5 px-4 pt-5 text-center text-xs text-slate-500 sm:px-6">
        مَلعب — البيانات والنتائج المعروضة تجريبية؛ ولتفعيل المزامنة السحابية شغّل ملف{' '}
        <code className="rounded bg-white/5 px-1.5 py-0.5 text-pitch-300">
          supabase/schema.sql
        </code>{' '}
        داخل لوحة تحكم Supabase.
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-pitch-400/20 bg-[#05110e]/95 px-1 py-2 backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6 gap-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active ? 'bg-pitch-600/20 text-pitch-300' : 'text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Match Details Modal */}
      {selectedMatch && (
        <MatchDetailsModal
          match={selectedMatch}
          prediction={predictions[selectedMatch.id]}
          onPredictionSaved={handlePredictionSaved}
          onClose={() => setSelectedMatchId(null)}
        />
      )}
    </div>
  )
}

export default App

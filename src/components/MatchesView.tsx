import {
  ChevronLeft,
  Clock,
  MapPin,
  Pause,
  Play,
  Radio,
  Sparkles,
  Star,
} from 'lucide-react'
import { getLeagueById, LEAGUES } from '../data/footballData'
import type { LeagueId, Match, MatchPrediction, MatchStatus } from '../types/football'
import stadiumHero from '../assets/stadium-hero.jpg'
import HalftoneReveal from './HalftoneReveal'
import { TeamCrest } from './TeamCrest'

interface MatchesViewProps {
  matches: Match[]
  searchQuery: string
  selectedLeague: LeagueId
  onSelectLeague: (league: LeagueId) => void
  statusFilter: 'all' | MatchStatus | 'favorites'
  onSelectStatus: (status: 'all' | MatchStatus | 'favorites') => void
  favoriteIds: string[]
  predictions: Record<string, MatchPrediction>
  onToggleFavorite: (matchId: string) => void
  onOpenMatch: (match: Match) => void
  liveSimulation: boolean
  onToggleSimulation: () => void
}

export function MatchesView({
  matches,
  searchQuery,
  selectedLeague,
  onSelectLeague,
  statusFilter,
  onSelectStatus,
  favoriteIds,
  predictions,
  onToggleFavorite,
  onOpenMatch,
  liveSimulation,
  onToggleSimulation,
}: MatchesViewProps) {
  const featured =
    matches.find((m) => m.featured) ??
    matches.find((m) => m.status === 'live') ??
    matches[0]

  const filteredMatches = matches.filter((m) => {
    if (selectedLeague !== 'all' && m.leagueId !== selectedLeague) return false
    if (statusFilter === 'favorites' && !favoriteIds.includes(m.id)) return false
    if (
      statusFilter !== 'all' &&
      statusFilter !== 'favorites' &&
      m.status !== statusFilter
    ) {
      return false
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      const leagueName = getLeagueById(m.leagueId).name.toLowerCase()
      return (
        m.homeTeam.name.toLowerCase().includes(q) ||
        m.awayTeam.name.toLowerCase().includes(q) ||
        m.stadium.toLowerCase().includes(q) ||
        leagueName.includes(q)
      )
    }
    return true
  })

  const liveCount = matches.filter((m) => m.status === 'live').length

  return (
    <div className="space-y-6">
      {/* Featured Match Hero */}
      {featured && (
        <section className="group relative overflow-hidden rounded-3xl border border-pitch-400/25 bg-[#051611] p-6 shadow-2xl shadow-pitch-950/70 transition hover:border-pitch-300/45 sm:p-8">
          <div className="absolute inset-0">
            <HalftoneReveal
              src={stadiumHero}
              fit="cover"
              mode="duotone"
              shape="dot"
              cellSize={6}
              angle={45}
              inkColor="#1f8a5b"
              accentColor="#54d68e"
              paperColor="#051611"
              contrast={1.15}
              revealRadius={170}
              softness={0.65}
              linger={1.4}
              wander
              clickBurst
              intro
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041410]/85 via-[#041410]/40 to-[#041410]/55" />
          <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border border-pitch-300/10" />

          <div className="pointer-events-none relative z-10 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-extrabold text-red-300 ring-1 ring-red-500/40">
                  <span className="animate-live-dot h-2 w-2 rounded-full bg-red-400" />
                  قمة الجولة • مباشر <span dir="ltr">{featured.minute}'</span>
                </span>
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-pitch-200 ring-1 ring-white/10">
                  {getLeagueById(featured.leagueId).name}
                </span>
                {predictions[featured.id] && (
                  <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-pitch-600/20 px-2.5 py-1 text-xs font-bold text-pitch-300 ring-1 ring-pitch-400/35">
                    <Sparkles className="h-3 w-3" />
                    توقعك: {predictions[featured.id].homeScore}-
                    {predictions[featured.id].awayScore}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onToggleSimulation}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-pitch-600/20 px-3 py-1 text-xs font-bold text-pitch-200 ring-1 ring-pitch-400/35 backdrop-blur-sm transition hover:bg-pitch-600/35"
              >
                {liveSimulation ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    إيقاف المحاكاة المباشرة
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    تشغيل المحاكاة المباشرة
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-end">
                <div className="order-2 text-center sm:order-1 sm:text-left">
                  <p className="text-base font-black text-white sm:text-2xl">
                    {featured.homeTeam.name}
                  </p>
                  <p className="hidden text-xs text-pitch-200/60 sm:block">
                    صاحب الأرض
                  </p>
                </div>
                <div className="order-1 sm:order-2">
                  <TeamCrest team={featured.homeTeam} size="lg" />
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="tabular-nums flex items-center gap-3 rounded-2xl bg-black/35 px-5 py-2.5 text-3xl font-black text-white ring-1 ring-pitch-400/25 sm:gap-4 sm:px-7 sm:py-3 sm:text-5xl">
                  <span className="text-pitch-300">{featured.homeScore}</span>
                  <span className="text-white/30">:</span>
                  <span>{featured.awayScore}</span>
                </div>
                <span className="mt-2 text-xs font-semibold text-pitch-200/75">
                  {featured.round}
                </span>
              </div>

              <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-start">
                <TeamCrest team={featured.awayTeam} size="lg" />
                <div className="text-center sm:text-right">
                  <p className="text-base font-black text-white sm:text-2xl">
                    {featured.awayTeam.name}
                  </p>
                  <p className="hidden text-xs text-pitch-200/60 sm:block">
                    الضيف
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-pitch-100/75">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-pitch-400" />
                  {featured.stadium}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-pitch-400" />
                  انطلقت {featured.kickoff}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenMatch(featured)}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-pitch-600 px-4 py-2 text-xs font-black text-[#03241e] transition hover:bg-pitch-300"
              >
                مركز المباراة والتوقعات
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all' as const, label: `الكل (${matches.length})` },
            { id: 'live' as const, label: `مباشر (${liveCount})`, dot: true },
            { id: 'upcoming' as const, label: 'اليوم' },
            { id: 'finished' as const, label: 'منتهية' },
            {
              id: 'favorites' as const,
              label: `المفضلة (${favoriteIds.length})`,
              star: true,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectStatus(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                statusFilter === item.id
                  ? 'bg-pitch-600 text-[#03241e] shadow-lg shadow-pitch-600/20'
                  : 'glass-card text-slate-300 hover:border-pitch-400/35 hover:text-white'
              }`}
            >
              {item.dot && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    statusFilter === item.id
                      ? 'bg-[#03241e]'
                      : 'animate-live-dot bg-red-400'
                  }`}
                />
              )}
              {item.star && <Star className="h-3.5 w-3.5 fill-current" />}
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectLeague('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              selectedLeague === 'all'
                ? 'bg-white/15 text-white ring-1 ring-white/25'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            كل البطولات
          </button>
          {LEAGUES.map((league) => (
            <button
              key={league.id}
              type="button"
              onClick={() => onSelectLeague(league.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                selectedLeague === league.id
                  ? 'bg-pitch-600/20 text-pitch-300 ring-1 ring-pitch-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: league.accent }}
              />
              {league.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Matches Grid */}
      {filteredMatches.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl py-16 text-center">
          <Radio className="mb-3 h-10 w-10 text-pitch-500/50" />
          <p className="text-base font-bold text-white">لا توجد مباريات مطابقة</p>
          <p className="mt-1 text-sm text-slate-400">
            جرّب تغيير الفلتر أو البحث باسم فريق أو بطولة أخرى.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredMatches.map((match) => {
            const league = getLeagueById(match.leagueId)
            const isFav = favoriteIds.includes(match.id)
            const pred = predictions[match.id]

            return (
              <article
                key={match.id}
                className="glass-card glass-card-hover flex flex-col gap-4 rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2 text-xs">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: league.accent }}
                    />
                    <span className="shrink-0 font-bold text-pitch-100/90">
                      {league.shortName}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="truncate text-slate-400">{match.round}</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {match.status === 'live' && (
                      <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-red-300 ring-1 ring-red-500/30">
                        <span className="animate-live-dot h-1.5 w-1.5 rounded-full bg-red-400" />
                        <span dir="ltr">{match.minute}'</span>
                      </span>
                    )}
                    {match.status === 'upcoming' && (
                      <span className="tabular-nums rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/25">
                        {match.kickoff}
                      </span>
                    )}
                    {match.status === 'finished' && (
                      <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
                        انتهت
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(match.id)}
                      className={`rounded-lg p-1.5 transition ${
                        isFav
                          ? 'bg-amber-400/15 text-amber-300'
                          : 'text-slate-500 hover:bg-white/5 hover:text-slate-200'
                      }`}
                      aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    >
                      <Star
                        className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenMatch(match)}
                  className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 text-right focus:outline-none"
                >
                  <div className="flex items-center gap-2.5">
                    <TeamCrest team={match.homeTeam} size="md" />
                    <span className="text-sm font-extrabold text-white sm:text-base">
                      {match.homeTeam.shortName}
                    </span>
                  </div>

                  <div className="tabular-nums min-w-[74px] rounded-xl bg-black/35 px-3 py-1.5 text-center text-lg font-black text-white ring-1 ring-white/10">
                    {match.status === 'upcoming' ? (
                      <span className="text-xs font-bold text-pitch-300">ضد</span>
                    ) : (
                      <span>
                        {match.homeScore} - {match.awayScore}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2.5">
                    <span className="text-sm font-extrabold text-white sm:text-base">
                      {match.awayTeam.shortName}
                    </span>
                    <TeamCrest team={match.awayTeam} size="md" />
                  </div>
                </button>

                <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2.5 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0 text-pitch-500" />
                    {match.stadium}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    {pred && (
                      <span className="tabular-nums rounded-md bg-pitch-600/15 px-2 py-0.5 font-bold text-pitch-300">
                        توقعك {pred.homeScore}-{pred.awayScore}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenMatch(match)}
                      className="font-bold text-pitch-400 transition hover:text-pitch-300"
                    >
                      التفاصيل
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

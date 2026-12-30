import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  BarChart3,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Send,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { getLeagueById } from '../data/footballData'
import {
  fetchComments,
  postComment,
  savePrediction,
} from '../lib/repository'
import type { Match, MatchComment, MatchPrediction } from '../types/football'
import { TeamCrest } from './TeamCrest'

interface MatchDetailsModalProps {
  match: Match
  prediction?: MatchPrediction
  onPredictionSaved: (prediction: MatchPrediction, source: 'supabase' | 'local') => void
  onClose: () => void
}

type ModalTab = 'events' | 'stats' | 'lineups' | 'fans'

const REACTIONS = ['🔥', '⚽', '👏', '😱'] as const

function parseFormationRows(formation: string, players: string[]): string[][] {
  const counts = formation
    .split('-')
    .map((n) => Number.parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n > 0)

  const gk = players[0] ? [players[0]] : ['حارس']
  const outfield = players.slice(1)
  const rows: string[][] = [gk]
  let idx = 0
  for (const count of counts) {
    rows.push(outfield.slice(idx, idx + count))
    idx += count
  }
  if (idx < outfield.length) {
    rows.push(outfield.slice(idx))
  }
  return rows
}

function formatRelative(iso: string): string {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `منذ ${mins} د`
  const hrs = Math.round(mins / 60)
  return `منذ ${hrs} س`
}

export function MatchDetailsModal({
  match,
  prediction,
  onPredictionSaved,
  onClose,
}: MatchDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>(
    match.events.length > 0 ? 'events' : 'stats'
  )
  const [lineupMode, setLineupMode] = useState<'pitch' | 'list'>('pitch')
  const [predHome, setPredHome] = useState<number>(
    prediction?.homeScore ?? (match.status === 'upcoming' ? 2 : match.homeScore)
  )
  const [predAway, setPredAway] = useState<number>(
    prediction?.awayScore ?? (match.status === 'upcoming' ? 1 : match.awayScore)
  )
  const [predSavedBadge, setPredSavedBadge] = useState<'supabase' | 'local' | null>(null)
  const [comments, setComments] = useState<MatchComment[]>([])
  const [authorName, setAuthorName] = useState('')
  const [commentText, setCommentText] = useState('')
  const [selectedReaction, setSelectedReaction] = useState<(typeof REACTIONS)[number]>('🔥')
  const [posting, setPosting] = useState(false)

  const league = getLeagueById(match.leagueId)

  useEffect(() => {
    let alive = true
    void fetchComments(match.id).then((list) => {
      if (alive) setComments(list)
    })
    return () => {
      alive = false
    }
  }, [match.id])

  const handleSavePrediction = async () => {
    const record: MatchPrediction = {
      matchId: match.id,
      homeScore: predHome,
      awayScore: predAway,
      updatedAt: new Date().toISOString(),
    }
    const source = await savePrediction(record)
    onPredictionSaved(record, source)
    setPredSavedBadge(source)
    window.setTimeout(() => setPredSavedBadge(null), 2600)
  }

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim() || posting) return
    setPosting(true)
    const { comment } = await postComment({
      matchId: match.id,
      authorName,
      content: commentText,
      reaction: selectedReaction,
    })
    setComments((prev) => [comment, ...prev])
    setCommentText('')
    setPosting(false)
  }

  const homeRows = parseFormationRows(match.lineups.homeFormation, match.lineups.home)
  const awayRows = parseFormationRows(match.lineups.awayFormation, match.lineups.away).reverse()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${match.homeTeam.name} ضد ${match.awayTeam.name}`}
        className="glass-card relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-pitch-400/15 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm text-pitch-200/80">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: league.accent }}
            />
            <span className="font-bold text-white">{league.name}</span>
            <span className="text-pitch-300/60">•</span>
            <span className="text-xs text-pitch-200/70">{match.round}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Score Header */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-b from-pitch-950/90 to-transparent px-5 py-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex flex-col items-center gap-2 text-center">
              <TeamCrest team={match.homeTeam} size="lg" />
              <span className="text-sm font-extrabold text-white sm:text-base">
                {match.homeTeam.name}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              {match.status === 'live' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-0.5 text-xs font-bold text-red-300 ring-1 ring-red-500/35">
                  <span className="animate-live-dot h-2 w-2 rounded-full bg-red-400" />
                  مباشر <span dir="ltr">{match.minute}'</span>
                </span>
              )}
              {match.status === 'finished' && (
                <span className="rounded-full bg-pitch-900/50 px-3 py-0.5 text-xs font-bold text-pitch-300 ring-1 ring-pitch-500/30">
                  انتهت المباراة
                </span>
              )}
              {match.status === 'upcoming' && (
                <span className="rounded-full bg-amber-500/15 px-3 py-0.5 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
                  اليوم • {match.kickoff}
                </span>
              )}

              <div className="tabular-nums flex items-center gap-3 text-4xl font-black tracking-tight text-white sm:text-5xl">
                {match.status === 'upcoming' ? (
                  <span className="text-2xl font-extrabold text-pitch-300">VS</span>
                ) : (
                  <>
                    <span>{match.homeScore}</span>
                    <span className="text-pitch-400/60">-</span>
                    <span>{match.awayScore}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <TeamCrest team={match.awayTeam} size="lg" />
              <span className="text-sm font-extrabold text-white sm:text-base">
                {match.awayTeam.name}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-pitch-100/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-pitch-400" />
              {match.stadium}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-pitch-400" />
              الحكم: {match.referee}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-pitch-400" />
              انطلاق: {match.kickoff}
            </span>
          </div>

          {/* Interactive Score Predictor */}
          {match.status !== 'finished' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pitch-400/20 bg-black/30 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-pitch-300">
                <Sparkles className="h-4 w-4" />
                توقّع النتيجة النهائية
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-300">
                  {match.homeTeam.shortName}
                </span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={predHome}
                  onChange={(e) =>
                    setPredHome(Math.max(0, Math.min(20, Number(e.target.value) || 0)))
                  }
                  className="tabular-nums h-8 w-11 rounded-lg border border-pitch-400/30 bg-pitch-950 text-center text-sm font-black text-white outline-none focus:border-pitch-300"
                />
                <span className="text-slate-500">-</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={predAway}
                  onChange={(e) =>
                    setPredAway(Math.max(0, Math.min(20, Number(e.target.value) || 0)))
                  }
                  className="tabular-nums h-8 w-11 rounded-lg border border-pitch-400/30 bg-pitch-950 text-center text-sm font-black text-white outline-none focus:border-pitch-300"
                />
                <span className="text-[11px] font-bold text-slate-300">
                  {match.awayTeam.shortName}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSavePrediction}
                className="inline-flex items-center gap-1.5 rounded-xl bg-pitch-600 px-3 py-1.5 text-xs font-black text-[#03241e] transition hover:bg-pitch-300"
              >
                {predSavedBadge ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    {predSavedBadge === 'supabase' ? 'تم الحفظ في Supabase' : 'تم الحفظ'}
                  </>
                ) : (
                  'تثبيت التوقع'
                )}
              </button>
            </div>
          )}
        </div>

        {/* Sub-tabs */}
        <div className="flex shrink-0 gap-1.5 border-y border-pitch-400/15 bg-black/20 px-4 py-2">
          {[
            { id: 'events' as const, label: 'الأحداث', icon: Clock },
            { id: 'stats' as const, label: 'الإحصائيات', icon: BarChart3 },
            { id: 'lineups' as const, label: 'التشكيلة', icon: Users },
            {
              id: 'fans' as const,
              label: `الجماهير (${comments.length})`,
              icon: MessageCircle,
            },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === id
                  ? 'bg-pitch-600/20 text-pitch-300 ring-1 ring-pitch-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'events' && (
            <div className="space-y-3">
              {match.events.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-pitch-400/20 py-10 text-center text-sm text-pitch-100/60">
                  لم تبدأ أحداث المباراة بعد. ترقّب التغطية المباشرة فور صافرة البداية!
                </div>
              ) : (
                match.events.map((event) => {
                  const isHome = event.teamSide === 'home'
                  return (
                    <div
                      key={event.id}
                      className={`flex items-center gap-3 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/5 ${
                        isHome ? 'flex-row' : 'flex-row-reverse text-left'
                      }`}
                    >
                      <span
                        dir="ltr"
                        className="tabular-nums flex h-9 w-11 shrink-0 items-center justify-center rounded-xl bg-pitch-950 text-xs font-extrabold text-pitch-300 ring-1 ring-pitch-500/25"
                      >
                        {event.minute}'
                      </span>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5">
                        {event.type === 'goal' && <span className="text-base">⚽</span>}
                        {event.type === 'yellow' && (
                          <span className="h-4 w-3 rounded-[2px] bg-amber-400 shadow" />
                        )}
                        {event.type === 'red' && (
                          <span className="h-4 w-3 rounded-[2px] bg-red-500 shadow" />
                        )}
                        {event.type === 'sub' && (
                          <ArrowLeftRight className="h-4 w-4 text-pitch-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-white">
                          {event.player}
                        </p>
                        {event.detail && (
                          <p className="text-xs text-pitch-100/60">{event.detail}</p>
                        )}
                      </div>
                      <span className="hidden text-xs font-semibold text-pitch-300/70 sm:inline">
                        {isHome ? match.homeTeam.shortName : match.awayTeam.shortName}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="space-y-4">
              {match.stats.map((stat) => {
                const total = stat.home + stat.away || 1
                const homePct = (stat.home / total) * 100
                const awayPct = (stat.away / total) * 100
                const suffix = stat.isPercent ? '%' : ''
                return (
                  <div key={stat.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="tabular-nums text-pitch-300">
                        {stat.home}
                        {suffix}
                      </span>
                      <span className="text-slate-200">{stat.label}</span>
                      <span className="tabular-nums text-sky-300">
                        {stat.away}
                        {suffix}
                      </span>
                    </div>
                    <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-gradient-to-l from-pitch-300 to-pitch-600 transition-all duration-500"
                        style={{ width: `${homePct}%` }}
                      />
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-sky-600 transition-all duration-500"
                        style={{ width: `${awayPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {activeTab === 'lineups' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                  <span className="rounded-lg bg-pitch-600/20 px-2.5 py-1 text-pitch-300">
                    {match.homeTeam.shortName} ({match.lineups.homeFormation})
                  </span>
                  <span>ضد</span>
                  <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-sky-300">
                    {match.awayTeam.shortName} ({match.lineups.awayFormation})
                  </span>
                </div>
                <div className="flex rounded-xl bg-black/30 p-0.5 ring-1 ring-white/10">
                  <button
                    type="button"
                    onClick={() => setLineupMode('pitch')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      lineupMode === 'pitch'
                        ? 'bg-pitch-600 text-[#03241e]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    الملعب
                  </button>
                  <button
                    type="button"
                    onClick={() => setLineupMode('list')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      lineupMode === 'list'
                        ? 'bg-pitch-600 text-[#03241e]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    القائمة
                  </button>
                </div>
              </div>

              {lineupMode === 'pitch' ? (
                <div className="pitch-surface relative overflow-hidden rounded-2xl border-2 border-white/60 p-4 shadow-inner">
                  {/* Center line */}
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/60" />
                  <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60" />

                  <div className="relative flex flex-col gap-3">
                    {/* Away Half */}
                    <div className="flex flex-col gap-2.5 pb-3">
                      {awayRows.map((row, rIdx) => (
                        <div key={`away-${rIdx}`} className="flex items-center justify-around gap-1">
                          {row.map((name, pIdx) => (
                            <div key={`${name}-${pIdx}`} className="flex flex-col items-center gap-0.5">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-sky-600 text-[10px] font-black text-white shadow">
                                {name.slice(0, 1)}
                              </span>
                              <span className="max-w-[66px] truncate rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                {name}
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>

                    {/* Home Half */}
                    <div className="flex flex-col gap-2.5 pt-3">
                      {homeRows.map((row, rIdx) => (
                        <div key={`home-${rIdx}`} className="flex items-center justify-around gap-1">
                          {row.map((name, pIdx) => (
                            <div key={`${name}-${pIdx}`} className="flex flex-col items-center gap-0.5">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-pitch-300 bg-pitch-950 text-[10px] font-black text-pitch-200 shadow">
                                {name.slice(0, 1)}
                              </span>
                              <span className="max-w-[66px] truncate rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                {name}
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10">
                    <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-extrabold text-white">
                        {match.homeTeam.shortName}
                      </span>
                      <span className="rounded-lg bg-pitch-600/20 px-2 py-0.5 text-xs font-bold text-pitch-300">
                        {match.lineups.homeFormation}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-sm">
                      {match.lineups.home.map((player, idx) => (
                        <li
                          key={`${player}-${idx}`}
                          className="flex items-center gap-2.5 rounded-lg px-2 py-1 text-slate-200 hover:bg-white/5"
                        >
                          <span className="tabular-nums flex h-6 w-6 items-center justify-center rounded-md bg-pitch-950 text-xs font-bold text-pitch-300">
                            {idx + 1}
                          </span>
                          {player}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10">
                    <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-extrabold text-white">
                        {match.awayTeam.shortName}
                      </span>
                      <span className="rounded-lg bg-sky-500/20 px-2 py-0.5 text-xs font-bold text-sky-300">
                        {match.lineups.awayFormation}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-sm">
                      {match.lineups.away.map((player, idx) => (
                        <li
                          key={`${player}-${idx}`}
                          className="flex items-center gap-2.5 rounded-lg px-2 py-1 text-slate-200 hover:bg-white/5"
                        >
                          <span className="tabular-nums flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-sky-300">
                            {idx + 1}
                          </span>
                          {player}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'fans' && (
            <div className="space-y-4">
              <form
                onSubmit={handlePostComment}
                className="space-y-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="اسمك (اختياري)"
                    className="w-36 rounded-xl border border-pitch-400/20 bg-pitch-950/60 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-pitch-300"
                  />
                  <div className="flex items-center gap-1">
                    {REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setSelectedReaction(emoji)}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-base transition ${
                          selectedReaction === emoji
                            ? 'bg-pitch-600/30 ring-1 ring-pitch-300'
                            : 'bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="اكتب رأيك في المباراة أو تفاعلك مع الجماهير..."
                    maxLength={280}
                    className="flex-1 rounded-xl border border-pitch-400/20 bg-pitch-950/60 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 outline-none focus:border-pitch-300"
                  />
                  <button
                    type="submit"
                    disabled={posting || !commentText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-pitch-600 px-4 py-2 text-xs font-black text-[#03241e] transition hover:bg-pitch-300 disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    إرسال
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {comments.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400">
                    كن أول من يشارك تعليقه على هذه المباراة!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="flex items-start gap-3 rounded-2xl bg-white/[0.03] p-3.5 ring-1 ring-white/5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pitch-950 text-lg ring-1 ring-pitch-400/20">
                        {comment.reaction}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-pitch-300">
                            {comment.authorName}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatRelative(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-slate-200">
                          {comment.content}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

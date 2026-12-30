import { useState } from 'react'
import { Award, Flame } from 'lucide-react'
import { getLeagueById, LEAGUES, TOP_SCORERS } from '../data/footballData'
import type { LeagueId } from '../types/football'
import { TeamCrest } from './TeamCrest'

export function ScorersView() {
  const [leagueFilter, setLeagueFilter] = useState<LeagueId>('all')
  const [sortBy, setSortBy] = useState<'goals' | 'assists'>('goals')

  const list = TOP_SCORERS.filter((s) =>
    leagueFilter === 'all' ? true : s.leagueId === leagueFilter
  ).sort((a, b) =>
    sortBy === 'goals' ? b.goals - a.goals : b.assists - a.assists
  )

  const maxMetric = Math.max(
    1,
    ...list.map((s) => (sortBy === 'goals' ? s.goals : s.assists))
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">الهدافون وصنّاع اللعب</h2>
            <p className="text-xs text-pitch-100/60">ترتيب أبرز نجوم الموسم</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-black/30 p-1 ring-1 ring-white/10">
            <button
              type="button"
              onClick={() => setSortBy('goals')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sortBy === 'goals'
                  ? 'bg-pitch-600 text-[#03241e]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              الأهداف
            </button>
            <button
              type="button"
              onClick={() => setSortBy('assists')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sortBy === 'assists'
                  ? 'bg-pitch-600 text-[#03241e]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              الصناعة
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLeagueFilter('all')}
            className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
              leagueFilter === 'all'
                ? 'bg-white/15 text-white ring-1 ring-white/25'
                : 'glass-card text-slate-400 hover:text-white'
            }`}
          >
            الكل
          </button>
          {LEAGUES.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLeagueFilter(l.id)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                leagueFilter === l.id
                  ? 'bg-pitch-600/20 text-pitch-300 ring-1 ring-pitch-400/40'
                  : 'glass-card text-slate-400 hover:text-white'
              }`}
            >
              {l.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {list.map((scorer, idx) => {
          const isLeader = idx === 0
          const metric = sortBy === 'goals' ? scorer.goals : scorer.assists
          const pct = (metric / maxMetric) * 100
          const league = getLeagueById(scorer.leagueId)

          return (
            <div
              key={scorer.player}
              className={`glass-card glass-card-hover flex flex-col gap-3 rounded-2xl p-4 ${
                isLeader ? 'ring-1 ring-amber-400/40' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`tabular-nums flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-black ${
                    isLeader
                      ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/45'
                      : 'bg-white/5 text-pitch-200 ring-1 ring-white/10'
                  }`}
                >
                  {isLeader ? <Award className="h-5 w-5" /> : idx + 1}
                </div>

                <TeamCrest team={scorer.team} size="sm" />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-white sm:text-base">
                    {scorer.player}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{scorer.team.shortName}</span>
                    <span>•</span>
                    <span>{scorer.position}</span>
                    <span>•</span>
                    <span style={{ color: league.accent }}>{league.shortName}</span>
                  </div>
                </div>

                <div className="text-center">
                  <p className="tabular-nums text-2xl font-black text-pitch-300">
                    {metric}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {sortBy === 'goals' ? 'هدف' : 'أسيست'}
                  </p>
                </div>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isLeader
                      ? 'bg-gradient-to-l from-amber-300 to-amber-500'
                      : 'bg-gradient-to-l from-pitch-300 to-pitch-600'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="tabular-nums">المباريات: {scorer.matches}</span>
                <span className="tabular-nums">الأهداف: {scorer.goals}</span>
                <span className="tabular-nums">الصناعة: {scorer.assists}</span>
                <span className="tabular-nums">جزاء: {scorer.penalties}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

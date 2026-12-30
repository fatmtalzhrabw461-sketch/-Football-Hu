import { useState } from 'react'
import { Trophy } from 'lucide-react'
import { LEAGUES, STANDINGS } from '../data/footballData'
import type { LeagueId } from '../types/football'
import { TeamCrest } from './TeamCrest'

const FORM_STYLES = {
  W: { label: 'ف', className: 'bg-pitch-600/25 text-pitch-300 ring-pitch-500/40' },
  D: { label: 'ت', className: 'bg-slate-500/20 text-slate-300 ring-slate-400/30' },
  L: { label: 'خ', className: 'bg-red-500/20 text-red-300 ring-red-500/35' },
}

export function StandingsView() {
  const [leagueId, setLeagueId] = useState<Exclude<LeagueId, 'all'>>('ucl')
  const rows = STANDINGS[leagueId]
  const currentLeague = LEAGUES.find((l) => l.id === leagueId) ?? LEAGUES[0]

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pitch-600/15 text-pitch-300 ring-1 ring-pitch-400/30">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">جدول الترتيب</h2>
            <p className="text-xs text-pitch-100/60">{currentLeague.name}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {LEAGUES.map((league) => (
            <button
              key={league.id}
              type="button"
              onClick={() => setLeagueId(league.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                leagueId === league.id
                  ? 'bg-pitch-600 text-[#03241e] shadow-lg shadow-pitch-600/20'
                  : 'glass-card text-slate-300 hover:border-pitch-400/35 hover:text-white'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor:
                    leagueId === league.id ? '#03241e' : league.accent,
                }}
              />
              {league.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right">
            <thead>
              <tr className="border-b border-pitch-400/15 bg-black/25 text-xs font-bold text-pitch-200/70">
                <th className="py-3.5 pr-5 pl-2">#</th>
                <th className="px-3 py-3.5">الفريق</th>
                <th className="px-2 py-3.5 text-center">لعب</th>
                <th className="px-2 py-3.5 text-center">فاز</th>
                <th className="px-2 py-3.5 text-center">تعادل</th>
                <th className="px-2 py-3.5 text-center">خسر</th>
                <th className="px-2 py-3.5 text-center">له / عليه</th>
                <th className="px-2 py-3.5 text-center">الفارق</th>
                <th className="px-3 py-3.5 text-center">آخر 5</th>
                <th className="py-3.5 pl-5 pr-3 text-center">نقاط</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {rows.map((row) => {
                const gd = row.goalsFor - row.goalsAgainst
                const zoneColor =
                  row.zone === 'champions'
                    ? 'bg-pitch-400'
                    : row.zone === 'europa'
                      ? 'bg-sky-400'
                      : row.zone === 'relegation'
                        ? 'bg-red-500'
                        : 'bg-transparent'

                return (
                  <tr
                    key={row.team.id}
                    className="transition hover:bg-pitch-600/[0.06]"
                  >
                    <td className="relative py-3.5 pr-5 pl-2">
                      <span
                        className={`absolute inset-y-2 right-0 w-1 rounded-l-full ${zoneColor}`}
                      />
                      <span className="tabular-nums font-extrabold text-white">
                        {row.position}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <TeamCrest team={row.team} size="sm" />
                        <span className="font-extrabold text-white">
                          {row.team.name}
                        </span>
                      </div>
                    </td>
                    <td className="tabular-nums px-2 py-3.5 text-center text-slate-300">
                      {row.played}
                    </td>
                    <td className="tabular-nums px-2 py-3.5 text-center font-semibold text-pitch-300">
                      {row.won}
                    </td>
                    <td className="tabular-nums px-2 py-3.5 text-center text-slate-400">
                      {row.drawn}
                    </td>
                    <td className="tabular-nums px-2 py-3.5 text-center text-red-300/90">
                      {row.lost}
                    </td>
                    <td className="tabular-nums px-2 py-3.5 text-center text-slate-300">
                      {row.goalsFor}:{row.goalsAgainst}
                    </td>
                    <td
                      className={`tabular-nums px-2 py-3.5 text-center font-bold ${
                        gd > 0
                          ? 'text-pitch-300'
                          : gd < 0
                            ? 'text-red-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {gd > 0 ? `+${gd}` : gd}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        {row.form.map((res, i) => (
                          <span
                            key={`${row.team.id}-${i}`}
                            className={`flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-extrabold ring-1 ${FORM_STYLES[res].className}`}
                          >
                            {FORM_STYLES[res].label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 pl-5 pr-3 text-center">
                      <span className="tabular-nums inline-flex min-w-[38px] items-center justify-center rounded-xl bg-pitch-600/20 px-2.5 py-1 font-black text-pitch-300 ring-1 ring-pitch-400/35">
                        {row.points}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-5 border-t border-white/5 bg-black/20 px-5 py-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-pitch-400" />
            تأهل مباشر لدوري الأبطال
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            ملحق / بطولة أوروبية
          </span>
        </div>
      </div>
    </div>
  )
}

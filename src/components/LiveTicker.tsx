import { Radio } from 'lucide-react'
import { getLeagueById } from '../data/footballData'
import type { Match } from '../types/football'

interface LiveTickerProps {
  matches: Match[]
  onOpenMatch: (match: Match) => void
}

export function LiveTicker({ matches, onOpenMatch }: LiveTickerProps) {
  const tickerItems = [...matches, ...matches]

  return (
    <div className="relative overflow-hidden border-b border-pitch-400/10 bg-[#04100d]/90">
      <div className="mx-auto flex max-w-7xl items-stretch">
        <div className="relative z-20 flex shrink-0 items-center gap-1.5 border-l border-pitch-400/20 bg-pitch-950 px-3.5 py-2 text-[11px] font-black text-pitch-300 shadow-[8px_0_16px_#04100d]">
          <Radio className="h-3.5 w-3.5 animate-live-dot text-red-400" />
          <span>موجز الملاعب</span>
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="animate-ticker flex items-center gap-4 px-5 py-2">
            {tickerItems.map((m, idx) => {
              const league = getLeagueById(m.leagueId)
              return (
                <button
                  key={`${m.id}-${idx}`}
                  type="button"
                  onClick={() => onOpenMatch(m)}
                  aria-label={`${m.homeTeam.name} ضد ${m.awayTeam.name}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/[0.04] px-3 py-0.5 text-xs font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-pitch-600/20 hover:ring-pitch-400/40"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: league.accent }}
                  />
                  <span>{m.homeTeam.shortName}</span>
                  <span className="tabular-nums font-black text-pitch-300">
                    {m.status === 'upcoming'
                      ? m.kickoff
                      : `${m.homeScore}-${m.awayScore}`}
                  </span>
                  <span>{m.awayTeam.shortName}</span>
                  {m.status === 'live' && (
                    <span
                      dir="ltr"
                      className="tabular-nums rounded bg-red-500/20 px-1.5 text-[10px] font-black text-red-300"
                    >
                      {m.minute}'
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

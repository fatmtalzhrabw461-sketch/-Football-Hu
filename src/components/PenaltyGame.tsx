import { useState } from 'react'
import { RotateCcw, Target, Trophy, Volume2, VolumeX, Zap } from 'lucide-react'
import {
  loadPenaltyBest,
  recordPenaltyRun,
  type PenaltyBest,
} from '../lib/repository'
import { playGoalSound, playKickSound, playSaveSound } from '../lib/sound'

interface Zone {
  id: string
  label: string
  x: number // % inside goal container
  y: number
}

const ZONES: Zone[] = [
  { id: 'tl', label: 'أعلى اليسار', x: 18, y: 24 },
  { id: 'tr', label: 'أعلى اليمين', x: 82, y: 24 },
  { id: 'c', label: 'المنتصف', x: 50, y: 38 },
  { id: 'bl', label: 'أسفل اليسار', x: 18, y: 74 },
  { id: 'br', label: 'أسفل اليمين', x: 82, y: 74 },
]

const CONFETTI_COLORS = ['#9afc99', '#34d399', '#fde047', '#ffffff', '#10b981']
const MAX_ROUNDS = 5

type ShotState = 'ready' | 'flying' | 'goal' | 'saved' | 'summary'

export function PenaltyGame() {
  const [state, setState] = useState<ShotState>('ready')
  const [round, setRound] = useState(1)
  const [goals, setGoals] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreakRun, setBestStreakRun] = useState(0)
  const [history, setHistory] = useState<('goal' | 'saved')[]>([])
  const [power, setPower] = useState(72)
  const [soundOn, setSoundOn] = useState(true)
  const [ballPos, setBallPos] = useState<{ x: number; y: number; scale: number }>({
    x: 50,
    y: 86,
    scale: 1,
  })
  const [keeperZone, setKeeperZone] = useState<Zone>(ZONES[2])
  const [best, setBest] = useState<PenaltyBest>(() => loadPenaltyBest())
  const [bannerText, setBannerText] = useState('')

  const shoot = (target: Zone) => {
    if (state !== 'ready') return

    if (soundOn) playKickSound()
    setState('flying')

    // Goalkeeper AI picks a zone (slightly harder at low power)
    const saveChance = power > 88 ? 0.28 : 0.36
    const keeperMatches = Math.random() < saveChance
    const chosenKeeper = keeperMatches
      ? target
      : ZONES.filter((z) => z.id !== target.id)[
          Math.floor(Math.random() * (ZONES.length - 1))
        ]

    setKeeperZone(chosenKeeper)
    // Map zone x (18..82) inside the 64%-wide goal frame (left 18%..82% of arena)
    const goalArenaX = 18 + (target.x / 100) * 64
    const goalArenaY = 12 + (target.y / 100) * 44
    setBallPos({ x: goalArenaX, y: goalArenaY, scale: 0.56 })

    window.setTimeout(() => {
      const isGoal = chosenKeeper.id !== target.id
      const nextHistory: ('goal' | 'saved')[] = [
        ...history,
        isGoal ? 'goal' : 'saved',
      ]
      setHistory(nextHistory)

      if (isGoal) {
        if (soundOn) playGoalSound()
        const nextGoals = goals + 1
        const nextStreak = streak + 1
        const nextBestRun = Math.max(bestStreakRun, nextStreak)
        setGoals(nextGoals)
        setStreak(nextStreak)
        setBestStreakRun(nextBestRun)
        setBannerText(target.y < 30 ? 'في المقص!! هدف خرافي! 🔥' : 'جوووول! تسديدة متقنة! ⚽')
        setState('goal')

        window.setTimeout(() => {
          if (round >= MAX_ROUNDS) {
            void recordPenaltyRun({
              goals: nextGoals,
              attempts: MAX_ROUNDS,
              streak: nextBestRun,
            }).then(setBest)
            setState('summary')
          } else {
            nextRound()
          }
        }, 1250)
      } else {
        if (soundOn) playSaveSound()
        setStreak(0)
        setBannerText('تصدّي رائع من الحارس! 🧤')
        setState('saved')

        window.setTimeout(() => {
          if (round >= MAX_ROUNDS) {
            void recordPenaltyRun({
              goals,
              attempts: MAX_ROUNDS,
              streak: bestStreakRun,
            }).then(setBest)
            setState('summary')
          } else {
            nextRound()
          }
        }, 1250)
      }
    }, 520)
  }

  const nextRound = () => {
    setRound((r) => r + 1)
    setBallPos({ x: 50, y: 86, scale: 1 })
    setKeeperZone(ZONES[2])
    setBannerText('')
    setState('ready')
  }

  const restart = () => {
    setRound(1)
    setGoals(0)
    setStreak(0)
    setBestStreakRun(0)
    setHistory([])
    setBallPos({ x: 50, y: 86, scale: 1 })
    setKeeperZone(ZONES[2])
    setBannerText('')
    setState('ready')
  }

  const keeperX =
    state === 'ready' ? 50 : keeperZone.x
  const keeperY =
    state === 'ready' ? 58 : keeperZone.y

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pitch-600/15 text-pitch-300 ring-1 ring-pitch-400/30">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">تحدي ركلات الترجيح</h2>
            <p className="text-xs text-pitch-100/60">
              اختر الزاوية واضبط قوة التسديدة للتغلب على الحارس!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-card flex items-center gap-3 rounded-2xl px-4 py-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Trophy className="h-4 w-4" />
              أعلى نتيجة: <span className="tabular-nums">{best.bestScore}/{MAX_ROUNDS}</span>
            </span>
            <span className="text-white/20">|</span>
            <span className="text-pitch-300">
              إجمالي أهدافك: <span className="tabular-nums">{best.totalGoals}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="glass-card flex h-9 w-9 items-center justify-center rounded-xl text-pitch-200 transition hover:text-white"
            aria-label={soundOn ? 'كتم الصوت' : 'تشغيل الصوت'}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
          </button>
        </div>
      </div>

      {/* Arena */}
      <div className="glass-card overflow-hidden rounded-3xl p-4 sm:p-6">
        {/* Scoreboard Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black/35 px-4 py-3 ring-1 ring-white/10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400">الركلات:</span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: MAX_ROUNDS }).map((_, i) => {
                const res = history[i]
                return (
                  <span
                    key={i}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition ${
                      res === 'goal'
                        ? 'bg-pitch-500 text-[#03241e] shadow shadow-pitch-500/40'
                        : res === 'saved'
                          ? 'bg-red-500/80 text-white'
                          : i === round - 1 && state !== 'summary'
                            ? 'bg-white/15 text-white ring-2 ring-pitch-300'
                            : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {res === 'goal' ? '✓' : res === 'saved' ? '✕' : i + 1}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm font-black">
            <span className="tabular-nums text-pitch-300">
              الأهداف: {goals}
            </span>
            {streak > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs text-amber-300 ring-1 ring-amber-400/35">
                <Zap className="h-3.5 w-3.5 fill-current" />
                سلسلة {streak}x
              </span>
            )}
          </div>
        </div>

        {/* Stadium Pitch View */}
        <div
          dir="ltr"
          className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-pitch-400/25 bg-gradient-to-b from-[#041410] via-[#062e22] to-[#0d6c41] sm:aspect-[16/9.5]"
        >
          {/* Stadium spotlights */}
          <div className="pointer-events-none absolute -top-20 left-1/4 h-44 w-44 rounded-full bg-pitch-300/15 blur-3xl" />
          <div className="pointer-events-none absolute -top-20 right-1/4 h-44 w-44 rounded-full bg-pitch-300/15 blur-3xl" />

          {/* Grass perspective floor */}
          <div className="pitch-surface absolute inset-x-0 bottom-0 h-[44%] border-t-2 border-white/60" />

          {/* Penalty spot */}
          <div className="pointer-events-none absolute left-1/2 top-[86%] h-2.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80" />

          {/* Goal Frame */}
          <div className="goal-net absolute left-1/2 top-[12%] h-[44%] w-[64%] -translate-x-1/2 rounded-t-md border-x-[6px] border-t-[6px] border-white bg-black/25 shadow-2xl">
            {/* Clickable target zones */}
            {state === 'ready' &&
              ZONES.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => shoot(zone)}
                  style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                  aria-label={`سدد في ${zone.label}`}
                  className="group absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-pitch-300/80 bg-pitch-400/15 transition hover:scale-115 hover:border-solid hover:bg-pitch-300/35 sm:h-14 sm:w-14"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-pitch-300 shadow-[0_0_12px_#9afc99] transition group-hover:scale-125" />
                </button>
              ))}

            {/* Animated Goalkeeper */}
            <div
              style={{
                left: `${keeperX}%`,
                top: `${keeperY}%`,
                transform:
                  state === 'ready'
                    ? 'translate(-50%, -50%)'
                    : keeperZone.x < 40
                      ? 'translate(-50%, -50%) rotate(-38deg)'
                      : keeperZone.x > 60
                        ? 'translate(-50%, -50%) rotate(38deg)'
                        : 'translate(-50%, -50%) scale(1.08)',
              }}
              className="pointer-events-none absolute transition-all duration-500 ease-out"
            >
              <div className="relative flex flex-col items-center">
                {/* Head */}
                <div className="h-5 w-5 rounded-full bg-amber-200 ring-2 ring-black/40 sm:h-6 sm:w-6" />
                {/* Jersey + arms */}
                <div className="relative -mt-0.5 flex items-center">
                  <div className="h-2.5 w-7 -rotate-12 rounded-full bg-amber-400 sm:w-9" />
                  <div className="h-9 w-8 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 shadow-lg ring-1 ring-black/30 sm:h-11 sm:w-9" />
                  <div className="h-2.5 w-7 rotate-12 rounded-full bg-amber-400 sm:w-9" />
                </div>
                {/* Legs */}
                <div className="flex gap-1.5">
                  <div className="h-5 w-2.5 rounded-b bg-slate-900 sm:h-7" />
                  <div className="h-5 w-2.5 rounded-b bg-slate-900 sm:h-7" />
                </div>
              </div>
            </div>
          </div>

          {/* Football */}
          <div
            style={{
              left: `${ballPos.x}%`,
              top: `${ballPos.y}%`,
              transform: `translate(-50%, -50%) scale(${ballPos.scale}) ${
                state === 'flying' ? 'rotate(540deg)' : 'rotate(0deg)'
              }`,
            }}
            className="pointer-events-none absolute transition-all duration-500 ease-out"
          >
            <svg viewBox="0 0 40 40" className="h-11 w-11 drop-shadow-2xl sm:h-13 sm:w-13">
              <circle cx="20" cy="20" r="18" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
              <polygon points="20,11 27,16 24.5,24.5 15.5,24.5 13,16" fill="#0f172a" />
              <line x1="20" y1="11" x2="20" y2="2" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="27" y1="16" x2="36" y2="14" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="24.5" y1="24.5" x2="29" y2="33" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="15.5" y1="24.5" x2="11" y2="33" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="13" y1="16" x2="4" y2="14" stroke="#0f172a" strokeWidth="1.5" />
            </svg>
          </div>

          {/* Goal Confetti */}
          {state === 'goal' && (
            <div className="pointer-events-none absolute inset-x-0 top-[15%] flex justify-center gap-4">
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className="animate-confetti h-3 w-2 rounded-sm"
                  style={{
                    backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                    animationDelay: `${(i % 5) * 40}ms`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Feedback Banner */}
          {bannerText && state !== 'summary' && (
            <div
              dir="rtl"
              className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-4"
            >
              <div
                className={`animate-goal-pop rounded-2xl px-6 py-3 text-lg font-black shadow-2xl sm:text-2xl ${
                  state === 'goal'
                    ? 'bg-pitch-400 text-[#03241e]'
                    : 'bg-red-500 text-white'
                }`}
              >
                {bannerText}
              </div>
            </div>
          )}

          {/* Summary Overlay */}
          {state === 'summary' && (
            <div
              dir="rtl"
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-6 text-center backdrop-blur-sm"
            >
              <Trophy className="mb-2 h-12 w-12 text-amber-300" />
              <h3 className="text-2xl font-black text-white">
                {goals >= 4
                  ? 'أداء أسطوري! 🌟'
                  : goals >= 3
                    ? 'رائع! هدّاف واثق ⚽'
                    : 'حاول مجدداً، المرمى ينتظرك!'}
              </h3>
              <p className="mt-2 text-base font-bold text-pitch-300">
                سجلت <span className="tabular-nums">{goals}</span> من{' '}
                <span className="tabular-nums">{MAX_ROUNDS}</span> ركلات
              </p>
              <button
                type="button"
                onClick={restart}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-pitch-500 px-6 py-3 text-sm font-black text-[#03241e] transition hover:bg-pitch-300"
              >
                <RotateCcw className="h-4 w-4" />
                العب جولة جديدة
              </button>
            </div>
          )}
        </div>

        {/* Power Control */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <span className="shrink-0 text-xs font-extrabold text-pitch-200">
              قوة التسديدة:
            </span>
            <input
              type="range"
              min={40}
              max={100}
              value={power}
              onChange={(e) => setPower(Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-[#54d68e]"
            />
            <span className="tabular-nums w-12 rounded-lg bg-black/30 px-2 py-1 text-center text-xs font-black text-pitch-300">
              {power}%
            </span>
          </div>

          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            إعادة التحدي
          </button>
        </div>
      </div>
    </div>
  )
}

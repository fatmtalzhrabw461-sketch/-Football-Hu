import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Eraser,
  FolderOpen,
  MoveUpRight,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react'
import { FORMATIONS } from '../data/footballData'
import {
  deleteLineupRecord,
  fetchSavedLineups,
  saveLineupRecord,
} from '../lib/repository'
import type {
  FormationKey,
  SavedLineup,
  TacticalArrow,
  TacticSlot,
} from '../types/football'

const JERSEY_COLORS = [
  { id: 'green', label: 'أخضر', bg: '#04453c', border: '#9afc99', text: '#ecfdf5' },
  { id: 'white', label: 'أبيض', bg: '#f8fafc', border: '#0f172a', text: '#0f172a' },
  { id: 'blue', label: 'أزرق', bg: '#1d4ed8', border: '#93c5fd', text: '#ffffff' },
  { id: 'red', label: 'أحمر', bg: '#dc2626', border: '#fecaca', text: '#ffffff' },
  { id: 'gold', label: 'ذهبي', bg: '#eab308', border: '#1e293b', text: '#0f172a' },
]

const PRESETS: { id: string; label: string; jerseyId: string; names: string[] }[] = [
  {
    id: 'arab',
    label: 'نجوم العرب',
    jerseyId: 'green',
    names: ['بونو', 'آيت نوري', 'نايف أكرد', 'حجازي', 'حكيمي', 'بن ناصر', 'أمرابط', 'زياش', 'سالم', 'مرموش', 'صلاح'],
  },
  {
    id: 'rma',
    label: 'ريال مدريد',
    jerseyId: 'white',
    names: ['كورتوا', 'ميندي', 'روديغر', 'ميليتاو', 'كارفاخال', 'كامافينغا', 'تشواميني', 'بيلينغهام', 'فينيسيوس', 'مبابي', 'رودريغو'],
  },
  {
    id: 'hil',
    label: 'الهلال',
    jerseyId: 'blue',
    names: ['بونو', 'لودي', 'البليهي', 'كوليبالي', 'كانسيلو', 'سافيتش', 'نيفيز', 'القحطاني', 'سالم', 'ميتروفيتش', 'مالكوم'],
  },
  {
    id: 'euro',
    label: 'نجوم أوروبا',
    jerseyId: 'red',
    names: ['أليسون', 'ديفيز', 'فان دايك', 'ساليبا', 'أرنولد', 'بيدري', 'رودري', 'دي بروين', 'فينيسيوس', 'هالاند', 'يامال'],
  },
]

export function TacticsBoard() {
  const [formation, setFormation] = useState<FormationKey>('4-3-3')
  const [slots, setSlots] = useState<TacticSlot[]>(() =>
    FORMATIONS['4-3-3'].map((s) => ({ ...s }))
  )
  const [selectedId, setSelectedId] = useState<string | null>(slots[9]?.id ?? null)
  const [jerseyId, setJerseyId] = useState('green')
  const [copied, setCopied] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [drawMode, setDrawMode] = useState(false)
  const [arrows, setArrows] = useState<TacticalArrow[]>([])
  const [draftArrow, setDraftArrow] = useState<TacticalArrow | null>(null)
  const [lineupName, setLineupName] = useState('')
  const [savedLineups, setSavedLineups] = useState<SavedLineup[]>([])
  const [saveToast, setSaveToast] = useState<string | null>(null)
  const pitchRef = useRef<HTMLDivElement>(null)

  const jersey = JERSEY_COLORS.find((c) => c.id === jerseyId) ?? JERSEY_COLORS[0]
  const selectedSlot = slots.find((s) => s.id === selectedId) ?? null

  useEffect(() => {
    let alive = true
    void fetchSavedLineups().then((list) => {
      if (alive) setSavedLineups(list)
    })
    return () => {
      alive = false
    }
  }, [])

  const applyFormation = (next: FormationKey) => {
    setFormation(next)
    const fresh = FORMATIONS[next].map((s, i) => ({
      ...s,
      name: slots[i]?.name ?? s.name,
      number: slots[i]?.number ?? s.number,
    }))
    setSlots(fresh)
    setSelectedId(fresh[fresh.length - 1]?.id ?? null)
  }

  const resetFormation = () => {
    const fresh = FORMATIONS[formation].map((s) => ({ ...s }))
    setSlots(fresh)
    setArrows([])
    setSelectedId(fresh[fresh.length - 1]?.id ?? null)
  }

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setJerseyId(preset.jerseyId)
    setSlots((prev) =>
      prev.map((slot, i) => ({
        ...slot,
        name: preset.names[i] ?? slot.name,
      }))
    )
    setSaveToast(`تم تحميل تشكيلة ${preset.label}`)
    window.setTimeout(() => setSaveToast(null), 2000)
  }

  const updateSelected = (patch: Partial<TacticSlot>) => {
    if (!selectedId) return
    setSlots((prev) =>
      prev.map((slot) => (slot.id === selectedId ? { ...slot, ...patch } : slot))
    )
  }

  const getPitchPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = pitchRef.current?.getBoundingClientRect()
    if (!rect) return { x: 50, y: 50 }
    return {
      x: Math.min(96, Math.max(4, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(96, Math.max(4, ((e.clientY - rect.top) / rect.height) * 100)),
    }
  }

  const handlePitchPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawMode) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = getPitchPoint(e)
    setDraftArrow({ id: `a_${Date.now()}`, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y })
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drawMode && draftArrow) {
      const pt = getPitchPoint(e)
      setDraftArrow({ ...draftArrow, x2: pt.x, y2: pt.y })
      return
    }
    if (!draggingId || !pitchRef.current) return
    const pt = getPitchPoint(e)
    const x = Math.min(92, Math.max(8, pt.x))
    const y = Math.min(92, Math.max(8, pt.y))
    setSlots((prev) =>
      prev.map((slot) => (slot.id === draggingId ? { ...slot, x, y } : slot))
    )
  }

  const handlePointerUp = () => {
    if (drawMode && draftArrow) {
      const dist = Math.hypot(draftArrow.x2 - draftArrow.x1, draftArrow.y2 - draftArrow.y1)
      if (dist > 4) {
        setArrows((prev) => [...prev, draftArrow])
      }
      setDraftArrow(null)
    }
    setDraggingId(null)
  }

  const handleSaveLineup = async () => {
    const { lineup, source } = await saveLineupRecord({
      name: lineupName || `تشكيلة ${formation}`,
      formation,
      jerseyId,
      slots,
    })
    setSavedLineups((prev) => [lineup, ...prev])
    setLineupName('')
    setSaveToast(
      source === 'supabase' ? 'تم حفظ التشكيلة في Supabase ✓' : 'تم حفظ التشكيلة محلياً ✓'
    )
    window.setTimeout(() => setSaveToast(null), 2500)
  }

  const handleLoadLineup = (lineup: SavedLineup) => {
    setFormation(lineup.formation)
    setJerseyId(lineup.jerseyId)
    setSlots(lineup.slots.map((s) => ({ ...s })))
    setSaveToast(`تم فتح «${lineup.name}»`)
    window.setTimeout(() => setSaveToast(null), 2000)
  }

  const handleDeleteLineup = async (id: string) => {
    await deleteLineupRecord(id)
    setSavedLineups((prev) => prev.filter((l) => l.id !== id))
  }

  const copyLineup = async () => {
    const lines = [
      `تشكيلة فريقك (${formation}):`,
      ...slots.map((s) => `${s.number}. ${s.name} (${s.role})`),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const allArrows = draftArrow ? [...arrows, draftArrow] : arrows

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pitch-600/15 text-pitch-300 ring-1 ring-pitch-400/30">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">مختبر التكتيك الاحترافي</h2>
            <p className="text-xs text-pitch-100/60">
              اسحب اللاعبين، ارسم أسهم التحرك، واحفظ تشكيلاتك المفضلة
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['4-3-3', '4-4-2', '4-2-3-1', '3-5-2'] as FormationKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => applyFormation(key)}
              className={`tabular-nums rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                formation === key
                  ? 'bg-pitch-600 text-[#03241e] shadow-lg shadow-pitch-600/20'
                  : 'glass-card text-slate-300 hover:text-white'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Presets + Drawing Tools Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ml-1 text-xs font-bold text-pitch-200/70">تشكيلات جاهزة:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="glass-card rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-200 transition hover:border-pitch-300/50 hover:text-pitch-300"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDrawMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ring-1 ${
              drawMode
                ? 'bg-amber-400 text-[#1c1400] ring-amber-300'
                : 'glass-card text-slate-200 ring-white/10 hover:text-white'
            }`}
          >
            <MoveUpRight className="h-3.5 w-3.5" />
            {drawMode ? 'وضع الرسم مفعّل' : 'رسم الأسهم'}
          </button>
          <button
            type="button"
            onClick={() => setArrows((prev) => prev.slice(0, -1))}
            disabled={arrows.length === 0}
            className="glass-card rounded-xl p-2 text-slate-300 transition hover:text-white disabled:opacity-40"
            aria-label="تراجع عن آخر سهم"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setArrows([])}
            disabled={arrows.length === 0}
            className="glass-card rounded-xl p-2 text-slate-300 transition hover:text-red-300 disabled:opacity-40"
            aria-label="مسح الأسهم"
          >
            <Eraser className="h-4 w-4" />
          </button>
        </div>
      </div>

      {saveToast && (
        <div className="rounded-xl bg-pitch-600/20 px-4 py-2 text-center text-xs font-extrabold text-pitch-300 ring-1 ring-pitch-400/35">
          {saveToast}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.45fr_0.9fr]">
        {/* Interactive Pitch */}
        <div className="glass-card rounded-3xl p-3 sm:p-4">
          <div
            ref={pitchRef}
            onPointerDown={handlePitchPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`pitch-surface relative aspect-[3/4] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-white/75 shadow-inner sm:aspect-[4/4.6] ${
              drawMode ? 'cursor-crosshair' : ''
            }`}
          >
            {/* Pitch markings */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/70" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70 sm:h-32 sm:w-32" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80" />
            <div className="pointer-events-none absolute left-1/2 top-0 h-[17%] w-[52%] -translate-x-1/2 border-x-2 border-b-2 border-white/70" />
            <div className="pointer-events-none absolute left-1/2 top-0 h-[7%] w-[26%] -translate-x-1/2 border-x-2 border-b-2 border-white/70" />
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-[17%] w-[52%] -translate-x-1/2 border-x-2 border-t-2 border-white/70" />
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-[7%] w-[26%] -translate-x-1/2 border-x-2 border-t-2 border-white/70" />

            {/* Tactical Arrows SVG Layer */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <marker
                  id="tactical-arrowhead"
                  markerWidth="4"
                  markerHeight="4"
                  refX="2.5"
                  refY="2"
                  orient="auto"
                >
                  <polygon points="0 0, 4 2, 0 4" fill="#fde047" />
                </marker>
              </defs>
              {allArrows.map((a) => (
                <line
                  key={a.id}
                  x1={a.x1}
                  y1={a.y1}
                  x2={a.x2}
                  y2={a.y2}
                  stroke="#fde047"
                  strokeWidth="0.9"
                  strokeDasharray="2 1.2"
                  strokeLinecap="round"
                  markerEnd="url(#tactical-arrowhead)"
                />
              ))}
            </svg>

            {/* Draggable Players */}
            {slots.map((slot) => {
              const isSelected = slot.id === selectedId
              return (
                <button
                  key={slot.id}
                  type="button"
                  onPointerDown={(e) => {
                    if (drawMode) return
                    e.stopPropagation()
                    e.currentTarget.setPointerCapture(e.pointerId)
                    setSelectedId(slot.id)
                    setDraggingId(slot.id)
                  }}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    direction: 'ltr',
                  }}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 focus:outline-none ${
                    drawMode ? 'pointer-events-none opacity-85' : ''
                  }`}
                >
                  <span
                    className={`tabular-nums flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-black shadow-lg transition-transform sm:h-11 sm:w-11 sm:text-base ${
                      isSelected ? 'scale-115 ring-4 ring-pitch-300/60' : 'hover:scale-110'
                    }`}
                    style={{
                      backgroundColor: jersey.bg,
                      borderColor: jersey.border,
                      color: jersey.text,
                    }}
                  >
                    {slot.number}
                  </span>
                  <span className="max-w-[82px] truncate rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white shadow sm:text-[11px]">
                    {slot.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Control Panel */}
        <div className="glass-card flex flex-col gap-4 rounded-3xl p-5">
          <div>
            <h3 className="text-sm font-extrabold text-pitch-300">لون القميص</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {JERSEY_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => setJerseyId(color.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ring-1 ${
                    jerseyId === color.id
                      ? 'bg-white/15 text-white ring-pitch-300'
                      : 'bg-white/5 text-slate-300 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{ backgroundColor: color.bg, borderColor: color.border }}
                  />
                  {color.label}
                </button>
              ))}
            </div>
          </div>

          {selectedSlot && (
            <div className="space-y-3 rounded-2xl bg-black/25 p-4 ring-1 ring-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">تعديل اللاعب المحدد</h3>
                <span className="rounded-lg bg-pitch-600/20 px-2 py-0.5 text-xs font-bold text-pitch-300">
                  {selectedSlot.role}
                </span>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-300">اسم اللاعب</span>
                <input
                  type="text"
                  value={selectedSlot.name}
                  onChange={(e) => updateSelected({ name: e.target.value })}
                  className="w-full rounded-xl border border-pitch-400/20 bg-pitch-950/60 px-3 py-2 text-sm font-bold text-white outline-none focus:border-pitch-300"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-300">الرقم</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={selectedSlot.number}
                    onChange={(e) =>
                      updateSelected({
                        number: Math.min(99, Math.max(1, Number(e.target.value) || 1)),
                      })
                    }
                    className="tabular-nums w-full rounded-xl border border-pitch-400/20 bg-pitch-950/60 px-3 py-2 text-sm font-bold text-white outline-none focus:border-pitch-300"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-300">المركز</span>
                  <input
                    type="text"
                    value={selectedSlot.role}
                    onChange={(e) => updateSelected({ role: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-pitch-400/20 bg-pitch-950/60 px-3 py-2 text-sm font-bold text-white outline-none focus:border-pitch-300"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Save Lineup */}
          <div className="space-y-2 rounded-2xl bg-black/25 p-4 ring-1 ring-white/10">
            <h3 className="text-xs font-extrabold text-pitch-300">حفظ التشكيلة</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={lineupName}
                onChange={(e) => setLineupName(e.target.value)}
                placeholder="اسم التشكيلة (مثلاً: خطة النهائي)"
                className="flex-1 rounded-xl border border-pitch-400/20 bg-pitch-950/60 px-3 py-2 text-xs font-bold text-white outline-none focus:border-pitch-300"
              />
              <button
                type="button"
                onClick={handleSaveLineup}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-pitch-600 px-3 py-2 text-xs font-black text-[#03241e] transition hover:bg-pitch-300"
              >
                <Save className="h-3.5 w-3.5" />
                حفظ
              </button>
            </div>

            {savedLineups.length > 0 && (
              <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pt-1">
                {savedLineups.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadLineup(item)}
                      className="inline-flex min-w-0 flex-1 items-center gap-2 text-right font-bold text-slate-200 hover:text-pitch-300"
                    >
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-pitch-400" />
                      <span className="truncate">{item.name}</span>
                      <span className="tabular-nums shrink-0 text-[10px] text-slate-400">
                        ({item.formation})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLineup(item.id)}
                      className="text-slate-500 transition hover:text-red-400"
                      aria-label="حذف التشكيلة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyLineup}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-pitch-600 px-3 py-2.5 text-xs font-extrabold text-[#03241e] transition hover:bg-pitch-300"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  تم النسخ!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  نسخ التشكيلة
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetFormation}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              إعادة ضبط
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Check, PiggyBank, Target, CalendarCheck } from 'lucide-react'

const DAYS = 365
const GOAL = (DAYS * (DAYS + 1)) / 2 // 1 + 2 + ... + 365 = 66795
const KEY = 'savings-365'
const NUMBERS = Array.from({ length: DAYS }, (_, i) => i + 1)

const rupees = (n) => '₹' + n.toLocaleString('en-IN')

const DOUBLE_TAP_MS = 500

// Cookie madhun data vachne; cookie nasel tar localStorage madhun
function loadSaved() {
  try {
    const cookie = document.cookie.match(new RegExp(`(?:^|; )${KEY}=([^;]*)`))
    const data = cookie
      ? cookie[1].split('.').filter(Boolean).map(Number)
      : JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

// Donhi thikani save karto. Cookie 400 divas tikte (browser chi max limit)
function save(checked) {
  try {
    document.cookie = `${KEY}=${checked.join('.')}; max-age=${400 * 24 * 60 * 60}; path=/; SameSite=Lax`
  } catch {
    // cookies band asu shaktat
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(checked))
  } catch {
    // storage band asu shakte
  }
}

// Screen chya size pramane columns, rows ani font tharavto, mhanje sagle box mavtat
function useFit() {
  const ref = useRef(null)
  const [fit, setFit] = useState({ cols: 15, rows: 25, cell: 24 })

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      let best = { cols: 1, rows: DAYS, cell: 0 }
      for (let cols = 1; cols <= DAYS; cols++) {
        const rows = Math.ceil(DAYS / cols)
        const cell = Math.min(width / cols, height / rows)
        if (cell > best.cell) best = { cols, rows, cell }
      }
      setFit(best)
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return [ref, fit]
}

export default function App() {
  const [gridRef, fit] = useFit()
  // checked = click kelele numbers, kramane
  const [checked, setChecked] = useState(loadSaved)

  // Pratyek badal lagech save hoto
  useEffect(() => save(checked), [checked])

  const lastTap = useRef({ n: 0, time: 0, wasDone: false })
  const done = new Set(checked)
  const total = checked.reduce((sum, n) => sum + n, 0)
  const percent = (total / GOAL) * 100

  // Ek click: select. Select aslelya box var double click: unselect.
  const tap = (n) => {
    const now = Date.now()
    const prev = lastTap.current

    if (prev.n === n && now - prev.time < DOUBLE_TAP_MS) {
      if (prev.wasDone) setChecked((list) => list.filter((x) => x !== n))
      lastTap.current = { n: 0, time: 0, wasDone: false }
      return
    }

    lastTap.current = { n, time: now, wasDone: done.has(n) }
    if (!done.has(n)) setChecked((list) => [...list, n])
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white px-2 py-1.5 sm:px-4 sm:py-2 short:py-0.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="flex items-center gap-1 whitespace-nowrap text-sm font-bold sm:text-xl lg:text-2xl short:text-sm">
            <PiggyBank className="size-5 text-emerald-600 sm:size-7 short:size-4" />
            <span className="max-[359px]:hidden">365 Savings</span>
          </h1>
          <p className="rounded-lg bg-emerald-600 px-3 py-1 text-lg font-extrabold text-white sm:text-2xl lg:text-3xl short:py-0 short:text-base" aria-live="polite">
            {rupees(total)}
          </p>
          <span className="text-right text-[10px] leading-tight text-slate-500 sm:text-sm short:text-[10px]">
            Double click<br className="sm:hidden" /> = unselect
          </span>
        </div>

        <div className="mt-1 flex justify-between gap-2 text-xs text-slate-600 sm:text-base short:mt-0.5 short:text-[10px]">
          <span className="flex items-center gap-1">
            <CalendarCheck className="size-3.5 sm:size-5 short:size-3" /> {checked.length} / {DAYS} days
          </span>
          <span className="flex items-center gap-1">
            <Target className="size-3.5 sm:size-5 short:size-3" /> Balance: {rupees(GOAL - total)}
          </span>
        </div>

        <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200 sm:h-2 short:mt-0.5 short:h-0.5">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
        </div>
      </header>

      <main className="min-h-0 flex-1 p-1 sm:p-2 short:p-0.5">
        <div ref={gridRef} className="h-full w-full overflow-hidden">
          <div
            className="grid h-full w-full gap-px"
            style={{
              gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${fit.rows}, minmax(0, 1fr))`,
              fontSize: Math.max(7, Math.min(24, fit.cell * 0.4)),
            }}
          >
            {NUMBERS.map((n) => {
              const isDone = done.has(n)
              return (
                <button
                  key={n}
                  onClick={() => tap(n)}
                  aria-pressed={isDone}
                  aria-label={isDone ? `${n} rupees saved, double click to remove` : `Save ${n} rupees`}
                  className={`flex min-h-0 min-w-0 touch-manipulation select-none flex-col items-center justify-center rounded-sm border p-0 font-semibold leading-none ${
                    isDone
                      ? 'cursor-pointer border-emerald-600 bg-emerald-500 text-white'
                      : 'cursor-pointer border-slate-300 bg-white hover:border-emerald-500 hover:bg-emerald-50'
                  }`}
                >
                  {isDone && fit.cell >= 30 && <Check size={fit.cell * 0.35} strokeWidth={3} />}
                  {n}
                </button>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { duoshuo, duoshuoNeed } from '@/lib/recruit-trial'

/* 四 · 夺槊
   一根游标在案面上来回走，那是槊锋的位置。
   它扫过中段那一下，你得按下去。

   这是四关里唯一「手比脑子快」的一关 —— 尉迟敬德不会坐下来跟你清谈，
   他只会把槊往地上一顿，问你能不能跟上。
   （比武本该是三维的，但三维要人、要模型、要一台能跑起来的机器；
     一条来回扫的线，已经是「差半息」这件事最省的画法。） */

type Mark = 'hit' | 'miss' | null

export function DuoShuoTrial({
  light,
  sound,
  onDone,
}: {
  light: boolean
  sound: { muted: boolean; volume: number }
  onDone: (won: boolean) => void
}) {
  const need = duoshuoNeed(light)
  const [tryIndex, setTryIndex] = useState(0)
  const [hits, setHits] = useState(0)
  const [marks, setMarks] = useState<Mark[]>([null, null, null])
  const [phase, setPhase] = useState<'ready' | 'rest'>('ready')
  const [flash, setFlash] = useState<Mark>(null)

  const posRef = useRef(0)
  const dirRef = useRef(1)
  const runRef = useRef(true)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const rafRef = useRef(0)
  const over = useRef(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  /* 游标：直接写 DOM，不走 React —— 每秒六十次重渲染会把这一关卡成幻灯片 */
  useEffect(() => {
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (runRef.current) {
        const speed = duoshuo.speeds[Math.min(tryIndex, duoshuo.speeds.length - 1)]
        posRef.current += dirRef.current * speed * dt
        if (posRef.current >= 100) {
          posRef.current = 100
          dirRef.current = -1
        } else if (posRef.current <= 0) {
          posRef.current = 0
          dirRef.current = 1
        }
        if (cursorRef.current) cursorRef.current.style.left = `${posRef.current}%`
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    /* 只停这一轮的帧循环 —— 换槊要重建，卸载才清场（见下面那个空依赖的 effect） */
    return () => cancelAnimationFrame(rafRef.current)
  }, [tryIndex])

  useEffect(
    () => () => {
      over.current = true
      timers.current.forEach(clearTimeout)
    },
    [],
  )

  const width = duoshuo.zones[Math.min(tryIndex, duoshuo.zones.length - 1)] * (light ? 1.4 : 1)
  const center = duoshuo.centers[Math.min(tryIndex, duoshuo.centers.length - 1)]

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms)
    timers.current.push(t)
  }

  const strike = useCallback(() => {
    if (phase !== 'ready' || over.current) return
    runRef.current = false
    const ok = Math.abs(posRef.current - center) <= width / 2
    const nextHits = hits + (ok ? 1 : 0)

    playSound(ok ? 'confirm' : 'page', { muted: sound.muted, volume: sound.volume })
    setFlash(ok ? 'hit' : 'miss')
    setHits(nextHits)
    setMarks((prev) => prev.map((m, i) => (i === tryIndex ? (ok ? 'hit' : 'miss') : m)))
    setPhase('rest')

    later(() => {
      if (over.current) return
      if (nextHits >= need) {
        over.current = true
        onDone(true)
        return
      }
      const left = duoshuo.tries - (tryIndex + 1)
      if (left < need - nextHits) {
        over.current = true
        onDone(false)
        return
      }
      setFlash(null)
      setTryIndex((i) => i + 1)
      posRef.current = 0
      dirRef.current = 1
      if (cursorRef.current) cursorRef.current.style.left = '0%'
      runRef.current = true
      setPhase('ready')
    }, 1050)
  }, [phase, center, width, hits, need, tryIndex, onDone, sound.muted, sound.volume])

  /* 空格也能按 —— 手放在键上的人才跟得上 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        strike()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [strike])

  return (
    <div className="my-auto flex w-full flex-col justify-center gap-3">
      {/* 三槊的记账 */}
      <div className="flex shrink-0 items-center justify-center gap-2" aria-label={`已中 ${hits} 槊`}>
        {marks.map((m, i) => (
          <span
            key={i}
            className={cn(
              'flex size-6 items-center justify-center rounded-[1px] border font-serif text-[11px] leading-none transition-colors',
              m === 'hit'
                ? 'border-gold/70 bg-gold/15 text-gold'
                : m === 'miss'
                  ? 'border-paper/15 text-paper/25'
                  : i === tryIndex
                    ? 'border-rust/50 text-rust/70'
                    : 'border-paper/12 text-paper/20',
            )}
          >
            {m === 'hit' ? '中' : m === 'miss' ? '空' : i + 1}
          </span>
        ))}
        <span className="ml-2 text-[10.5px] tracking-[0.12em] text-paper/35">
          中 {need} 槊，他才认
        </span>
      </div>

      {/* 槊锋的走位 */}
      <div className="flex shrink-0 flex-col justify-center gap-4 py-2">
        <div className="relative mx-auto h-[46px] w-full max-w-[34em]">
          {/* 案面 */}
          <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-paper/10" />

          {/* 靶心那一段 */}
          <span
            className="absolute top-1/2 h-[30px] -translate-y-1/2 rounded-[1px] border border-gold/45 bg-gold/[0.13] shadow-[inset_0_0_18px_oklch(0.8_0.15_84/0.18)]"
            style={{ left: `${center - width / 2}%`, width: `${width}%` }}
            data-trial="zone"
            aria-hidden="true"
          />
          {/* 中线 */}
          <span
            className="absolute top-1/2 h-[14px] w-px -translate-x-1/2 -translate-y-1/2 bg-gold/50"
            style={{ left: `${center}%` }}
            aria-hidden="true"
          />

          {/* 槊锋 */}
          <span
            ref={cursorRef}
            data-trial="cursor"
            aria-hidden="true"
            className={cn(
              'absolute top-1/2 h-[38px] w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150',
              flash === 'hit'
                ? 'bg-[oklch(0.92_0.16_96)] shadow-[0_0_20px_oklch(0.9_0.16_92/0.95)]'
                : flash === 'miss'
                  ? 'bg-paper/30'
                  : 'bg-rust shadow-[0_0_12px_oklch(0.62_0.17_32/0.85)]',
            )}
            style={{ left: '0%' }}
          />
        </div>

        <p
          aria-live="polite"
          className={cn(
            'text-center font-serif text-[13px] tracking-[0.1em]',
            flash === 'hit' ? 'text-gold' : flash === 'miss' ? 'text-rust/80' : 'text-paper/40',
          )}
        >
          {flash === 'hit'
            ? '接住了 —— 他眼里动了一下。'
            : flash === 'miss'
              ? '空了半步。槊从你手边过去了。'
              : `第 ${tryIndex + 1} 槊 —— 它扫过来的时候，按住。`}
        </p>
      </div>

      <button
        type="button"
        onClick={strike}
        disabled={phase !== 'ready'}
        aria-label="按住这一槊"
        className={cn(
          'w-full shrink-0 rounded-sm border py-3 font-display text-[15px] tracking-[0.26em] transition-all',
          phase === 'ready'
            ? 'border-rust/55 bg-rust/[0.08] text-[oklch(0.86_0.1_44)] hover:bg-rust/[0.16] active:scale-[0.99]'
            : 'border-paper/12 text-paper/25',
        )}
      >
        按 住
      </button>
    </div>
  )
}

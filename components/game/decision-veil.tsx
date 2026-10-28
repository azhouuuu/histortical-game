'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { GameEvent } from '@/lib/game-data'
import { ENERGY_PER_TURN } from '@/lib/duel'
import { turnsOf } from '@/lib/opponents'
import { playSound } from '@/lib/audio'
import { cn } from '@/lib/utils'

const ORDINAL = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const WORDS = ['请', '做', '出', '决', '策'] as const

/**
 * 对白收束 → 落子入局之间的那口气。
 *
 * 原来的问题是：最后一句对白点完，画面直接切成一个带手牌的界面，
 * 玩家还没从「听人说话」的状态里出来，就得开始算局势了。
 * 这里插一层黑幕：朱线拉开、四字落墨、印章压角，再散开露出牌局，
 * 把「该你做决定了」这件事先说出口。
 */
export function DecisionVeil({
  event,
  goal,
  eventIndex,
  sound,
  onReveal,
  onDone,
}: {
  event: GameEvent
  goal: number
  eventIndex: number
  sound: { muted: boolean; volume: number }
  /** 黑幕刚开始淡出 —— 底下那张牌桌此刻跟着淡入，两边交叉溶解 */
  onReveal?: () => void
  onDone: () => void
}) {
  const [leaving, setLeaving] = useState(false)
  /** 刚挂上的半秒里不接招：免得过场最后那一下点击直接把它点掉 */
  const ready = useRef(false)
  const gone = useRef(false)
  const revealRef = useRef(onReveal)
  revealRef.current = onReveal

  useEffect(() => {
    const id = setTimeout(() => {
      ready.current = true
    }, 460)
    return () => clearTimeout(id)
  }, [])

  const close = useCallback(() => {
    if (!ready.current || gone.current) return
    gone.current = true
    playSound('page', sound)
    /* 先说「牌桌可以露了」，再让自己开始淡出：顺序反了就是黑幕没了、牌桌还没来 */
    revealRef.current?.()
    setLeaving(true)
  }, [sound])

  /* 淡出结束后才交棒，避免牌局被硬切出来 */
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(onDone, 420)
    return () => clearTimeout(id)
  }, [leaving, onDone])

  /* 没人点也会自己走完 —— 它是个过场，不是一道关卡 */
  useEffect(() => {
    const id = setTimeout(close, 1500)
    return () => clearTimeout(id)
  }, [close])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <div
      role="dialog"
      aria-label="请做出决策"
      aria-live="polite"
      onClick={close}
      className={cn(
        'animate-veil-in fixed inset-0 z-[55] flex cursor-pointer items-center justify-center overflow-hidden bg-ink text-paper transition-opacity duration-[400ms] ease-out',
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      {/* 墨色自中点洇开 */}
      <div
        aria-hidden="true"
        className="animate-veil-wash absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,oklch(0.26_0.02_60/0.9)_0%,oklch(0.14_0.012_55/0.7)_38%,oklch(0.09_0.008_50/1)_78%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.5)_0_1px,transparent_1px_6px)]"
      />
      {/* 上下压边，像卷轴的两根轴 */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(to_bottom,oklch(0.06_0.006_50),transparent)]"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_top,oklch(0.06_0.006_50),transparent)]"
      />
      {/* 界格：像简牍的四边 */}
      <span aria-hidden="true" className="absolute inset-4 border border-paper/10 sm:inset-6" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden font-display text-[46vmin] leading-none text-paper/[0.025] select-none"
      >
        决
      </span>
      {/* 两行竖排小字，把左右填住 */}
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-8 hidden -translate-y-1/2 text-[10px] tracking-[0.5em] text-paper/20 [writing-mode:vertical-rl] lg:block"
      >
        落 子 无 悔
      </span>
      <span
        aria-hidden="true"
        className="absolute top-1/2 right-8 hidden -translate-y-1/2 text-[10px] tracking-[0.5em] text-paper/20 [writing-mode:vertical-rl] lg:block"
      >
        胜 负 由 人
      </span>

      <div className="relative z-10 flex w-full flex-col items-center px-6 text-center">
        {/* 事件名 */}
        <p
          className="animate-veil-rise text-[10px] tracking-[0.42em] text-paper/40"
          style={{ animationDelay: '80ms' }}
        >
          <span className="font-display text-[13px] tracking-[0.3em] text-gold/80">
            {ORDINAL[eventIndex] ?? eventIndex + 1}
          </span>
          <span aria-hidden="true" className="mx-2.5 text-paper/25">
            ·
          </span>
          {event.name}
        </p>

        {/* 四字 */}
        <div className="mt-7 flex items-center justify-center gap-4 sm:gap-5">
          <span
            aria-hidden="true"
            className="animate-veil-line h-px w-8 origin-right bg-[linear-gradient(to_right,transparent,oklch(0.74_0.09_80/0.6))] sm:w-16"
            style={{ animationDelay: '160ms' }}
          />
          <h2 className="flex font-display text-[30px] leading-none tracking-[0.12em] sm:text-[52px]">
            {WORDS.map((word, i) => (
              <span
                key={word}
                className={cn(
                  'animate-veil-word inline-block px-[0.06em]',
                  word === '决'
                    ? 'text-gold drop-shadow-[0_0_22px_oklch(0.74_0.09_80/0.45)]'
                    : 'text-paper/92',
                )}
                style={{ animationDelay: `${120 + i * 62}ms` }}
              >
                {word}
              </span>
            ))}
          </h2>
          <span
            aria-hidden="true"
            className="animate-veil-line h-px w-8 origin-left bg-[linear-gradient(to_left,transparent,oklch(0.74_0.09_80/0.6))] sm:w-16"
            style={{ animationDelay: '160ms' }}
          />
        </div>

        {/* 副行：这一步的分量 */}
        <p
          className="animate-veil-rise mt-5 text-[11px] leading-relaxed tracking-[0.24em] text-paper/45"
          style={{ animationDelay: '700ms' }}
        >
          局势目标 {goal} · {turnsOf(event.difficulty)} 回合 · 心力 {ENERGY_PER_TURN} 点
          <span aria-hidden="true" className="mx-2 text-paper/20">
            ｜
          </span>
          落子无悔
        </p>

        {/* 印章 */}
        <span
          aria-hidden="true"
          className="animate-seal-stamp mt-6 inline-flex size-11 items-center justify-center rounded-[2px] border-2 border-primary-foreground/60 bg-primary font-display text-xl leading-none text-primary-foreground shadow-[0_10px_24px_-10px_oklch(0_0_0/0.9)]"
          style={{ animationDelay: '760ms' }}
        >
          决
        </span>

        <span
          className="animate-veil-rise mt-6 flex items-center gap-1 text-[10px] tracking-[0.3em] text-paper/30"
          style={{ animationDelay: '900ms' }}
        >
          点击入局
          <ChevronRight className="size-3" aria-hidden="true" />
        </span>
      </div>
    </div>
  )
}

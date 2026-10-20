'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { GameEvent } from '@/lib/game-data'
import { cn } from '@/lib/utils'

type EventScrollProps = {
  event: GameEvent
  eventIndex: number
  total: number
  /** 抉择 / 结算阶段收起标题，把画面让给下面的面板 */
  compact?: boolean
}

const FOLD_PX = 60

/**
 * 事件题跋：一张压在画面上的宣纸。
 * 墨色字写在纸白上，靠纸与画的反差解决深色底上长段文字难读的问题；
 * 纸边用 feTurbulence 位移过，不是一条尺子画出来的直线。
 * 描述默认折起两行，真正溢出时才出现「展卷」。
 */
export function EventScroll({ event, eventIndex, total, compact = false }: EventScrollProps) {
  const [open, setOpen] = useState(false)
  const [foldable, setFoldable] = useState(false)
  const textRef = useRef<HTMLParagraphElement>(null)
  const rawId = useId()
  const filterId = `ink-rough-${rawId.replace(/[:]/g, '')}`

  useEffect(() => {
    setOpen(false)
  }, [event.id])

  useEffect(() => {
    const el = textRef.current
    if (!el) return
    const measure = () => setFoldable(el.getBoundingClientRect().height > FOLD_PX)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [event.description, compact])

  return (
    <div className="relative w-full max-w-[40rem]">
      {/* 纸外洇出的淡墨 */}
      <span aria-hidden="true" className="ink-bleed pointer-events-none absolute -inset-6 opacity-80" />

      <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
        <defs>
          <filter id={filterId} x="-6%" y="-9%" width="112%" height="118%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.031" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <article className="animate-ink-bloom relative">
        {/* 纸本体：单独一层，只让纸边毛糙，不牵连文字 */}
        <span
          aria-hidden="true"
          className="ink-scroll pointer-events-none absolute inset-0"
          style={{ filter: `url(#${filterId})` }}
        />

        {/* 纸面上的墨韵：几团深浅不一的晕，避免整张纸死白 */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute -top-10 -left-8 size-44 rounded-full bg-[oklch(0.3_0.02_60/0.12)] blur-[24px]" />
          <span className="absolute -right-10 -bottom-6 size-40 rounded-full bg-[oklch(0.26_0.02_60/0.15)] blur-[26px]" />
          <span className="absolute bottom-[-2.5rem] left-1/3 h-20 w-44 rounded-full bg-[oklch(0.42_0.03_66/0.1)] blur-[30px]" />
          <span className="absolute top-1/3 left-1/2 size-24 rounded-full bg-[oklch(0.5_0.02_60/0.07)] blur-[18px]" />
        </span>

        {/* 卷轴装裱的朱线 */}
        <span
          aria-hidden="true"
          className="absolute inset-y-3 left-0 w-[3px] bg-[linear-gradient(to_bottom,oklch(0.5_0.15_30/0.9),oklch(0.5_0.15_30/0.06))]"
        />

        {/* 钤印 */}
        <span
          aria-hidden="true"
          className="absolute top-3 right-3 z-10 flex size-9 rotate-[-4deg] flex-col items-center justify-center rounded-[2px] border-[1.5px] border-primary/60 text-primary/75 sm:size-10"
        >
          <span className="font-display text-[15px] leading-none sm:text-[17px]">史</span>
          <span className="mt-px text-[6px] leading-none tracking-[0.18em]">鉴</span>
        </span>

        <div className="relative px-4 py-3 sm:px-7 sm:py-4">
          <div className="pr-12 sm:pr-14">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] tracking-[0.26em] text-primary/85">
              <span>
                第 {eventIndex + 1} / {total} 则
              </span>
              <span aria-hidden="true" className="h-px w-4 bg-primary/30" />
              <span className="text-ink/55">{event.type}</span>
              <span aria-hidden="true" className="text-ink/25">
                ·
              </span>
              <span className="text-ink/45">{event.era}</span>
            </div>

            <h1
              className={cn(
                'mt-1.5 font-display leading-[1.1] text-ink transition-all duration-500',
                compact ? 'text-[1.45rem] sm:text-[1.85rem]' : 'text-[1.75rem] sm:text-[2.65rem]',
              )}
            >
              {event.name}
            </h1>
          </div>

          <span
            aria-hidden="true"
            className="mt-2 block h-px bg-[linear-gradient(90deg,oklch(0.35_0.02_60/0.32),oklch(0.35_0.02_60/0.06)_68%,transparent)]"
          />

          <div
            className={cn(
              'overflow-hidden transition-[max-height] duration-500 ease-out',
              open ? 'max-h-[30rem]' : 'max-h-[3.55rem] sm:max-h-[3.7rem]',
            )}
          >
            <p
              ref={textRef}
              className="mt-1.5 text-[13px] leading-[1.9] text-ink/82 sm:text-[13.5px]"
            >
              {event.description}
            </p>
          </div>

          {foldable && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="group mt-1 flex items-center gap-1 rounded-[2px] py-0.5 text-[10.5px] tracking-[0.22em] text-primary/70 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {open ? '收 卷' : '展 卷'}
              <ChevronDown
                className={cn('size-3 transition-transform duration-300', open && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </article>
    </div>
  )
}

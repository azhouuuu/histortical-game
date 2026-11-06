'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, FastForward, SkipForward } from 'lucide-react'
import { actOrdinal, type Character, type GameEvent, type Retainer } from '@/lib/game-data'
import { introOf, npcOf, type DialogueLine } from '@/lib/dialogue'
import { playSound } from '@/lib/audio'
import { cn } from '@/lib/utils'

type EventIntroProps = {
  character: Character
  event: GameEvent
  eventIndex: number
  total: number
  sound: { muted: boolean; volume: number }
  /** 幕府名册：不在册的人不该在这段戏里开口 */
  retainers?: Retainer[]
  onDone: () => void
}

const ORDINAL = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const CHAR_MS = 26

/**
 * 开场过场：立绘在左，宣纸对白在中下，点一下推一句。
 *
 * 之所以要做这一层：点进事件直接看到「局势 0 / 14」和一手牌，
 * 玩家并不知道自己在跟谁说话、为什么非得此刻决定。
 * 这里用五句话把矛盾摆到案上，最后一句停在「钱 / 兵 / 人心先顾哪头」，
 * 再交给出牌 —— 牌因此有了对手。
 */
export function EventIntro({
  character,
  event,
  eventIndex,
  total,
  sound,
  retainers = [],
  onDone,
}: EventIntroProps) {
  /* 开场白分两截：先是这一段的「前情」（prologue），再是对白。
     前情用旁白读 —— 它讲的是「你当时在哪儿、多大、手里有什么」，
     有了这三句，后面那句对白才不是凭空冒出来的。 */
  const lines = useMemo<DialogueLine[]>(() => {
    const pre = (event.prologue ?? []).map((text) => ({ who: 'narrator' as const, text }))
    return [...pre, ...introOf(event.id, retainers.map((r) => r.id))]
  }, [event.id, event.prologue, retainers])
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState(0)
  const [closing, setClosing] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)

  const line = lines[Math.min(index, lines.length - 1)]
  const full = line?.text ?? ''
  const done = typed >= full.length
  const isLast = index >= lines.length - 1

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
  }, [])

  /* 这一则还没写开场：直接放行进牌局，别把人挡在门外 */
  useEffect(() => {
    if (lines.length === 0) onDone()
  }, [lines.length, onDone])

  /* 逐字落笔 */
  useEffect(() => {
    if (reduceMotion) {
      setTyped(full.length)
      return
    }
    setTyped(0)
    const id = setInterval(() => {
      setTyped((n) => {
        if (n + 1 >= full.length) clearInterval(id)
        return n + 1
      })
    }, CHAR_MS)
    return () => clearInterval(id)
  }, [index, full, reduceMotion])

  const finish = useCallback(() => {
    if (closing) return
    playSound('confirm', sound)
    setClosing(true)
    setTimeout(onDone, 280)
  }, [closing, onDone, sound])

  const advance = useCallback(() => {
    if (closing) return
    if (!done) {
      setTyped(full.length)
      return
    }
    if (isLast) {
      finish()
      return
    }
    playSound('page', sound)
    setIndex((i) => i + 1)
  }, [closing, done, finish, full.length, isLast, sound])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finish()
        return
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault()
        advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [advance, finish])

  /* 说话人：旁白时保留上一位的立绘，只是压暗，避免画面忽空 */
  const lastPortrait = useRef<{ portrait: string; name: string; title: string } | null>(null)
  const speaker = useMemo(() => {
    if (!line || line.who === 'narrator') return null
    if (line.who === 'self') {
      return {
        portrait: character.portrait ?? '',
        name: character.name,
        title: character.title,
        isSelf: true,
      }
    }
    const npc = npcOf(line.who)
    if (!npc) return null
    return { portrait: npc.portrait ?? '', name: npc.name, title: npc.title, isSelf: false }
  }, [line, character])

  if (speaker?.portrait) {
    lastPortrait.current = { portrait: speaker.portrait, name: speaker.name, title: speaker.title }
  }
  /* 旁白时落在主角的立绘上 —— 这一段本就是他所见 */
  const shown =
    speaker ??
    lastPortrait.current ?? {
      portrait: character.portrait ?? '',
      name: character.name,
      title: character.title,
    }
  const speaking = Boolean(speaker)

  if (!line) return null

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex cursor-pointer flex-col overflow-hidden bg-ink text-paper transition-opacity duration-300',
        closing ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
      role="dialog"
      aria-label={`${event.name} 开场`}
      onClick={advance}
    >
      {/* ── 背景画：就是这一则事件的场景 ── */}
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src={event.scene.image}
          alt=""
          fill
          priority
          sizes="100vw"
          style={{
            filter: `${event.scene.filter} brightness(1.18)`,
            objectPosition: event.scene.position,
          }}
          className={cn('object-cover opacity-70', !reduceMotion && 'animate-scene-drift')}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.07_0.006_50/0.97)_0%,oklch(0.08_0.008_50/0.72)_34%,oklch(0.09_0.01_50/0.34)_62%,oklch(0.1_0.012_50/0.66)_100%)]" />
        <div className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.5)_0_1px,transparent_1px_5px)]" />
      </div>

      {/* 年份水印 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 z-0 hidden -translate-y-1/2 font-display text-[8rem] leading-none text-paper/[0.045] tabular-nums select-none lg:block"
      >
        {event.year < 0 ? `前 ${-event.year}` : event.year}
      </span>

      {/* ── 顶栏 ── */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-2.5 text-[10.5px] tracking-[0.28em] text-paper/45">
          <span className="font-display text-sm text-gold/85">{ORDINAL[eventIndex] ?? eventIndex + 1}</span>
          <span aria-hidden="true" className="h-px w-5 bg-gold/35" />
          <span className="tabular-nums">
            第 {index + 1} / {lines.length} 句
          </span>
          <span aria-hidden="true" className="hidden text-paper/25 sm:inline">
            ·
          </span>
          <span className="hidden text-paper/40 sm:inline">{event.era}</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            finish()
          }}
          className="group flex items-center gap-1.5 border border-paper/15 px-2.5 py-1 text-[10.5px] tracking-[0.22em] text-paper/50 transition-colors hover:border-gold/50 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <SkipForward className="size-3" aria-hidden="true" />
          跳过
        </button>
      </header>

      {/* ── 事件名（压在画面上方，像题头） ── */}
      <div className="relative z-10 mt-3 px-4 sm:mt-4 sm:px-8">
        {/* 幕次与岁数是这一页最该先看到的两个词 —— 它们把「一则」变成「一段人生」 */}
        {event.act && (
          <p className="animate-veil-rise mb-1 flex flex-wrap items-baseline gap-x-2 text-[10px] tracking-[0.36em] text-gold/60">
            <span>{actOrdinal[event.act]}</span>
            {character.acts?.[event.act - 1] && (
              <span className="text-paper/45">{character.acts[event.act - 1]}</span>
            )}
            {typeof event.age === 'number' && (
              <span className="text-paper/35 tabular-nums">· 你 {event.age} 岁</span>
            )}
          </p>
        )}
        <h1 className="font-display text-[26px] leading-none text-paper/90 drop-shadow-[0_2px_12px_oklch(0_0_0/0.9)] sm:text-[34px]">
          {event.name}
        </h1>
      </div>

      {/* ── 立绘 + 对白 ── */}
      <div className="relative z-20 mt-auto flex flex-col gap-3 px-4 pb-5 sm:flex-row sm:items-end sm:gap-5 sm:px-8 sm:pb-7">
        <div className="flex w-full items-end gap-3 sm:contents">
          {/* 立绘：按高度定尺寸，纸本本身就是一张画，给它一个框 */}
          <div
            className={cn(
              'relative shrink-0 overflow-hidden bg-paper/8 ring-1 shadow-[0_22px_50px_-24px_oklch(0_0_0/1)] transition-[opacity,transform,filter] duration-500',
              'h-[24vh] w-auto sm:h-[42vh] lg:h-[48vh]',
              speaking ? 'ring-gold/35' : 'ring-paper/15',
            )}
          >
            {shown?.portrait ? (
              <Image
                key={shown.portrait}
                src={shown.portrait}
                alt={shown.name}
                width={720}
                height={1120}
                sizes="40vh"
                className="h-full w-auto object-cover object-top"
              />
            ) : (
              <span className="flex h-full w-24 items-center justify-center bg-ink/70 font-display text-2xl text-gold/60">
                {character.seal}
              </span>
            )}
            {/* 底部压一点墨，让立绘坐进画面而不是浮着 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-[linear-gradient(to_top,oklch(0.08_0.008_50/0.55),transparent)]"
            />
          </div>

          {/* 对白纸 */}
          <div className="min-w-0 flex-1">
            <div className="relative">
              {/* 名条 */}
              <div className="absolute -top-3 left-4 z-10 flex items-baseline gap-2 border border-gold/35 bg-ink/95 px-2.5 py-1">
                {speaker ? (
                  <>
                    <span
                      className={cn(
                        'font-display text-[15px] leading-none',
                        speaker.isSelf ? 'text-gold' : 'text-paper/92',
                      )}
                    >
                      {speaker.name}
                    </span>
                    <span className="text-[9.5px] tracking-[0.16em] text-paper/40">{speaker.title}</span>
                  </>
                ) : (
                  <span className="text-[10px] tracking-[0.3em] text-paper/45">旁 白</span>
                )}
              </div>

              <div className="relative">
                <span aria-hidden="true" className="ink-bleed pointer-events-none absolute -inset-4 opacity-70" />
                <div className="ink-scroll animate-ink-bloom relative px-4 py-4 sm:px-6 sm:py-5">
                  {/* 卷轴朱线 */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2.5 left-0 w-[3px] bg-[linear-gradient(to_bottom,oklch(0.5_0.15_30/0.85),oklch(0.5_0.15_30/0.05))]"
                  />
                  <p
                    className={cn(
                      'min-h-[3.6em] text-[13.5px] leading-[1.95] sm:min-h-[3.2em] sm:max-w-[44em] sm:text-[15px]',
                      line.who === 'narrator' ? 'text-ink/62' : 'text-ink/88',
                    )}
                  >
                    {full.slice(0, typed)}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-ink/45',
                        done && 'animate-pulse',
                      )}
                    />
                  </p>

                  {/* 页脚：继续提示 / 进度 */}
                  <div className="mt-2 flex items-center justify-between border-t border-ink/10 pt-1.5">
                    <span className="text-[10px] tracking-[0.2em] text-ink/35">
                      {isLast ? '进入推演' : '点击继续'}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] tracking-[0.16em] text-primary/70">
                      {isLast ? (
                        <>
                          入局
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </>
                      ) : (
                        <FastForward className="size-3" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

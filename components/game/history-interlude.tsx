'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronRight, ScrollText } from 'lucide-react'
import { playSound } from '@/lib/audio'
import { cn } from '@/lib/utils'
import { Seal } from './seal'
import { fallOf, firstSentence } from '@/lib/counterfactual'
import type { GameEvent } from '@/lib/game-data'

/**
 * ── 收卷之后 ──
 *
 * 这一页原来是「史书写道 → 何以如此 → 盖一个胜/失的印」。
 * 顺序是错的：先让人读完史书怎么写，再告诉他你成了还是败了 ——
 * 成败成了史实的注脚，而这一局本来该是「史实的另一种可能」。
 *
 * 现在分两拍，先你、后史：
 *
 *   一拍 · 你走的这一页 —— 先落结果。赢了，写你顶住了什么；
 *          输了，写这段历史改成了什么样子（lib/counterfactual 里那十七段）。
 *   二拍 · 与史实对照 —— 三行并置：决断 / 关口 / 后事。
 *          左栏是史书，右栏是你。最后才是「何以如此」。
 *
 * 史实从「判词」退回「对照物」，这才对得上牌桌上发生的事。
 */
export function HistoryInterlude({
  event,
  phase,
  foe,
  hp,
  breakAt,
  tally,
  nextEventName,
  sound,
  onDone,
  onCatalog,
}: {
  event: GameEvent
  /** 这一局的结果 */
  phase: 'won' | 'lost' | 'drawn'
  /** 这一关挡在你面前的人 —— 对照页「关口」那一格 */
  foe: { name: string; title: string }
  /** 终局他剩多少气力 */
  hp: number
  /** 他的溃败线 */
  breakAt: number
  tally: { dodged: number; taken: number; loss: number; cards: number }
  nextEventName?: string
  sound: { muted: boolean; volume: number }
  onDone: () => void
  onCatalog: () => void
}) {
  const [beat, setBeat] = useState(0)
  const [full, setFull] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const last = 1

  const won = phase === 'won'
  const lost = phase === 'lost'
  const fall = useMemo(() => fallOf(event.id), [event.id])
  /** 史书那一页的第一句 —— 对照页里当「这一页写的是什么」用 */
  const head = useMemo(() => firstSentence(event.history.result), [event.history.result])

  /* 起手一声落笔。只响一次，翻页不再盖过读字的安静 */
  useEffect(() => {
    playSound('brush', { muted: sound.muted, volume: sound.volume })
  }, [sound.muted, sound.volume])

  /* 走到对照页，补一记印章落下的闷响 */
  useEffect(() => {
    if (beat !== last) return
    const id = setTimeout(
      () => playSound('stamp', { muted: sound.muted, volume: sound.volume }),
      560,
    )
    return () => clearTimeout(id)
  }, [beat, last, sound.muted, sound.volume])

  const next = useCallback(() => {
    if (leaving) return
    if (beat >= last) return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setBeat((b) => Math.min(last, b + 1))
  }, [beat, last, leaving, sound.muted, sound.volume])

  const close = useCallback(() => {
    if (leaving) return
    setLeaving(true)
    playSound('page', { muted: sound.muted, volume: sound.volume })
  }, [leaving, sound.muted, sound.volume])

  /* 淡出完了才交棒；交完自己从树上摘掉 —— 万一下一层没接住，
     留下的不该是一个不可见的全屏层，而该是一张干净的结算页。
     onDone 是父层内联函数，写进依赖会被父级重渲染不断重置计时器，所以收进 ref。 */
  const [gone, setGone] = useState(false)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => {
      setGone(true)
      doneRef.current()
    }, 440)
    return () => clearTimeout(id)
  }, [leaving])

  /* 键盘：空格/回车/→ 翻页，Esc 关全文或直接跳到对照页 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (full) setFull(false)
        else if (beat < last) setBeat(last)
        else close()
        return
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        if (full) return
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [beat, close, full, last, next])

  /* 交棒之后这一册就收起来，别留一层看不见的膜盖着结算页 */
  if (gone) return null

  /* 对照页三行：决断 / 关口 / 后事。左栏史书，右栏你 */
  const rows: { label: string; book: string; you: string; dim?: boolean }[] = [
    {
      label: '决 断',
      book: event.history.choice,
      you: lost ? '这一条，你没能走完' : won ? '按这一条走，走通了' : '这一条，走到一半',
    },
    {
      label: '关 口',
      book: `${foe.name}${foe.title ? ` · ${foe.title}` : ''}`,
      you:
        hp <= breakAt
          ? `他剩 ${hp} 气力，压过溃败线 ${breakAt}`
          : `他剩 ${hp} 气力，没到溃败线 ${breakAt}`,
    },
    {
      label: '后 事',
      book: event.history.result,
      you: lost
        ? firstSentence(fall)
        : won
          ? '史书照旧写完，只是这一页的力气由你出。'
          : '史书照样往下写，你没拦住，也没走岔。',
    },
  ]

  return (
    <div
      role="dialog"
      aria-label="收卷"
      aria-live="polite"
      onClick={beat < last ? next : undefined}
      className={cn(
        /* 矮窗口（笔记本分屏、横屏手机）下两拍放不进一屏：允许纵滚，
           否则第二拍的「续演」会被裁在屏幕外，整层又不响应点击，就成了死局 */
        'animate-veil-in fixed inset-0 z-[58] overflow-y-auto overscroll-contain bg-ink text-paper',
        beat < last && 'cursor-pointer',
        leaving ? 'pointer-events-none opacity-0 transition-opacity duration-[420ms] ease-out' : '',
      )}
    >
      {/* ── 底：这一局的那幅定场画，退到很远的地方当纸纹 ── */}
      <div aria-hidden="true" className="fixed inset-0">
        <div className="animate-slow-push absolute inset-0">
          <Image
            src={event.scene.image}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={{
              objectPosition: event.scene.position,
              /* 败的那一页压得更冷一点 —— 这不是滤镜，是这一局的温度 */
              filter: lost
                ? 'grayscale(0.62) sepia(0.2) brightness(0.56) contrast(1.05)'
                : 'grayscale(0.46) sepia(0.32) brightness(0.64) contrast(1.04)',
              opacity: 0.72,
            }}
          />
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_72%_64%_at_50%_46%,oklch(0.07_0.006_50/0.9)_0%,oklch(0.06_0.006_48/0.74)_54%,oklch(0.04_0.004_46/0.46)_100%)]" />
        <div className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(91deg,oklch(0.92_0.02_80/0.6)_0_1px,transparent_1px_7px)]" />
        <span className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(to_bottom,oklch(0.05_0.005_48),transparent)]" />
        <span className="absolute inset-x-0 bottom-0 h-32 bg-[linear-gradient(to_top,oklch(0.05_0.005_48),transparent)]" />
        <span className="absolute inset-4 border border-paper/10 sm:inset-6" />
      </div>

      {/* 左：年号竖排。像册页的边款 */}
      <p
        aria-hidden="true"
        className="absolute top-1/2 left-7 hidden -translate-y-1/2 text-[10px] tracking-[0.52em] text-paper/22 [writing-mode:vertical-rl] lg:block"
      >
        {event.era}
      </p>

      {/* ── 顶栏 ── */}
      <div className="fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-8">
        <div className="min-w-0">
          <p className="animate-veil-rise text-[9.5px] tracking-[0.34em] text-gold/60">
            {event.name}
            <span aria-hidden="true" className="mx-1.5 text-paper/20">
              ·
            </span>
            {event.era}
          </p>
          <p
            className="animate-veil-rise mt-1 text-[9px] tracking-[0.3em] text-paper/30"
            style={{ animationDelay: '90ms' }}
          >
            第 {beat + 1} 拍 / 共 2 拍
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (beat < last) setBeat(last)
            else close()
          }}
          className="animate-veil-rise flex shrink-0 items-center gap-1 rounded-sm border border-paper/15 px-2.5 py-1 text-[10px] tracking-[0.24em] text-paper/40 transition-colors hover:border-paper/35 hover:text-paper/70"
          style={{ animationDelay: '60ms' }}
        >
          {beat < last ? '跳过' : '略 过'}
          <ChevronRight className="size-3" aria-hidden="true" />
        </button>
      </div>

      {/* ── 正文：两拍共用一列 ── */}
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[48rem] flex-col justify-center px-6 py-20 sm:px-12 sm:py-24">
        {beat === 0 && (
          <div key="beat-0" className="flex flex-col">
            <div className="flex items-center gap-3">
              <p className="animate-subtitle-rise text-[10.5px] tracking-[0.46em] text-gold/80">
                你 走 的 这 一 页
              </p>
              <span
                aria-hidden="true"
                className="animate-rule-widen h-px flex-1 origin-left bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.45),transparent)]"
                style={{ animationDelay: '120ms' }}
              />
            </div>

            {/* 先落结果。这一行是整页的骨，别的都是肉 */}
            <div
              className="animate-veil-rise mt-7 flex items-center gap-4"
              style={{ animationDelay: '180ms' }}
            >
              <span className="inline-block -rotate-[5deg]">
                <Seal
                  text={won ? '胜' : lost ? '败' : '未'}
                  className={cn(
                    'size-14 text-2xl shadow-[0_0_30px_-6px_oklch(0_0_0/0.9)] sm:size-16',
                    won ? 'border-ink/40 bg-gold text-ink outline-gold/30' : 'outline-primary/25',
                  )}
                />
              </span>
              <span>
                <span className="block font-display text-[clamp(22px,3vw,32px)] leading-none tracking-[0.16em] text-paper/95">
                  {won ? '这一页，你写下来了' : lost ? '这一页，你没写下来' : '这一页，悬着'}
                </span>
                <span className="mt-2 block text-[11px] tracking-[0.16em] text-paper/45 tabular-nums">
                  闪过 {tally.dodged} · 硬吃 {tally.taken} · 失血 {tally.loss} · 出牌 {tally.cards}
                </span>
              </span>
            </div>

            {/* 正文：赢了写你顶住了什么，输了写历史改成了什么，未竟两边都不算 */}
            {lost ? (
              <>
                <p
                  className="animate-veil-rise mt-8 max-w-[36em] font-display text-[clamp(16.5px,1.6vw,20px)] leading-[2.1] tracking-[0.03em] text-paper/88"
                  style={{ animationDelay: '420ms' }}
                >
                  {fall}
                </p>
                <p
                  className="animate-veil-rise mt-6 max-w-[34em] text-[11.5px] leading-[2] tracking-[0.1em] text-paper/38"
                  style={{ animationDelay: '760ms' }}
                >
                  这一页从此归别人写 —— 你输的不是一场牌，是这一段的后事。
                </p>
              </>
            ) : won ? (
              <>
                <p
                  className="animate-veil-rise mt-8 max-w-[36em] font-display text-[clamp(16.5px,1.6vw,20px)] leading-[2.1] tracking-[0.03em] text-paper/88"
                  style={{ animationDelay: '420ms' }}
                >
                  {head}
                </p>
                <p
                  className="animate-veil-rise mt-6 max-w-[34em] text-[11.5px] leading-[2] tracking-[0.1em] text-paper/45"
                  style={{ animationDelay: '760ms' }}
                >
                  史书上这一页本该这么写。字是别人的，力气是你出的 ——
                  他剩 {hp} 气力，你把他压到了溃败线以下。
                </p>
              </>
            ) : (
              <>
                <p
                  className="animate-veil-rise mt-8 max-w-[36em] font-display text-[clamp(16.5px,1.6vw,20px)] leading-[2.1] tracking-[0.03em] text-paper/88"
                  style={{ animationDelay: '420ms' }}
                >
                  他没退，你也没垮。回合走完了，气力都还在 ——
                  史书翻过这一页的时候，你的名字不在上面。
                </p>
                <p
                  className="animate-veil-rise mt-6 max-w-[34em] text-[11.5px] leading-[2] tracking-[0.1em] text-paper/38"
                  style={{ animationDelay: '760ms' }}
                >
                  不是胜，也不是败：是没走完。他剩 {hp} 气力，离溃败线 {breakAt} 还差一程。
                </p>
              </>
            )}

            <span
              className="animate-veil-rise mt-10 flex items-center gap-1 text-[10.5px] tracking-[0.34em] text-paper/45"
              style={{ animationDelay: '1300ms' }}
            >
              点此与史书对照
              <ChevronRight className="size-3" aria-hidden="true" />
            </span>
          </div>
        )}

        {beat === last && (
          <div key="beat-1" className="flex flex-col">
            <div className="flex items-center gap-3">
              <p className="animate-subtitle-rise text-[10.5px] tracking-[0.46em] text-gold/80">
                与 史 书 对 照
              </p>
              <span
                aria-hidden="true"
                className="animate-rule-widen h-px flex-1 origin-left bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.4),transparent)]"
                style={{ animationDelay: '120ms' }}
              />
            </div>

            {/* 三行并置：左史书，右你。格子小一点，字反而更好读 */}
            <div className="animate-veil-rise mt-6 border-t border-paper/12" style={{ animationDelay: '220ms' }}>
              <div className="grid grid-cols-[2.6rem_1fr] gap-x-3 border-b border-paper/10 py-1.5 sm:grid-cols-[4.6rem_1fr_1fr] sm:gap-x-4">
                <span aria-hidden="true" className="hidden sm:block" />
                <span className="text-[9.5px] tracking-[0.34em] text-paper/35">史 书</span>
                <span className="text-[9.5px] tracking-[0.34em] text-gold/60">你</span>
              </div>

              {rows.map((row, i) => {
                const book = row.book
                return (
                  <div
                    key={row.label}
                    className="animate-veil-rise grid grid-cols-[2.6rem_1fr] gap-x-3 border-b border-paper/10 py-3 sm:grid-cols-[4.6rem_1fr_1fr] sm:gap-x-4"
                    style={{ animationDelay: `${300 + i * 160}ms` }}
                  >
                    <span className="text-[9.5px] tracking-[0.24em] text-paper/30 sm:pt-0.5">
                      {row.label}
                    </span>
                    <p className="text-[clamp(12.5px,1.15vw,14px)] leading-[1.95] text-paper/55">
                      {book}
                    </p>
                    <p
                      className={cn(
                        'col-start-2 mt-1.5 text-[clamp(12.5px,1.15vw,14px)] leading-[1.95] sm:col-start-3 sm:mt-0',
                        lost && i === 2 ? 'text-[oklch(0.78_0.09_40)]' : 'text-paper/88',
                      )}
                    >
                      {row.you}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* 何以如此：史家那一笔，放在最后 */}
            <p
              className="animate-veil-rise mt-6 max-w-[38em] border-l-2 border-gold/35 pl-4 text-[clamp(14.5px,1.35vw,17px)] leading-[2.05] tracking-[0.03em] text-paper/72"
              style={{ animationDelay: '980ms' }}
            >
              {event.history.analysis}
            </p>

            {/* 落款 */}
            <div
              className="animate-veil-rise mt-7 flex items-end justify-end gap-3.5 pr-1"
              style={{ animationDelay: '1120ms' }}
            >
              <span className="pb-1.5 text-right">
                <span className="block text-[10.5px] tracking-[0.2em] text-paper/45">{event.era}</span>
                <span className="mt-1 block font-display text-[13.5px] tracking-[0.2em] text-paper/72">
                  {lost ? '此 页 易 主' : won ? '史 笔 已 落' : '此 页 未 定'}
                </span>
                <span className="mt-1 block text-[10.5px] tracking-[0.12em] text-paper/40">
                  {lost ? '史书只记成了的事' : won ? '这一则是你的了' : '他没退，你也没垮'}
                </span>
              </span>
              <span className="inline-block -rotate-[5deg]">
                <Seal
                  text={won ? '胜' : lost ? '败' : '未'}
                  className={cn(
                    'size-12 text-xl shadow-[0_0_26px_-6px_oklch(0_0_0/0.9)] sm:size-14',
                    won ? 'border-ink/40 bg-gold text-ink outline-gold/30' : 'outline-primary/25',
                  )}
                />
              </span>
            </div>

            <div
              className="animate-veil-rise mt-7 flex flex-wrap items-center gap-2 border-t border-paper/10 pt-6"
              style={{ animationDelay: '1260ms' }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  close()
                }}
                className="group flex h-11 flex-1 items-center justify-center gap-2 rounded-sm border border-gold bg-gold/15 px-5 text-[13px] tracking-[0.2em] text-gold transition-all hover:bg-gold hover:text-ink sm:flex-none sm:px-8"
              >
                {lost ? '收 拾 残 局' : nextEventName ? `续演 · ${nextEventName}` : '观 · 史 评'}
                <ChevronRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  playSound('page', { muted: sound.muted, volume: sound.volume })
                  onCatalog()
                }}
                className="flex h-11 items-center rounded-sm border border-paper/20 px-4 text-[11.5px] tracking-[0.18em] text-paper/50 transition-colors hover:border-paper/40 hover:text-paper/80"
              >
                回目录
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 底栏：进度与随时可翻的全文 ── */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 px-6 pb-6 sm:px-10 sm:pb-8">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            playSound('page', { muted: sound.muted, volume: sound.volume })
            setFull(true)
          }}
          className="animate-veil-rise flex items-center gap-1.5 rounded-sm border border-paper/20 px-2.5 py-1 text-[10px] tracking-[0.22em] text-paper/50 transition-colors hover:border-gold/45 hover:text-gold/80"
          style={{ animationDelay: '320ms' }}
        >
          <ScrollText className="size-3" aria-hidden="true" />
          史记全文
        </button>

        <div className="flex items-center gap-1.5" aria-label={`第 ${beat + 1} 拍，共 2 拍`}>
          {Array.from({ length: 2 }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'h-[3px] rounded-full transition-all duration-500',
                i === beat ? 'w-8 bg-gold/80' : i < beat ? 'w-8 bg-gold/30' : 'w-8 bg-paper/15',
              )}
            />
          ))}
        </div>
      </div>

      {full && (
        <FullHistory
          event={event}
          fall={fall}
          lost={lost}
          onClose={() => {
            playSound('page', { muted: sound.muted, volume: sound.volume })
            setFull(false)
          }}
        />
      )}
    </div>
  )
}

/**
 * 「史记全文」：整页摊开，一口气读完。
 * 败的那一局多添一节「另有一页」—— 史书没写的那个版本也收在同一册里。
 */
function FullHistory({
  event,
  fall,
  lost,
  onClose,
}: {
  event: GameEvent
  fall: string
  lost: boolean
  onClose: () => void
}) {
  return (
    <div
      role="dialog"
      aria-label="史记全文"
      onClick={(e) => e.stopPropagation()}
      className="animate-veil-in fixed inset-0 z-[64] overflow-y-auto bg-[oklch(0.06_0.006_48/0.985)]"
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <Image
          src={event.scene.image}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: event.scene.position, filter: 'grayscale(0.7) brightness(0.3)', opacity: 0.22 }}
        />
        <span className="absolute inset-0 bg-[oklch(0.055_0.005_48/0.9)]" />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[46rem] flex-col px-6 py-8 sm:px-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9.5px] tracking-[0.36em] text-gold/60">史 记 · 全 文</p>
            <p className="mt-1.5 font-display text-[19px] tracking-[0.06em] text-paper/90">{event.name}</p>
            <p className="mt-1 text-[10px] tracking-[0.24em] text-paper/35">{event.era}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-sm border border-paper/20 px-3 py-1.5 text-[11px] tracking-[0.2em] text-paper/55 transition-colors hover:border-paper/45 hover:text-paper/85"
          >
            收起
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-center py-10">
          <div className="space-y-7 border-t border-paper/12 pt-7">
            <section>
              <p className="text-[10px] tracking-[0.34em] text-gold/65">史 书 所 记</p>
              <p className="mt-2 font-display text-[clamp(17px,1.8vw,22px)] leading-[1.7] tracking-[0.05em] text-paper/92">
                {event.history.choice}
              </p>
            </section>

            <section>
              <p className="text-[10px] tracking-[0.34em] text-gold/65">后 事</p>
              <p className="mt-2 text-[clamp(15px,1.4vw,17.5px)] leading-[2.1] text-paper/84">
                {event.history.result}
              </p>
            </section>

            {lost && (
              <section>
                <p className="text-[10px] tracking-[0.34em] text-[oklch(0.78_0.09_40)]">另 有 一 页 · 史 书 未 载</p>
                <p className="mt-2 border-l border-[oklch(0.6_0.1_36/0.5)] pl-4 text-[clamp(15px,1.4vw,17.5px)] leading-[2.1] text-paper/80">
                  {fall}
                </p>
              </section>
            )}

            <section>
              <p className="text-[10px] tracking-[0.34em] text-gold/65">何 以 如 此</p>
              <p className="mt-2 border-l border-gold/25 pl-4 text-[clamp(14px,1.3vw,16.5px)] leading-[2.1] text-paper/70">
                {event.history.analysis}
              </p>
            </section>
          </div>
        </div>

        <p className="pt-8 text-[9.5px] tracking-[0.26em] text-paper/25">
          此页随时可回看 —— 牌局之外的这一年，也记在同一册里。
        </p>
      </div>
    </div>
  )
}

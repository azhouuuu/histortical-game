'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { ArrowRight, Home, RotateCcw } from 'lucide-react'
import {
  initialResources,
  resourcesMeta,
  type Character,
  type Dynasty,
  type GameEvent,
  type ResourceKey,
  type ResourceState,
} from '@/lib/game-data'
import type { Opponent } from '@/lib/duel'
import { RESOURCE_LABEL } from '@/lib/paths'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { Seal } from './seal'

type SoundPref = { muted: boolean; volume: number }

/**
 * 六维各自的意思。
 *
 * 败局页最该讲的不是「你输了」，而是「这一面到底是什么」——
 * 智力不是聪明程度，意志不是耐力条。玩家在这里学到的，
 * 是下一次看见这条意图时该不该挡。
 */
const collapseTone: Record<ResourceKey, { line: string; gloss: string }> = {
  zhi: {
    line: '算计不到，步步都慢半拍。',
    gloss:
      '智力不是聪明与否，是「看不看得穿」。这一步被人做局而你没有察觉，下一手的应对就只能跟着别人的节奏走 —— 谋略垮了，力气再大也使不到点上。',
  },
  zheng: {
    line: '朝堂上没人替你说话。',
    gloss:
      '政治是你在庙堂里的位置：谁肯附议、谁肯递话、谁肯在关键时刻沉默。这一维见底，你的主张就出不了这道门 —— 不是道理输了，是没有人替你把它说出来。',
  },
  wu: {
    line: '动手的时候，你压不住场。',
    gloss:
      '武力不只是能不能打，是「站在那儿有没有分量」。这一维垮下，谈判桌上对方不再看你一眼 —— 别人不必赢你，只要不再怕你。',
  },
  tong: {
    line: '号令出不了帐，队伍就散。',
    gloss:
      '统率是把一群人变成一支队伍的本事：粮道、赏罚、谁先上谁断后。这一维空了，人还在，令不行 —— 兵败往往败在出发之前。',
  },
  mei: {
    line: '没人愿意为你多走一步。',
    gloss:
      '魅力是别人替你多做的那一分：多等一夜、多走一程、多信一次。这一维见底，你说话仍然有人应，但没有人会为它冒险。',
  },
  yi: {
    line: '撑到最后一步，你松了手。',
    gloss:
      '意志不是硬扛，是「还知不知道自己为什么扛」。这一维垮掉，往往不是被打倒，而是自己先觉得不值得 —— 史书上很多败局，都是这么来的。',
  },
}

const ACTS = ['落', '因', '史'] as const

export function DefeatScreen({
  character,
  dynasty,
  event,
  opponent,
  resources,
  tally,
  hp,
  maxHp,
  vigor,
  maxVigor,
  broken,
  sound,
  onRetry,
  onMenu,
}: {
  character: Character
  dynasty: Dynasty
  event: GameEvent
  opponent: Opponent
  resources: ResourceState
  tally: { answered: number; taken: number; loss: number; cards: number }
  /** 这一局结束时对手还剩多少气力 */
  hp: number
  maxHp: number
  /** 你剩下的气力 —— 归零即失手 */
  vigor: number
  maxVigor: number
  /** 本局被磨穿的护甲维，按先后顺序 */
  broken: ResourceKey[]
  sound: SoundPref
  onRetry: () => void
  onMenu: () => void
}) {
  const [stage, setStage] = useState(0)

  /* 先破的那一层护甲 —— 失手不是某一维归零，而是它破了之后气力被扣光 */
  const collapsed = useMemo(() => {
    if (broken.length) return broken[0]
    const keys = resourcesMeta.map((m) => m.key)
    return keys.reduce((low, key) => (resources[key] < resources[low] ? key : low), keys[0])
  }, [broken, resources])

  const tone = collapseTone[collapsed]

  /* 他最常用哪一手：败局页的「下次怎么办」要从这里说 */
  const signature = useMemo(() => {
    const count = new Map<string, number>()
    for (const intent of opponent.intents) {
      if (intent.kind === '固守') continue
      count.set(intent.kind, (count.get(intent.kind) ?? 0) + 1)
    }
    let best: string = opponent.intents[0]?.kind ?? '冲阵'
    let max = -1
    for (const [kind, n] of count) {
      if (n > max) {
        max = n
        best = kind
      }
    }
    return best
  }, [opponent])

  const start = character.start ?? initialResources

  useEffect(() => {
    const id = setTimeout(() => playSound('loss', sound), 240)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const advance = () => {
    if (stage >= 2) return
    playSound('page', sound)
    setStage((n) => Math.min(2, n + 1))
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[oklch(0.068_0.006_48)] text-paper">
      {/* 一摊墨从底部长上来，把这一局按死 */}
      <InkSpill dim={stage > 0} />

      <header className="relative z-10 mx-auto flex w-full max-w-3xl items-start justify-between gap-3 px-5 pt-5 sm:px-8">
        <div>
          <p className="text-[9.5px] tracking-[0.4em] text-paper/45">{dynasty.fullName}</p>
          <p className="mt-1 font-display text-[13px] tracking-[0.16em] text-paper/70">
            {character.name}
            <span aria-hidden="true" className="mx-1.5 text-paper/20">
              ·
            </span>
            {event.name}
          </p>
        </div>

        <nav aria-label="败局幕次" className="flex items-center gap-2 pt-1">
          {ACTS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                playSound('page', sound)
                setStage(i)
              }}
              aria-current={stage === i ? 'step' : undefined}
              className={cn(
                'flex items-center gap-1 text-[9.5px] tracking-[0.16em] transition-opacity',
                stage === i ? 'text-primary/90' : 'text-paper/30 hover:text-paper/60',
              )}
            >
              <span
                className={cn(
                  'block h-[1.5px] rounded-full transition-all duration-500',
                  stage === i ? 'w-5 bg-primary' : 'w-2.5 bg-paper/25',
                )}
              />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-4 sm:px-8">
        <div
          key={stage}
          onClick={stage < 2 ? advance : undefined}
          className={cn('flex flex-1 flex-col justify-center', stage < 2 && 'cursor-pointer select-none')}
        >
          {stage === 0 && (
            <ActFall
              character={character}
              event={event}
              line={
                broken.length
                  ? `${RESOURCE_LABEL[collapsed]}先破，护甲一薄，刀就落在身上。`
                  : '护甲挡不住，气力也就尽了。'
              }
            />
          )}
          {stage === 1 && (
            <ActWhy
              collapsed={collapsed}
              tone={tone}
              resources={resources}
              start={start}
              tally={tally}
              hp={hp}
              maxHp={maxHp}
              vigor={vigor}
              maxVigor={maxVigor}
              opponent={opponent}
              signature={signature}
            />
          )}
          {stage === 2 && (
            <ActRecord event={event} collapsed={collapsed} tone={tone} opponent={opponent} />
          )}
        </div>

        {/* 这一局到此为止：只留两条路 */}
        <footer className="mt-4 border-t border-paper/12 pt-3 pb-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="group flex h-11 flex-1 items-center justify-center gap-2 rounded-sm border border-primary bg-primary text-[13px] tracking-[0.2em] text-primary-foreground shadow-[0_10px_28px_-12px_oklch(0.5_0.15_30/0.9)] transition-all hover:brightness-110 sm:flex-none sm:px-7"
            >
              <RotateCcw className="size-4 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              重 挑 此 则
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-sm border border-paper/22 text-[12px] tracking-[0.18em] text-paper/65 transition-colors hover:border-paper/45 hover:text-paper/90 sm:flex-none sm:px-6"
            >
              <Home className="size-4" aria-hidden="true" />
              返回主界面
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] tracking-[0.14em] text-paper/28">
            这一则未过，下一则不会开演 —— 重挑会把这一则开局的国力还给你。
          </p>
        </footer>
      </div>
    </main>
  )
}

/* ───────────── 第一幕 · 落 ───────────── */

function ActFall({
  character,
  event,
  line,
}: {
  character: Character
  event: GameEvent
  line: string
}) {
  const [stamped, setStamped] = useState(false)
  const chars = useMemo(() => Array.from('失 手'.replace(/\s/g, '')), [])

  useEffect(() => {
    const id = setTimeout(() => setStamped(true), 620)
    return () => clearTimeout(id)
  }, [])

  return (
    <section className="flex flex-col items-center text-center" aria-label="第一幕：落败">
      <p className="animate-ending-rise text-[10px] tracking-[0.44em] text-rust/70" style={{ animationDelay: '120ms' }}>
        {event.era}
        <span aria-hidden="true" className="mx-2 text-paper/20">
          ·
        </span>
        此 局 未 过
      </p>

      <h1 className="mt-5 flex items-baseline gap-1 font-display text-[clamp(56px,13vw,110px)] leading-none tracking-[0.08em] text-paper/92">
        {chars.map((char, i) => (
          <span
            key={i}
            className="animate-ending-word inline-block"
            style={{ animationDelay: `${240 + i * 160}ms` }}
          >
            {char}
          </span>
        ))}
      </h1>

      <div className={cn('mt-5', stamped && 'animate-stage-shake')}>
        <span
          className={cn(
            'inline-block -rotate-[6deg] [animation-fill-mode:both]',
            stamped ? 'animate-seal-stamp' : 'opacity-0',
          )}
        >
          <Seal text="败" className="size-14 bg-primary text-2xl text-primary-foreground outline-primary/25" />
        </span>
      </div>

      <p
        className="animate-ending-rise mt-7 max-w-[22em] font-display text-[20px] leading-[1.9] tracking-[0.06em] text-paper/88 sm:text-[25px]"
        style={{ animationDelay: '1120ms' }}
      >
        「{line}」
      </p>

      <p
        className="animate-ending-rise mt-3 text-[11px] tracking-[0.18em] text-paper/38"
        style={{ animationDelay: '1360ms' }}
      >
        {character.name} · {event.name} · 未能再往前一步
      </p>

      <p
        className="animate-prompt-breathe mt-8 flex items-center gap-2 text-[10px] tracking-[0.4em] text-paper/50"
        style={{ animationDelay: '1600ms' }}
      >
        轻 触 · 看 败 在 哪 里
        <ArrowRight className="size-3" aria-hidden="true" />
      </p>
    </section>
  )
}

/* ───────────── 第二幕 · 因 ───────────── */

function ActWhy({
  collapsed,
  tone,
  resources,
  start,
  tally,
  hp,
  maxHp,
  vigor,
  maxVigor,
  opponent,
  signature,
}: {
  collapsed: ResourceKey
  tone: { line: string; gloss: string }
  resources: ResourceState
  start: ResourceState
  tally: { answered: number; taken: number; loss: number; cards: number }
  hp: number
  maxHp: number
  vigor: number
  maxVigor: number
  opponent: Opponent
  signature: string
}) {
  const label = RESOURCE_LABEL[collapsed]
  const drop = start[collapsed] - resources[collapsed]

  const rows = [
    {
      title: `气力见底 ${vigor} / ${maxVigor}`,
      body: '气力就是你的命。他的招先落在国力上，护甲挡不住的那一部分，一点一点扣在气力里 —— 扣到零，这一则就走不下去了。',
    },
    {
      title: `${label}先被磨穿`,
      body: `${start[collapsed]} → ${Math.max(0, resources[collapsed])}，这一局净折 ${Math.max(0, drop)} 点。护甲越薄，同一个招透进气力的越多；这一维空了，他再打这里就是刀刀着肉。`,
    },
    {
      title: `硬吃 ${tally.taken} 手，只化了 ${tally.answered} 手`,
      body:
        tally.taken > tally.answered
          ? '他亮出来的意图大多原样落了下来。读得出来却挡不住，通常是因为手上没有对得上「破」字的牌。'
          : '化解的并不比他落下的少 —— 但你为了挡，出的牌只伤他一半，气力一直压不下去。',
    },
    {
      title: `他的气力还剩 ${hp} / ${maxHp}`,
      body: `溃败线在 ${opponent.breakAt}。差 ${Math.max(0, hp - opponent.breakAt)} 点就能让他退 —— 守与攻互斥，这个差值就是「你守得太久」的价钱。`,
    },
  ]

  return (
    <section className="max-w-2xl" aria-label="第二幕：败因">
      <p className="text-[10px] tracking-[0.42em] text-gold/70">败 因</p>

      <h2 className="mt-2.5 font-display text-[28px] leading-tight tracking-[0.04em] text-paper/92 sm:text-[35px]">
        {tone.line}
      </h2>

      <p className="mt-3 border-l border-rust/45 pl-3.5 text-[13.5px] leading-[2] text-paper/64">
        {tone.gloss}
      </p>

      <ol className="mt-6 space-y-4">
        {rows.map((row, i) => (
          <li
            key={row.title}
            className="animate-ending-rise flex gap-3"
            style={{ animationDelay: `${180 + i * 200}ms` }}
          >
            <span className="mt-px grid size-[22px] shrink-0 place-items-center rounded-[1px] border border-paper/20 font-display text-[11px] leading-none text-paper/55">
              {i + 1}
            </span>
            <div>
              <p className="font-display text-[16px] tracking-[0.08em] text-paper/90">{row.title}</p>
              <p className="mt-1 text-[12.5px] leading-[1.9] text-paper/54">{row.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <p
        className="animate-ending-rise mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-paper/12 pt-3 text-[12.5px] leading-[1.9] text-paper/58"
        style={{ animationDelay: '820ms' }}
      >
        <span className="text-rust/80">下次</span>
        他的弱点在
        <span className="font-display text-[13px] text-rust">{RESOURCE_LABEL[opponent.weak]}</span>
        ，惯用
        <span className="font-display text-[13px] text-gold/85">{signature}</span>
        —— 带两张能破「{signature}」的牌，把弱点那一维的损失留到最后再付。
      </p>

      <p
        className="animate-prompt-breathe mt-6 flex items-center gap-2 text-[10px] tracking-[0.4em] text-paper/45"
        style={{ animationDelay: '1000ms' }}
      >
        轻 触 · 看 史 书 怎 么 写
        <ArrowRight className="size-3" aria-hidden="true" />
      </p>
    </section>
  )
}

/* ───────────── 第三幕 · 史 ───────────── */

function ActRecord({
  event,
  collapsed,
  tone,
  opponent,
}: {
  event: GameEvent
  collapsed: ResourceKey
  tone: { line: string; gloss: string }
  opponent: Opponent
}) {
  return (
    <section className="relative" aria-label="第三幕：史笔">
      {/* 一页纸递上来：同一件事，史书上是怎么写的 */}
      <div className="paper-texture animate-ending-rise relative overflow-hidden rounded-[2px] border border-gold/45 px-5 py-5 text-ink shadow-[0_30px_70px_-30px_oklch(0_0_0/0.9)] sm:px-7 sm:py-6">
        <span aria-hidden="true" className="pointer-events-none absolute inset-[4px] rounded-[1px] border border-ink/12" />

        <div className="relative flex items-center gap-2.5">
          <span className="inline-block h-3 w-1 bg-primary" aria-hidden="true" />
          <p className="text-[10px] tracking-[0.4em] text-primary/85">史 书 上 这 一 局</p>
          <span className="h-px flex-1 bg-ink/12" aria-hidden="true" />
          <span className="text-[10px] tracking-[0.14em] text-ink/40">{event.era}</span>
        </div>

        <h2 className="relative mt-3 font-display text-[22px] leading-snug tracking-[0.04em] text-ink sm:text-[27px]">
          {event.history.choice}
        </h2>

        <p className="relative mt-2.5 text-[13.5px] leading-[2] text-ink/74">{event.history.result}</p>

        <div className="relative mt-3 border-l-2 border-primary/45 pl-3">
          <p className="text-[9.5px] tracking-[0.32em] text-ink/42">何 以 如 此</p>
          <p className="mt-1 text-[12.8px] leading-[1.95] text-ink/70">{event.history.analysis}</p>
        </div>

        <div className="relative mt-3.5 space-y-1 border-t border-ink/12 pt-2.5 text-[11px] leading-relaxed text-ink/52">
          <p className="flex flex-wrap items-center gap-x-2">
            <span className="text-rust">{RESOURCE_LABEL[collapsed]}见底</span>
            <span aria-hidden="true" className="text-ink/25">
              —
            </span>
            <span>{tone.line}</span>
          </p>
          <p>{opponent.name}这一局赢了，但他赢的是这一手，不是整段历史。</p>
        </div>
      </div>
    </section>
  )
}

/* ───────────── 墨 ───────────── */

function InkSpill({ dim }: { dim: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id={`${uid}-g`} cx="50%" cy="100%" r="70%">
            <stop offset="0%" stopColor="oklch(0.02 0 0)" stopOpacity="0.95" />
            <stop offset="55%" stopColor="oklch(0.05 0.008 45)" stopOpacity="0.7" />
            <stop offset="100%" stopColor="oklch(0.07 0.006 48)" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-f`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <ellipse
          cx="200"
          cy="260"
          rx="300"
          ry="150"
          fill={`url(#${uid}-g)`}
          filter={`url(#${uid}-f)`}
          className="animate-ink-wash transition-opacity duration-[1200ms]"
          style={{ opacity: dim ? 0.5 : 1 }}
        />
      </svg>
      {/* 顶上一道冷光，暗场才不至于死黑 */}
      <div className="absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_0%,oklch(0.4_0.04_60/0.18)_0%,transparent_62%)]" />
      <div className="absolute inset-0 shadow-[inset_0_0_180px_60px_oklch(0.02_0_0/0.8)]" />
    </div>
  )
}

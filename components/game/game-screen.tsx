'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Anchor, BookOpen, Check, ChevronRight, Lock, Sparkles, X } from 'lucide-react'
import { GameHud } from './game-hud'
import { CardFace } from './card-face'
import { EventScroll } from './event-scroll'
import { TurnEcho } from './turn-echo'
import { playSound } from '@/lib/audio'
import {
  gradeBonusText,
  gradeFactor,
  shuffle,
  type Grade,
  type PlayCard,
} from '@/lib/cards'
import {
  resourceLabel,
  type Character,
  type Choice,
  type Effects,
  type GameEvent,
  type ResourceKey,
  type ResourceState,
} from '@/lib/game-data'
import { domainToPath } from '@/lib/endings'
import { gateAll } from '@/lib/gate'
import { composeEcho, type Beat } from '@/lib/narrative'
import { cn } from '@/lib/utils'

const TOTAL_TURNS = 3
const HAND_SIZE = 5
const ENERGY_PER_TURN = 3

export type EventResult = {
  grade: Grade
  momentum: number
  goal: number
  played: PlayCard[]
  choice: Choice
  /** 三回合的回响 —— 这一局的史册底稿 */
  echoes: Beat[]
}

type GameScreenProps = {
  character: Character
  eventIndex: number
  event: GameEvent
  nextEventName?: string
  resources: ResourceState
  deck: PlayCard[]
  brightness: number
  showHints: boolean
  sound: { muted: boolean; volume: number }
  onApply: (effects: Effects) => void
  onRecord: (isHistorical: boolean) => void
  onContinue: (result: EventResult) => void
  onBack: () => void
  onSave: () => void
  onSettings: () => void
  onCodex: () => void
}

type Floater = { id: number; label: string; delta: number; accent?: boolean }

type Battle = {
  draw: PlayCard[]
  hand: PlayCard[]
  discard: PlayCard[]
  played: PlayCard[]
  energy: number
  turn: number
  momentum: number
  /** 本回合已打出的牌，用来编译这一回合的回响 */
  turnPlayed: PlayCard[]
}

function initBattle(deck: PlayCard[]): Battle {
  const pile = shuffle(deck)
  const hand = pile.splice(0, HAND_SIZE)
  return {
    draw: pile,
    hand,
    discard: [],
    played: [],
    energy: ENERGY_PER_TURN,
    turn: 1,
    momentum: 0,
    turnPlayed: [],
  }
}

function drawCards(state: Battle, count: number): Battle {
  let draw = [...state.draw]
  let discard = [...state.discard]
  const hand = [...state.hand]
  for (let i = 0; i < count; i += 1) {
    if (draw.length === 0) {
      if (discard.length === 0) break
      draw = shuffle(discard)
      discard = []
    }
    const card = draw.pop()
    if (card) hand.push(card)
  }
  return { ...state, draw, discard, hand }
}

function scaleEffects(effects: Effects, grade: Grade): Effects {
  const factor = gradeFactor(grade)
  const next: Effects = {}
  for (const [key, value] of Object.entries(effects) as [ResourceKey, number][]) {
    const f = value > 0 ? factor.gain : factor.loss
    const scaled = Math.round(value * f)
    next[key] = scaled === 0 ? (value > 0 ? 1 : -1) : scaled
  }
  return next
}

const goalOf = (difficulty: number) => 10 + difficulty
const pressureOf = (difficulty: number) => difficulty

function gradeOf(momentum: number, goal: number): Grade {
  if (momentum >= goal + 3) return '上策'
  if (momentum >= goal) return '中策'
  return '下策'
}

export function GameScreen({
  character,
  eventIndex,
  event,
  nextEventName,
  resources,
  deck,
  brightness,
  showHints,
  sound,
  onApply,
  onRecord,
  onContinue,
  onBack,
  onSave,
  onSettings,
  onCodex,
}: GameScreenProps) {
  const goal = goalOf(event.difficulty)
  const pressure = pressureOf(event.difficulty)
  const [battle, setBattle] = useState<Battle>(() => initBattle(deck))
  const [phase, setPhase] = useState<'play' | 'echo' | 'choice' | 'result'>('play')
  const [echo, setEcho] = useState<Beat | null>(null)
  const [echoes, setEchoes] = useState<Beat[]>([])
  const [selected, setSelected] = useState<Choice | null>(null)
  const [grade, setGrade] = useState<Grade>('中策')
  const [flash, setFlash] = useState(0)
  const [inkBurst, setInkBurst] = useState(0)
  const [floaters, setFloaters] = useState<Floater[]>([])
  const seq = useRef(0)

  useEffect(() => {
    if (floaters.length === 0) return
    const timer = setTimeout(() => setFloaters((prev) => prev.slice(1)), 1600)
    return () => clearTimeout(timer)
  }, [floaters])

  const pushFloaters = (items: { label: string; delta: number; accent?: boolean }[]) => {
    const added = items
      .filter((item) => item.delta !== 0)
      .map((item) => ({ ...item, id: (seq.current += 1) }))
    if (added.length) setFloaters((prev) => [...prev, ...added].slice(-5))
  }

  const play = (card: PlayCard) => {
    if (phase !== 'play' || battle.energy < card.cost) {
      if (phase === 'play') playSound('loss', sound)
      return
    }
    onApply(card.effects ?? {})
    setBattle((prev) => {
      let next: Battle = {
        ...prev,
        hand: prev.hand.filter((c) => c.id !== card.id),
        discard: [...prev.discard, card],
        played: [...prev.played, card],
        turnPlayed: [...prev.turnPlayed, card],
        energy: prev.energy - card.cost,
        momentum: prev.momentum + card.momentum,
      }
      if (card.draw) next = drawCards(next, card.draw)
      return next
    })
    pushFloaters([
      { label: '局势', delta: card.momentum, accent: true },
      ...(Object.entries(card.effects ?? {}) as [ResourceKey, number][]).map(([key, delta]) => ({
        label: resourceLabel(key),
        delta,
      })),
    ])
    playSound(card.rarity === 'epic' ? 'gain' : 'tap', sound)
  }

  const resolve = (momentum: number) => {
    const finalGrade = gradeOf(momentum, goal)
    setGrade(finalGrade)
    setPhase('choice')
    setFlash((n) => n + 1)
    setInkBurst((n) => n + 1)
    playSound(finalGrade === '下策' ? 'loss' : 'gain', sound)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(finalGrade === '下策' ? [10, 40, 14] : 26)
    }
  }

  /* 结束回合 → 先出「回响」，再进下一回合（或定局）。
     回响是打牌与剧情之间的转换器：你打了什么牌，这一页就写什么。 */
  const endTurn = () => {
    if (phase !== 'play') return
    /* 空转一回合不是「中立」。
       以前整回合一张牌不打，唯一的代价是局势不涨，等于安全跳过；
       现在朝野看着主上不发一言，人心与威望都要实打实地掉。 */
    if (battle.turnPlayed.length === 0) {
      onApply({ minxin: -2, weiwang: -2 })
      pushFloaters([
        { label: '民心', delta: -2 },
        { label: '威望', delta: -2 },
      ])
      playSound('loss', sound)
    }
    const beat: Beat = {
      ...composeEcho({
        turn: battle.turn,
        played: battle.turnPlayed,
        momentum: battle.momentum,
        goal,
        resources,
        previous: echoes,
      }),
      eventName: event.name,
    }
    setEcho(beat)
    setEchoes((prev) => [...prev, beat])
    setPhase('echo')
    playSound('page', sound)
  }

  const leaveEcho = () => {
    if (!echo) return
    setEcho(null)
    if (battle.turn >= TOTAL_TURNS) {
      resolve(battle.momentum)
      return
    }
    setPhase('play')
    setBattle((prev) => {
      const momentum = Math.max(0, prev.momentum - pressure)
      return drawCards(
        { ...prev, momentum, turn: prev.turn + 1, energy: ENERGY_PER_TURN, turnPlayed: [] },
        HAND_SIZE - prev.hand.length,
      )
    })
    pushFloaters([{ label: '变局', delta: -pressure, accent: true }])
  }

  const choose = (choice: Choice) => {
    if (selected) return
    const finalEffects = scaleEffects(choice.effects, grade)
    setSelected(choice)
    setPhase('result')
    setFlash((n) => n + 1)
    setInkBurst((n) => n + 1)
    onApply(finalEffects)
    onRecord(choice.isHistorical)
    pushFloaters(
      (Object.entries(finalEffects) as [ResourceKey, number][]).map(([key, delta]) => ({
        label: resourceLabel(key),
        delta,
      })),
    )
    playSound(choice.isHistorical ? 'gain' : 'loss', sound)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(choice.isHistorical ? 26 : [10, 40, 14])
    }
  }

  const finalEffects = selected ? scaleEffects(selected.effects, grade) : null
  const reachedGoal = battle.momentum >= goal

  return (
    <div
      className="relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper"
      style={{ filter: `brightness(${brightness / 100})` }}
    >
      <Scene event={event} resolved={phase !== 'play'} />

      {flash > 0 && (
        <span
          key={flash}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 animate-impact-flash bg-[radial-gradient(circle_at_50%_55%,oklch(0.96_0.06_80/0.85)_0%,oklch(0.96_0.06_80/0.2)_35%,transparent_70%)]"
        />
      )}

      {/* 定局 / 落子时荡开两圈水波 */}
      {inkBurst > 0 && (
        <span
          key={`ink-${inkBurst}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
        >
          <span className="animate-ink-ring absolute size-[46vmax] rounded-full border-[7px] border-paper/22 blur-[5px]" />
          <span
            className="animate-ink-ring absolute size-[28vmax] rounded-full border-[4px] border-gold/20 blur-[4px]"
            style={{ animationDelay: '70ms' }}
          />
        </span>
      )}

      {/* 回合回响：三张牌落定之后，先看朝野如何反应 */}
      {phase === 'echo' && echo && (
        <TurnEcho
          beat={echo}
          goal={goal}
          momentum={battle.momentum}
          isLast={battle.turn >= TOTAL_TURNS}
          onContinue={leaveEcho}
        />
      )}

      <div className="relative z-10 flex min-h-dvh flex-col">
        <GameHud
          character={character}
          eventIndex={eventIndex}
          total={character.events.length}
          resources={resources}
          onBack={onBack}
          onSave={onSave}
          onSettings={onSettings}
          onCodex={onCodex}
        />

        <main className="flex flex-1 flex-col px-3 pt-1 pb-6 sm:px-8 sm:pb-7">
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
            {/* 事件题跋 */}
            <EventScroll
              event={event}
              eventIndex={eventIndex}
              total={character.events.length}
              compact={phase !== 'play'}
            />

            <div
              className={cn('flex items-center px-1 sm:px-2', phase === 'play' ? 'flex-1' : 'h-4')}
              aria-hidden="true"
            >
              {phase === 'play' && (
                <span className="hidden items-center rounded-sm border border-gold/20 bg-ink/45 px-1.5 py-2.5 text-[10.5px] tracking-[0.4em] text-gold/80 backdrop-blur-sm [writing-mode:vertical-rl] sm:flex">
                  第{'一二三'[battle.turn - 1] ?? '一'}回合 · 推演局势
                </span>
              )}
            </div>

            <div className={cn(phase !== 'play' && 'mt-auto pt-2')}>
              {phase === 'play' && (
                <PlayStage
                  battle={battle}
                  goal={goal}
                  pressure={pressure}
                  onPlay={play}
                  onEndTurn={endTurn}
                  reachedGoal={reachedGoal}
                  showHints={showHints}
                />
              )}

              {phase === 'choice' && (
                <ChoiceDeck
                  event={event}
                  grade={grade}
                  bonusNote={gradeBonusText[grade]}
                  momentum={battle.momentum}
                  played={battle.played}
                  onChoose={choose}
                  showHints={showHints}
                />
              )}

              {phase === 'result' && selected && finalEffects && (
                <ResultSheet
                  event={event}
                  choice={selected}
                  effects={finalEffects}
                  grade={grade}
                  momentum={battle.momentum}
                  goal={goal}
                  played={battle.played}
                  nextEventName={nextEventName}
                  onContinue={() =>
                    onContinue({
                      grade,
                      momentum: battle.momentum,
                      goal,
                      played: battle.played,
                      choice: selected,
                      echoes,
                    })
                  }
                />
              )}
            </div>
          </div>
        </main>
      </div>

      <ul
        aria-live="polite"
        aria-label="局势与属性变化"
        className="pointer-events-none absolute top-40 right-4 z-40 flex flex-col items-end gap-1.5 sm:top-44 sm:right-10"
      >
        {floaters.map((f) => (
          <li
            key={f.id}
            className={cn(
              'animate-float-up flex items-center gap-2 rounded-[2px] border px-3 py-1.5 text-sm shadow-lg shadow-black/30 backdrop-blur-md',
              f.delta === 0
                ? 'border-gold/50 bg-ink/85 text-paper'
                : f.delta > 0
                  ? f.accent
                    ? 'border-gold bg-ink/85 text-gold'
                    : 'border-gold/60 bg-ink/80 text-gold'
                  : 'border-rust/60 bg-ink/80 text-rust',
            )}
          >
            <span className="tracking-widest">{f.label}</span>
            {f.delta !== 0 && (
              <span className="font-display text-xl leading-none tabular-nums">
                {f.delta > 0 ? `+${f.delta}` : `−${Math.abs(f.delta)}`}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ───────────── 出牌阶段 ───────────── */

function PlayStage({
  battle,
  goal,
  pressure,
  onPlay,
  onEndTurn,
  reachedGoal,
  showHints,
}: {
  battle: Battle
  goal: number
  pressure: number
  onPlay: (card: PlayCard) => void
  onEndTurn: () => void
  reachedGoal: boolean
  showHints: boolean
}) {
  const barMax = goal + 6
  const lastTurn = battle.turn >= TOTAL_TURNS
  const [pulse, setPulse] = useState(0)
  const lastMomentum = useRef(battle.momentum)
  const [flying, setFlying] = useState<{
    card: PlayCard
    rect: { left: number; top: number; width: number; height: number }
  } | null>(null)
  const flyTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    if (battle.momentum === lastMomentum.current) return
    lastMomentum.current = battle.momentum
    setPulse((n) => n + 1)
  }, [battle.momentum])

  useEffect(() => () => clearTimeout(flyTimer.current), [])

  /* 打出的牌先飞向局面条，再消失 —— 让「出牌」有出手的实感 */
  const handlePlay = (card: PlayCard, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    setFlying({
      card,
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
    })
    onPlay(card)
    clearTimeout(flyTimer.current)
    flyTimer.current = setTimeout(() => setFlying(null), 470)
  }

  return (
    <div className="animate-in fade-in duration-500">
      {/* 局面条 */}
      <section
        aria-label="局面"
        className="rounded-sm border border-gold/25 bg-ink/55 px-3.5 py-2 backdrop-blur-md sm:px-4 sm:py-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] tracking-[0.28em]">
          <span className="text-gold">局 面 · 目 标 {goal}</span>
          <span className="text-paper/50">
            第 {battle.turn} / {TOTAL_TURNS} 回合 · 每回合倾覆 −{pressure}
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          <div className="relative flex-1">
            <div className="relative h-2.5 overflow-hidden rounded-full bg-paper/12 ring-1 ring-inset ring-paper/10">
              <div
                className={cn(
                  'absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out',
                  reachedGoal
                    ? 'bg-[linear-gradient(90deg,oklch(0.62_0.14_40),oklch(0.82_0.12_82))]'
                    : 'bg-[linear-gradient(90deg,oklch(0.5_0.13_32),oklch(0.68_0.1_58))]',
                )}
                style={{ width: `${Math.min(100, (battle.momentum / barMax) * 100)}%` }}
              />
              {pulse > 0 && (
                <span
                  key={pulse}
                  aria-hidden="true"
                  className="animate-bar-pulse pointer-events-none absolute inset-0 rounded-full bg-gold/35"
                />
              )}
            </div>
            <span
              aria-hidden="true"
              className="absolute -top-1 -bottom-1 w-[2px] bg-paper/75"
              style={{ left: `${(goal / barMax) * 100}%` }}
            />
            <span
              aria-hidden="true"
              className="absolute -top-1 -bottom-1 w-[2px] bg-gold shadow-[0_0_6px_oklch(0.74_0.09_80/0.8)]"
              style={{ left: `${((goal + 3) / barMax) * 100}%` }}
            />
          </div>
          <span className="flex shrink-0 items-baseline gap-0.5 font-display text-xl leading-none text-gold tabular-nums">
            {battle.momentum}
            <span className="text-[11px] text-paper/40">/{goal}</span>
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] leading-relaxed text-paper/50">
          <span>
            {battle.energy === 0
              ? '心力已尽 · 结束回合重抽手牌'
              : reachedGoal
                ? '已过白线（目标），再推进可争金线「上策」'
                : '出牌把局势推过白线；每回合结束会倾覆'}
          </span>
          {showHints && (
            <span className="ml-auto hidden items-center gap-1 text-gold/60 sm:flex">
              <Anchor className="size-3" aria-hidden="true" />
              出牌定政风，抉择定国势，合成史评
            </span>
          )}
        </div>
      </section>

      {/* 心力 / 牌堆 / 回合 */}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] tracking-[0.3em] text-paper/45">心 力</span>
          <span className="flex items-center gap-1" aria-label={`剩余心力 ${battle.energy}`}>
            {Array.from({ length: ENERGY_PER_TURN }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'size-2.5 rotate-45 rounded-[1px] transition-all duration-300',
                  i < battle.energy
                    ? 'bg-gold shadow-[0_0_8px_oklch(0.74_0.09_80/0.7)]'
                    : 'border border-paper/25 bg-transparent',
                )}
              />
            ))}
          </span>
          <span className="font-display text-sm text-paper/70 tabular-nums">{battle.energy}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 text-[10px] tracking-widest text-paper/40 sm:flex">
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-2.5 rounded-[1px] border border-gold/40 bg-ink/60" />
              抽 {battle.draw.length}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-2.5 rounded-[1px] border border-paper/25 bg-ink/40" />
              弃 {battle.discard.length}
            </span>
          </span>
          <button
            type="button"
            onClick={onEndTurn}
            className={cn(
              'group flex h-9 items-center gap-1.5 rounded-sm border px-3.5 text-xs tracking-[0.2em] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
              lastTurn
                ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:brightness-110'
                : 'border-gold/50 bg-ink/50 text-gold hover:border-gold hover:bg-gold/15',
            )}
          >
            {lastTurn ? '收 束 定 局' : '结 束 回 合'}
            <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 手牌 */}
      <ul
        aria-label="手牌"
        className="mt-2 -mx-3 flex snap-x snap-mandatory items-end gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:justify-center sm:gap-2.5 sm:overflow-visible sm:px-0"
      >
        {battle.hand.map((card) => {
          const affordable = battle.energy >= card.cost
          return (
            <li key={card.id} className="shrink-0 snap-start">
              <button
                type="button"
                onClick={(e) => handlePlay(card, e.currentTarget)}
                disabled={!affordable}
                aria-label={`${card.name}，消耗 ${card.cost} 心力，局势 +${card.momentum}。${card.text}`}
                title={`${card.text}\n${card.lore}`}
                className={cn(
                  'group relative block h-[158px] w-[104px] origin-bottom rounded-[3px] text-left transition-all duration-200 ease-out sm:h-[200px] sm:w-[154px]',
                  affordable
                    ? 'hover:-translate-y-3 hover:scale-[1.03] focus-visible:-translate-y-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'
                    : 'cursor-not-allowed opacity-60',
                )}
              >
                <CardFace card={card} dimmed={!affordable} />
                {affordable && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[3px] ring-0 ring-gold/0 transition-all group-hover:ring-2 group-hover:ring-gold/60"
                  />
                )}
              </button>
            </li>
          )
        })}
        {battle.hand.length === 0 && (
          <li className="flex h-[158px] flex-1 items-center justify-center text-xs tracking-widest text-paper/40 sm:h-[200px]">
            手中无牌 · 结束回合
          </li>
        )}
      </ul>

      {flying && (
        <span
          aria-hidden="true"
          className="pointer-events-none fixed z-50"
          style={{
            left: flying.rect.left,
            top: flying.rect.top,
            width: flying.rect.width,
            height: flying.rect.height,
          }}
        >
          <span className="animate-card-fly block h-full w-full">
            <CardFace card={flying.card} />
          </span>
        </span>
      )}
    </div>
  )
}

/* ───────────── 背景 ───────────── */

function Scene({ event, resolved }: { event: GameEvent; resolved: boolean }) {
  const scene = event.scene
  const rootRef = useRef<HTMLDivElement>(null)

  /* 画面轻微跟随指针，让静态插图有纵深；触屏与减少动效时不动 */
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(pointer: coarse)').matches) return

    let raf = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5
        const y = e.clientY / window.innerHeight - 0.5
        el.style.setProperty('--px', `${(x * -18).toFixed(2)}px`)
        el.style.setProperty('--py', `${(y * -13).toFixed(2)}px`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div
      ref={rootRef}
      className="absolute -inset-5 overflow-hidden"
      style={{ transform: 'translate3d(var(--px, 0px), var(--py, 0px), 0)' }}
      aria-hidden="true"
    >
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-[1400ms] ease-out',
          resolved ? 'opacity-0' : 'opacity-100',
        )}
      >
        <Image
          src={scene.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className={cn('scene-drift object-cover', scene.flip && 'scale-x-[-1]')}
          style={{ objectPosition: scene.position, filter: scene.filter }}
        />
        <div className="absolute inset-0" style={{ backgroundImage: scene.veil }} />
      </div>

      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-[1400ms] ease-out',
          resolved ? 'opacity-100' : 'opacity-0',
        )}
      >
        <Image
          src={scene.image}
          alt=""
          fill
          sizes="100vw"
          className={cn('object-cover', scene.flip && 'scale-x-[-1]')}
          style={{ objectPosition: scene.position, filter: scene.afterFilter }}
        />
        <div className="absolute inset-0" style={{ backgroundImage: scene.afterVeil }} />
      </div>

      <div className="fog-sweep absolute inset-x-[-10%] bottom-0 h-2/3 bg-[radial-gradient(ellipse_at_50%_100%,oklch(0.95_0.02_80/0.1)_0%,transparent_68%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(to_top,oklch(0.11_0.01_50/0.9)_0%,oklch(0.11_0.01_50/0.62)_40%,oklch(0.11_0.01_50/0.18)_72%,transparent_100%)]" />
      <div className="absolute inset-0 shadow-[inset_0_0_160px_70px_oklch(0.1_0_0/0.72)]" />
    </div>
  )
}

/* ───────────── 抉择 ───────────── */

function ChoiceDeck({
  event,
  grade,
  bonusNote,
  showHints,
  momentum,
  played,
  onChoose,
}: {
  event: GameEvent
  grade: Grade
  bonusNote: string
  showHints: boolean
  momentum: number
  played: PlayCard[]
  onChoose: (choice: Choice) => void
}) {
  const gates = gateAll(event, momentum, played)
  const openCount = gates.filter((g) => !g.gate.locked).length
  const anchor = gates.find((g) => g.choice.isHistorical)

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-700">
      <div className="flex flex-wrap items-center gap-2.5 text-[11px] tracking-[0.4em] text-gold">
        <span className="h-px w-6 bg-gold/50" aria-hidden="true" />
        请 作 出 抉 择
        <span
          className={cn(
            'ml-auto animate-seal-stamp rounded-[2px] border px-2 py-0.5 text-[10px] tracking-[0.2em]',
            grade === '上策'
              ? 'border-gold bg-gold/15 text-gold'
              : grade === '中策'
                ? 'border-paper/30 bg-paper/5 text-paper/70'
                : 'border-rust/60 bg-rust/10 text-rust',
          )}
        >
          史笔 · {grade}
        </span>
      </div>
      <p className="mt-1 text-[10.5px] tracking-widest text-paper/40">
        本局结算：{bonusNote} · 可落笔者 {openCount}/{gates.length}
        {anchor?.gate.locked ? ` · 最要紧的一步还差 ${anchor.gate.need - anchor.gate.have} 分局势` : ''}
      </p>

      <ul className="mt-2.5 grid gap-2 sm:grid-cols-3 sm:gap-2.5">
        {gates.map(({ choice, gate }, index) => (
          <li
            key={choice.id}
            className="animate-card-deal flex"
            style={{ animationDelay: `${index * 90}ms` }}
          >
            {gate.locked ? (
              <div
                className="relative flex w-full flex-col gap-1.5 overflow-hidden rounded-sm border border-dashed border-paper/12 bg-ink/35 p-3.5 backdrop-blur-sm"
                aria-disabled="true"
              >
                {/* 封条：一条墨痕压住标题，意思是这一步此刻不在你手里 */}
                <span className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-paper/15 font-display text-sm leading-none text-paper/25">
                    {'甲乙丙丁'[index]}
                  </span>
                  <span className="text-[15px] leading-snug font-semibold text-paper/25 select-none">
                    {choice.title}
                  </span>
                </span>
                <span className="line-clamp-2 text-[12px] leading-relaxed text-paper/20 select-none">
                  {choice.detail}
                </span>
                <span className="mt-auto flex items-center gap-1.5 pt-1 text-[10px] leading-relaxed text-rust/65">
                  <Lock className="size-3 shrink-0" aria-hidden="true" />
                  {gate.note}
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,oklch(0.2_0.01_40/0.28)_0px,oklch(0.2_0.01_40/0.28)_1px,transparent_1px,transparent_7px)]"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onChoose(choice)}
                className="group relative flex w-full flex-col gap-1.5 rounded-sm border border-gold/35 bg-ink/70 p-3.5 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:bg-ink/80 hover:shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)] focus-visible:-translate-y-1 focus-visible:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 rounded-[2px] border border-transparent transition-colors group-hover:border-gold/20"
                />
                <span className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-gold/50 font-display text-sm leading-none text-gold transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
                    {'甲乙丙丁'[index]}
                  </span>
                  <span className="text-[15px] leading-snug font-semibold text-paper transition-colors group-hover:text-gold">
                    {choice.title}
                  </span>
                </span>
                <span className="line-clamp-2 text-[12px] leading-relaxed text-paper/65">{choice.detail}</span>
                <span className="mt-auto flex flex-wrap gap-1 pt-1">
                  {(Object.entries(choice.effects) as [ResourceKey, number][]).map(([key, delta]) => (
                    <span
                      key={key}
                      className={cn(
                        'rounded-[2px] border px-1.5 py-0.5 text-[10.5px] tabular-nums',
                        delta > 0
                          ? 'border-gold/50 bg-gold/10 text-gold'
                          : 'border-rust/50 bg-rust/10 text-rust',
                      )}
                    >
                      {resourceLabel(key)} {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
                    </span>
                  ))}
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>

      {showHints && (
        <p className="mt-2 flex items-start gap-2 rounded-sm border border-paper/15 bg-ink/50 px-3 py-1.5 text-[10.5px] leading-relaxed text-paper/60 backdrop-blur-sm">
          <Anchor className="mt-0.5 size-3 shrink-0 text-gold" aria-hidden="true" />
          史实提示：本则为「历史锚点」，结局不可改变，你的选择影响过程与评价。
        </p>
      )}
    </div>
  )
}

/* ───────────── 结算 ───────────── */

function ResultSheet({
  event,
  choice,
  effects,
  grade,
  momentum,
  goal,
  played,
  nextEventName,
  onContinue,
}: {
  event: GameEvent
  choice: Choice
  effects: Effects
  grade: Grade
  momentum: number
  goal: number
  played: PlayCard[]
  nextEventName?: string
  onContinue: () => void
}) {
  /* 本局打出的牌把国势推向哪一路 —— 让出牌和结局之间有可见的因果 */
  const tally = played.reduce<Record<string, number>>((acc, card) => {
    const path = domainToPath[card.domain]
    acc[path] = (acc[path] ?? 0) + 1
    return acc
  }, {})
  const mainPath = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0]

  return (
    <div className="animate-in fade-in slide-in-from-bottom-6 duration-500">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span
          className={cn(
            'animate-seal-stamp flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs tracking-[0.2em]',
            choice.isHistorical
              ? 'bg-gold text-ink shadow-[0_0_24px_-4px_oklch(0.74_0.09_80/0.8)]'
              : 'bg-primary text-primary-foreground shadow-[0_0_24px_-4px_oklch(0.5_0.15_30/0.8)]',
          )}
        >
          {choice.isHistorical ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
          {choice.isHistorical ? '与史相合' : '与史相异'}
        </span>
        <span
          className={cn(
            'flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[10.5px] tracking-[0.15em]',
            grade === '上策'
              ? 'border-gold/60 bg-gold/10 text-gold'
              : grade === '中策'
                ? 'border-paper/25 text-paper/65'
                : 'border-rust/50 bg-rust/10 text-rust',
          )}
        >
          <Sparkles className="size-3" aria-hidden="true" />
          史笔 {grade} · 局势 {momentum}/{goal}
        </span>
        <p className="text-[11px] tracking-[0.15em] text-paper/45">{choice.aftermath}</p>
        {played.length === 0 && (
          <span className="flex items-center gap-1 rounded-[2px] border border-rust/50 bg-rust/10 px-2 py-0.5 text-[10.5px] tracking-[0.15em] text-rust">
            <Lock className="size-3" aria-hidden="true" />
            本局未出一策
          </span>
        )}
      </div>

      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        <div className="rounded-sm border border-gold/30 bg-ink/70 p-3 backdrop-blur-md">
          <p className="font-display text-base text-gold">你的抉择</p>
          <p className="mt-0.5 text-xs font-semibold text-paper">{choice.title}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-paper/70">{choice.outcome}</p>
        </div>
        <div className="paper-texture rounded-sm border border-gold/60 p-3 text-ink">
          <p className="font-display text-base text-primary">真实历史</p>
          <p className="mt-0.5 text-xs font-semibold">{event.history.choice}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-ink/75">{event.history.result}</p>
        </div>
      </div>

      <div className="mt-2 rounded-sm border border-gold/25 bg-ink/60 p-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] tracking-[0.35em] text-gold">史 鉴 解 析</p>
          <p className="text-[10px] text-paper/40">
            本局出牌 {played.length} 张
            {mainPath ? ` · 国势推向「${mainPath}」` : ''} · {played.map((c) => c.name).slice(0, 4).join('、')}
          </p>
        </div>
        <p className="mt-1 text-[11.5px] leading-[1.8] text-paper/75">{event.history.analysis}</p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="本次结算">
          {(Object.entries(effects) as [ResourceKey, number][]).map(([key, delta]) => (
            <li
              key={key}
              className={cn(
                'flex items-baseline gap-1 rounded-[2px] border px-2 py-0.5 text-[10.5px]',
                delta > 0 ? 'border-gold/45 bg-gold/10 text-gold' : 'border-rust/45 bg-rust/10 text-rust',
              )}
            >
              <span className="tracking-widest">{resourceLabel(key)}</span>
              <span className="font-display text-sm leading-none tabular-nums">
                {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onContinue}
          className="group flex h-10 shrink-0 items-center gap-2 rounded-sm border border-primary bg-primary px-5 text-sm tracking-[0.15em] text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <BookOpen className="size-4 shrink-0" aria-hidden="true" />
          <span className="max-w-[12rem] truncate">
            {nextEventName ? `收录 · 续演「${nextEventName}」` : '收录记忆卡'}
          </span>
          <ChevronRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

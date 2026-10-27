'use client'

import Image from 'next/image'
import { useEffect, useId, useRef, useState } from 'react'
import {
  Brain,
  Check,
  ChevronRight,
  Flag,
  Flame,
  Heart,
  MessageSquare,
  Shield,
  Sparkles,
  Swords,
  Users,
  Wheat,
} from 'lucide-react'
import { GameHud } from './game-hud'
import { CardFace } from './card-face'
import { CardPeek } from './card-peek'
import { Seal } from './seal'
import { playSound } from '@/lib/audio'
import type { PlayCard } from '@/lib/cards'
import {
  classVigor,
  estateLabel,
  resourceLabel,
  resourcesMeta,
  type Character,
  type Choice,
  type Effects,
  type EstateKey,
  type EstateState,
  type GameEvent,
  type ResourceKey,
  type ResourceState,
} from '@/lib/game-data'
import {
  ENERGY_PER_TURN,
  counterOf,
  endTurn as resolveTurn,
  emptyTally,
  intentHit,
  playCard as commitCard,
  startDuel,
  type DuelEvent,
  type DuelPhase,
  type DuelState,
  type IntentKind,
  type Opponent,
} from '@/lib/duel'
import { turnsOf } from '@/lib/opponents'
import { composeEcho, type Beat } from '@/lib/narrative'
import { RESOURCE_LABEL } from '@/lib/paths'
import { cn } from '@/lib/utils'

export type EventResult = {
  /** 胜 / 失手 / 未竟 */
  phase: DuelPhase
  /** 打完之后对手还剩多少气力 */
  hp: number
  maxHp: number
  /** 打完这一局你还剩多少气力 —— 归零即失手 */
  vigor: number
  maxVigor: number
  /** 本局被磨穿的护甲维 */
  broken: ResourceKey[]
  /** 化解了几条意图 */
  answered: number
  /** 硬吃了几条 */
  taken: number
  /** 硬吃折掉多少国力 */
  loss: number
  played: PlayCard[]
  echoes: Beat[]
  /** 这一则对应的史实落笔 —— 只作对照，不再参与结算 */
  choice: Choice
}

type GameScreenProps = {
  character: Character
  eventIndex: number
  event: GameEvent
  nextEventName?: string
  resources: ResourceState
  /** 身外之物：帝王有国库与民心，诗人有诗名 */
  estate?: EstateState
  deck: PlayCard[]
  opponent: Opponent
  brightness: number
  showHints: boolean
  sound: { muted: boolean; volume: number }
  /** 第一局：手牌三张、每回合一条意图、气力加厚，配三步引导 */
  tutorial?: boolean
  onApply: (effects: Effects) => void
  onRecord: (won: boolean) => void
  onContinue: (result: EventResult) => void
  onBack: () => void
  onSave: () => void
  onSettings: () => void
  onCodex: () => void
}

type Floater = { id: number; label: string; delta: number; accent?: boolean; good?: boolean }

/** 八类意图各自的图形。读图标比读两个字快 */
const intentIcon: Record<IntentKind, typeof Swords> = {
  冲阵: Swords,
  压阵: Flag,
  断粮: Wheat,
  进谗: MessageSquare,
  结党: Users,
  煽动: Flame,
  攻心: Brain,
  固守: Shield,
}

function diffEffects(before: ResourceState, after: ResourceState): Effects {
  const out: Effects = {}
  for (const { key } of resourcesMeta) {
    const delta = after[key] - before[key]
    if (delta !== 0) out[key] = delta
  }
  return out
}

/** 他最常用哪一手 —— 写在名字旁边，对手才有「性情」 */
function signatureOf(opponent: Opponent): IntentKind {
  const count = new Map<IntentKind, number>()
  for (const intent of opponent.intents) {
    if (intent.kind === '固守') continue
    count.set(intent.kind, (count.get(intent.kind) ?? 0) + 1)
  }
  let best: IntentKind = opponent.intents[0]?.kind ?? '冲阵'
  let max = -1
  for (const [kind, n] of count) {
    if (n > max) {
      max = n
      best = kind
    }
  }
  return best
}

export function GameScreen({
  character,
  eventIndex,
  event,
  nextEventName,
  resources,
  estate,
  deck,
  opponent,
  brightness,
  showHints,
  sound,
  tutorial = false,
  onApply,
  onRecord,
  onContinue,
  onBack,
  onSave,
  onSettings,
  onCodex,
}: GameScreenProps) {
  const turns = turnsOf(event.difficulty)
  /** 你的气力上限：按门类定，帝王武将扛得住，文臣文人本钱在别处。
      教学局给一倍半 —— 第一局不该死在算账上 */
  const vigor = Math.round(classVigor[character.className] * (tutorial ? 1.6 : 1))
  const [duel, setDuel] = useState<DuelState>(() => startDuel(opponent, deck, vigor, tutorial))
  const [phase, setPhase] = useState<'play' | 'result'>('play')
  /** 结束本回合之后，他出的招与落点 —— 播完才收场 */
  const [report, setReport] = useState<{ events: DuelEvent[]; phase: DuelPhase } | null>(null)
  /** 开战说明：第一则自动弹一次，之后从右上角的问号再打开 */
  const [guide, setGuide] = useState(eventIndex === 0)
  const [echoes, setEchoes] = useState<Beat[]>([])
  const [tally, setTally] = useState(emptyTally)
  /** duel.played 每回合会清空，结算要看的是全程 */
  const [playedAll, setPlayedAll] = useState<PlayCard[]>([])
  const [flash, setFlash] = useState(0)
  const [shake, setShake] = useState(0)
  const [floaters, setFloaters] = useState<Floater[]>([])
  const seq = useRef(0)

  /* ── 教学：三步 ──
     第一局不解释规则，只推着人做三个动作：读他这一手、用破牌接住、结束回合看结果。
     做完这三步，剩下的（护甲怎么磨、气力怎么漏）在战报里自然会看懂。 */
  const [tip, setTip] = useState(tutorial ? 0 : -1)
  useEffect(() => {
    if (tip === 1 && duel.played.length > 0) setTip(2)
  }, [duel.played.length, tip])

  useEffect(() => {
    if (floaters.length === 0) return
    const timer = setTimeout(() => setFloaters((prev) => prev.slice(1)), 1500)
    return () => clearTimeout(timer)
  }, [floaters])

  const pushFloater = (items: Omit<Floater, 'id'>[]) => {
    const added = items.map((item) => ({ ...item, id: (seq.current += 1) }))
    if (added.length) setFloaters((prev) => [...prev, ...added].slice(-5))
  }

  /* 分出胜负就自动收场，不让玩家在结算之后继续空打。
     他出招的战报还开着时先等一等 —— 先看清这一手怎么落的，再收场 */
  useEffect(() => {
    if (phase !== 'play' || report) return
    if (duel.phase !== 'won' && duel.phase !== 'lost' && duel.phase !== 'drawn') return
    const timer = setTimeout(() => setPhase('result'), 880)
    return () => clearTimeout(timer)
  }, [duel.phase, phase, report])

  const play = (card: PlayCard) => {
    if (phase !== 'play' || duel.energy < card.cost) {
      if (phase === 'play') playSound('loss', sound)
      return
    }
    const result = commitCard(duel, card)
    if (!result) return
    const { state, outcome } = result
    setDuel(state)
    setPlayedAll((prev) => [...prev, card])
    setTally((prev) => ({
      ...prev,
      cards: prev.cards + 1,
      damage: prev.damage + outcome.damage,
      answered: prev.answered + (outcome.countered ? 1 : 0),
    }))

    /* 牌上的国力增益是真的：打出即落地，缺的那一维靠它补回来 */
    const gains = card.effects ?? {}
    const tokens = resourcesMeta.filter(({ key }) => typeof gains[key] === 'number')
    const grant: Effects = {}
    for (const { key } of tokens) grant[key] = gains[key]
    if (tokens.length) {
      onApply(grant)
      pushFloater(
        tokens.map(({ key, label }) => {
          const delta = gains[key] ?? 0
          return { label, delta, good: delta > 0 }
        }),
      )
    }

    if (outcome.countered) {
      /* 化解这一下要看得见：他的招被你按住了 */
      pushFloater([
        { label: `化解·${outcome.countered.kind}`, delta: 0, accent: true },
        { label: '气力', delta: -outcome.damage, good: true },
      ])
      setFlash((n) => n + 1)
      playSound('gain', sound)
    } else {
      pushFloater([{ label: '气力', delta: -outcome.damage, good: true }])
      playSound(card.rarity === 'epic' ? 'gain' : 'tap', sound)
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(outcome.countered ? 18 : 10)
    }
  }

  /* 结束回合：没被化解的意图全部落地，先扣护甲，漏下去的扣气力 */
  const finishTurn = () => {
    if (phase !== 'play' || duel.phase !== 'play') return
    setTip(-1)
    const before = resources
    const next = resolveTurn(duel, resources, opponent, turns)
    setDuel(next.state)

    const cost = diffEffects(before, next.resources)
    if (Object.keys(cost).length) onApply(cost)

    const hits = next.events.filter((e) => e.type === 'hit') as Extract<
      typeof next.events[number],
      { type: 'hit' }
    >[]
    const saved = next.events.filter((e) => e.type === 'saved').length
    setTally((prev) => ({
      ...prev,
      taken: prev.taken + hits.length,
      loss: prev.loss + hits.reduce((sum, h) => sum + h.damage, 0),
    }))

    if (hits.length) {
      setShake((n) => n + 1)
      playSound('loss', sound)
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.([8, 30, 12])
    } else if (saved > 0) {
      playSound('confirm', sound)
    }

    /* 他出的招逐条摊开：挡下多少、透进来多少、气力掉了几点 */
    if (next.events.length) setReport({ events: next.events, phase: next.phase })

    if (next.phase !== 'play') {
      /* 结局由 duel.phase 的 effect 统一收场，这里只把 tally 记全 */
      return
    }

    /* 他的反应记进本纪，但不打断牌桌。
       四回合里弹三次全屏叙事，对局就散了 —— 这些回响留给结局页的本纪。 */
    const beat: Beat = {
      ...composeEcho({
        turn: duel.turn,
        played: duel.played,
        momentum: next.state.maxHp - next.state.hp,
        goal: Math.max(1, next.state.maxHp - next.state.breakAt),
        resources: next.resources,
        previous: echoes,
      }),
      eventName: event.name,
    }
    setEchoes((prev) => [...prev, beat])
  }

  const finish = () => {
    const historical = event.choices.find((c) => c.isHistorical) ?? event.choices[0]
    onRecord(duel.phase === 'won')
    onContinue({
      phase: duel.phase,
      hp: duel.hp,
      maxHp: duel.maxHp,
      vigor: duel.vigor,
      maxVigor: duel.maxVigor,
      broken: duel.broken,
      answered: tally.answered,
      taken: tally.taken,
      loss: tally.loss,
      played: playedAll,
      echoes,
      choice: historical,
    })
  }

  const lastTurn = duel.turn >= turns
  const pressed = Math.max(0, duel.maxHp - duel.hp)
  const need = Math.max(1, duel.maxHp - duel.breakAt)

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
          className="pointer-events-none absolute inset-0 z-30 animate-impact-flash bg-[radial-gradient(circle_at_50%_45%,oklch(0.96_0.06_80/0.7)_0%,oklch(0.96_0.06_80/0.16)_35%,transparent_70%)]"
        />
      )}

      <div className="relative z-10 flex min-h-dvh flex-col">
        <GameHud
          character={character}
          eventIndex={eventIndex}
          total={character.events.length}
          resources={resources}
          hideResources
          onBack={onBack}
          onSave={onSave}
          onSettings={onSettings}
          onCodex={onCodex}
          onHelp={() => setGuide(true)}
        />

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pt-1 pb-4 sm:px-8 sm:pb-6">
          <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col">
            {phase === 'play' ? (
              <div className="flex shrink-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 px-1 pb-2">
                <span className="font-display text-[16px] leading-none tracking-[0.02em] text-gold/90">
                  {event.name}
                </span>
                <span className="text-[10px] tracking-[0.2em] text-paper/40">{event.era}</span>
                <span className="ml-auto text-[10px] tracking-[0.18em] text-paper/30">
                  第 {eventIndex + 1} / {character.events.length} 则
                </span>
              </div>
            ) : null}

            {phase === 'play' && (
              <div
                key={shake}
                className={cn(
                  'flex flex-1 flex-col justify-between gap-1.5',
                  shake > 0 && 'animate-hit-shake',
                )}
              >
                {/* 上半场：他 */}
                <OpponentStage
                  duel={duel}
                  opponent={opponent}
                  need={need}
                  pressed={pressed}
                />

                <BattleDivider name={character.name} />

                {/* 他这一回合要出的招：就一行，只留图标、招名、落点与伤害 */}
                <div
                  className={cn(
                    'rounded-[3px] transition-shadow duration-500',
                    tip === 0 && 'ring-2 ring-gold/55 ring-offset-2 ring-offset-ink',
                  )}
                >
                  <IntentRow duel={duel} opponent={opponent} />
                </div>

                {/* 下半场：你 —— 立绘、气力、心力在左手边，四维护甲在手牌上方 */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-3">
                  <PlayerCard character={character} duel={duel} turns={turns} />

                  <div className="flex min-w-0 flex-1 flex-col">
                    <ArmorRow resources={resources} weak={opponent.weak} />
                    {estate && Object.keys(estate).length > 0 && <EstateRow estate={estate} />}

                    <div className="mb-1 mt-1.5 flex items-center justify-between gap-2">
                      <span className="hidden items-center gap-2 text-[10px] tracking-[0.14em] text-paper/35 md:flex">
                        <span className="flex items-center gap-1">
                          <span className="inline-block h-3 w-2.5 rounded-[1px] border border-gold/40 bg-ink/60" />
                          抽 {duel.draw.length}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="inline-block h-3 w-2.5 rounded-[1px] border border-paper/25 bg-ink/40" />
                          弃 {duel.discard.length}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={finishTurn}
                        className={cn(
                          'group ml-auto flex h-9 items-center gap-1.5 rounded-sm border px-3.5 text-xs tracking-[0.2em] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                          lastTurn
                            ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:brightness-110'
                            : 'border-gold/50 bg-ink/50 text-gold hover:border-gold hover:bg-gold/15',
                          tip === 2 && 'ring-2 ring-gold/55 ring-offset-2 ring-offset-ink',
                        )}
                      >
                        {lastTurn ? '收 束 此 则' : '结 束 本 回 合'}
                        <ChevronRight
                          className="size-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <Hand
                      duel={duel}
                      onPlay={play}
                      showHints={showHints}
                      sound={sound}
                      locked={!!report}
                    />
                  </div>
                </div>
              </div>
            )}

            {phase === 'result' && (
              <DuelFinale
                duel={duel}
                tally={tally}
                opponent={opponent}
                event={event}
                nextEventName={nextEventName}
                onContinue={finish}
                onCatalog={onBack}
              />
            )}
          </div>
        </main>
      </div>

      {phase === 'play' && tip >= 0 && (
        <TutorialTip step={tip} onNext={() => setTip(tip === 0 ? 1 : -1)} />
      )}

      <ul
        aria-live="polite"
        aria-label="气力与国力变化"
        className="pointer-events-none absolute top-[46%] right-3 z-40 flex flex-col items-end gap-1.5 sm:right-6"
      >
        {floaters.map((f) => (
          <li
            key={f.id}
            className={cn(
              'animate-float-up flex items-center gap-2 rounded-[2px] border px-3 py-1.5 text-sm shadow-lg shadow-black/30 backdrop-blur-md',
              f.delta === 0
                ? 'border-gold bg-ink/85 text-gold'
                : f.good
                  ? 'border-gold/60 bg-ink/80 text-gold'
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

      {report && (
        <ResolveReport
          events={report.events}
          phase={report.phase}
          onDone={() => setReport(null)}
        />
      )}

      {guide && <DuelGuide opponent={opponent} turns={turns} onClose={() => setGuide(false)} />}
    </div>
  )
}

/* ───────────── 上半场：他 ───────────── */

function OpponentStage({
  duel,
  opponent,
  need,
  pressed,
}: {
  duel: DuelState
  opponent: Opponent
  need: number
  pressed: number
}) {
  const ratio = duel.maxHp === 0 ? 0 : (duel.hp / duel.maxHp) * 100
  const breakRatio = (duel.breakAt / duel.maxHp) * 100
  const close = duel.hp <= duel.breakAt * 1.35
  const signature = signatureOf(opponent)
  const SignatureIcon = intentIcon[signature]

  return (
    <section
      aria-label={`对手 ${opponent.name}`}
      className="relative isolate overflow-hidden rounded-[2px] border border-rust/30 bg-[oklch(0.155_0.02_44/0.96)] shadow-[inset_0_1px_0_oklch(0.8_0.06_70/0.12)]"
    >
      {/* 立绘：贴右侧，左缘化进墨里。窄一档才看得见脸与肩，不会只剩一顶帽子 */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[42%] sm:w-[30%] sm:max-w-[290px]">
        {opponent.portrait ? (
          <Image
            src={opponent.portrait}
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 44vw, 300px"
            className="object-cover object-top"
            style={{
              maskImage: 'linear-gradient(to right, transparent 0%, #000 26%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 26%)',
              filter: 'sepia(0.2) saturate(0.9) contrast(1.03) brightness(0.95)',
            }}
          />
        ) : (
          <InkFace name={opponent.name} />
        )}
        {/* 左缘与底缘压暗，立绘不硬切在框上 */}
        <span className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.155_0.02_44/0.96)_0%,oklch(0.155_0.02_44/0.55)_18%,transparent_48%)]" />
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,oklch(0.15_0.02_44/0.95),transparent)]" />
      </div>

      <div className="relative flex min-h-[158px] flex-col p-2.5 sm:min-h-[238px] sm:p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[9.5px] tracking-[0.34em] text-rust/70">
            <span className="inline-block h-2.5 w-px bg-rust/60" aria-hidden="true" />
            对 手
          </p>
          {/* 名字：这一屏最该看清的一行 */}
          <h2 className="mt-1 font-display text-[26px] leading-[1.05] tracking-[0.04em] text-paper [text-shadow:0_2px_18px_oklch(0.1_0_0/0.8)] sm:text-[40px]">
            {opponent.name}
          </h2>
          <p className="mt-1 text-[11px] tracking-[0.14em] text-paper/55 sm:text-[11.5px]">
            {opponent.title}
          </p>
        </div>

        {/* 性情：三枚标签，先看清他怎么打，再决定怎么接 */}
        <ul className="mt-2 flex flex-wrap items-center gap-1.5">
          <li className="flex items-center gap-1.5 rounded-[2px] border border-rust/60 bg-rust/18 px-2 py-[3px] text-[11px] tracking-[0.1em] text-[oklch(0.89_0.1_48)] shadow-[inset_0_0_14px_-6px_oklch(0.6_0.17_32/0.9)]">
            <Shield className="size-3 shrink-0" aria-hidden="true" />
            弱点
            <span className="font-display text-[13px] leading-none text-[oklch(0.94_0.06_52)]">
              {RESOURCE_LABEL[opponent.weak]}
            </span>
          </li>
          <li className="flex items-center gap-1 rounded-[2px] border border-paper/25 bg-ink/40 px-2 py-[3px] text-[11px] tracking-[0.1em] text-paper/70">
            <SignatureIcon className="size-3 shrink-0" aria-hidden="true" />
            惯用 {signature}
          </li>
          <li className="flex items-center gap-1 rounded-[2px] border border-paper/25 bg-ink/40 px-2 py-[3px] text-[11px] tracking-[0.1em] text-paper/70">
            每回合 {opponent.perTurn} 手
          </li>
        </ul>

        <p className="mt-2 max-w-[62%] text-[11.5px] leading-relaxed text-paper/55 sm:max-w-[58%] sm:text-[12px]">
          {opponent.brief}
        </p>

        {/* 气力条：他唯一的血 */}
        <div className="mt-auto pt-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] tracking-[0.28em] text-rust/90">气 力</span>
            <span className="flex items-baseline gap-0.5 font-display leading-none tabular-nums text-paper">
              <span className="text-[21px]">{duel.hp}</span>
              <span className="text-[12px] text-paper/45">/ {duel.maxHp}</span>
            </span>
            <span className="relative h-[11px] flex-1 overflow-hidden rounded-[1px] bg-paper/12">
              <span
                className={cn(
                  'absolute inset-y-0 left-0 transition-[width] duration-500 ease-out',
                  close ? 'bg-gold' : 'bg-[linear-gradient(to_right,oklch(0.62_0.16_32),oklch(0.7_0.15_36))]',
                )}
                style={{ width: `${ratio}%` }}
              />
              {/* 溃败线：打到这里他就退了 */}
              <span
                aria-hidden="true"
                className="absolute inset-y-[-3px] w-px bg-gold/85 shadow-[0_0_6px_oklch(0.74_0.09_80/0.9)]"
                style={{ left: `${breakRatio}%` }}
              />
            </span>
          </div>
          <p className="mt-1 flex items-center gap-2 text-[11px] tracking-[0.06em] text-gold/85">
            <span>还差 {Math.max(0, need - pressed)} 点破其气力</span>
            <span className="h-2 w-px bg-gold/40" aria-hidden="true" />
            <span className="text-paper/60">溃败线 {duel.breakAt}</span>
          </p>
        </div>
      </div>
    </section>
  )
}

/** 心魔型对手没有画像：一团墨，一个名号 */
function InkFace({ name }: { name: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <div className="relative grid size-full place-items-center overflow-hidden">
      <svg viewBox="0 0 200 220" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-blot`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="oklch(0.1 0.02 40)" stopOpacity="0.95" />
            <stop offset="62%" stopColor="oklch(0.16 0.03 42)" stopOpacity="0.7" />
            <stop offset="100%" stopColor="oklch(0.18 0.03 42)" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-rough`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.04" numOctaves="4" seed="11" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <ellipse cx="104" cy="108" rx="86" ry="96" fill={`url(#${uid}-blot)`} filter={`url(#${uid}-rough)`} />
        <ellipse cx="70" cy="66" rx="14" ry="20" fill="oklch(0.22 0.02 42)" opacity="0.5" />
        <ellipse cx="136" cy="150" rx="18" ry="12" fill="oklch(0.22 0.02 42)" opacity="0.4" />
      </svg>
      <span className="animate-ink-bloom relative font-display text-[56px] leading-none tracking-[0.1em] text-paper/75 [writing-mode:vertical-rl] [text-shadow:0_0_30px_oklch(0.1_0_0/0.9)]">
        {name}
      </span>
    </div>
  )
}

/* ───────────── 中缝 ───────────── */

function BattleDivider({ name }: { name: string }) {
  return (
    <div className="relative flex items-center gap-2 px-1 py-1.5" aria-hidden="true">
      <span className="text-[10.5px] tracking-[0.26em] text-paper/70">你 · {name}</span>
      <span className="h-px flex-1 bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.08),oklch(0.74_0.09_80/0.55),oklch(0.74_0.09_80/0.08))]" />
      <span className="flex size-5 items-center justify-center rounded-[1px] border border-gold/60 bg-ink/60 font-display text-[10px] text-gold">
        阵
      </span>
      <span className="h-px flex-1 bg-[linear-gradient(to_right,oklch(0.7_0.15_32/0.08),oklch(0.7_0.15_32/0.55),oklch(0.7_0.15_32/0.08))]" />
      <span className="text-[10.5px] tracking-[0.26em] text-rust/85">他</span>
    </div>
  )
}

/* ───────────── 他这一回合要出的招 ───────────── */

/**
 * 一行，两条。
 *
 * 之前这里是一整版「他要做的事」：标题、每条的预告句子、还有一行
 * 「手上有几张可破」。读起来像战前简报，牌桌被文字压住了。
 * 现在只留三件事：他出什么招、落在哪一维、你会掉多少。
 * 预告的叙事留给过场与战报 —— 牌桌上只要够算账。
 */
function IntentRow({ duel, opponent }: { duel: DuelState; opponent: Opponent }) {
  return (
    <section aria-label="他这一回合要出的招" className="flex gap-1.5">
      {duel.pending.map((intent, index) => {
        const saved = duel.answered.includes(index)
        const { final, weak } = intentHit(intent, opponent.weak)
        const answerable = duel.hand.some((c) => (c.counters ?? []).includes(intent.kind))
        const Icon = intentIcon[intent.kind]
        return (
          <div
            key={`${intent.kind}-${index}`}
            className={cn(
              'flex min-w-0 flex-1 items-center gap-2 rounded-[2px] border px-2 py-1.5 transition-all duration-300',
              saved
                ? 'border-paper/12 bg-[oklch(0.17_0.015_45)] opacity-55'
                : answerable
                  ? 'border-gold/45 bg-[oklch(0.155_0.018_44)]'
                  : 'border-rust/60 bg-[oklch(0.155_0.018_44)] shadow-[inset_0_0_24px_-12px_oklch(0.6_0.17_32/0.9)]',
            )}
          >
            <span
              className={cn(
                'grid size-6 shrink-0 place-items-center rounded-[1px] border',
                saved
                  ? 'border-paper/15 text-paper/30'
                  : answerable
                    ? 'border-gold/40 bg-gold/10 text-gold'
                    : 'border-rust/50 bg-rust/15 text-[oklch(0.82_0.12_45)]',
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span
                  className={cn(
                    'font-display text-[15px] leading-none tracking-[0.06em]',
                    saved ? 'text-paper/35 line-through' : 'text-[oklch(0.88_0.09_45)]',
                  )}
                >
                  {intent.kind}
                </span>
                {weak && !saved && (
                  <span className="rounded-[1px] bg-rust/85 px-1 text-[9px] leading-[14px] tracking-[0.02em] text-[oklch(0.98_0.01_60)]">
                    弱点
                  </span>
                )}
                {saved && (
                  <span className="flex items-center gap-0.5 text-[9.5px] text-gold/75">
                    <Check className="size-2.5" aria-hidden="true" />
                    已化解
                  </span>
                )}
              </span>
              <span className="mt-0.5 block truncate text-[9.5px] tracking-[0.06em] text-paper/40">
                {intent.heal ? '回气' : `落点 ${RESOURCE_LABEL[intent.target]}`}
              </span>
            </span>

            <span
              className={cn(
                'shrink-0 font-display text-[19px] leading-none tabular-nums whitespace-nowrap',
                saved
                  ? 'text-paper/30'
                  : intent.heal
                    ? 'text-paper/85'
                    : 'text-[oklch(0.9_0.1_48)]',
              )}
            >
              {intent.heal ? `+${intent.heal}` : `−${final}`}
            </span>
          </div>
        )
      })}
    </section>
  )
}

/* ───────────── 你：立绘、气力、心力 ───────────── */

/**
 * 主角这一格。
 *
 * 从前四维既当属性又当血，玩家看不出「我到底还剩几条命」。
 * 现在气力单独成条 —— 它就是你的血，归零即失手；
 * 四维退成护甲，另起一行（ArmorRow），各司其职。
 */
function PlayerCard({
  character,
  duel,
  turns,
}: {
  character: Character
  duel: DuelState
  turns: number
}) {
  const ratio = duel.maxVigor === 0 ? 0 : Math.max(0, (duel.vigor / duel.maxVigor) * 100)
  const low = duel.vigor <= Math.max(1, Math.round(duel.maxVigor * 0.35))

  return (
    <section aria-label={`你 · ${character.name}`} className="flex min-w-0 items-stretch gap-2 sm:w-[198px] sm:shrink-0 sm:gap-2.5">
      {/* 立绘：竖幅，压在牌桌左下角 */}
      <div className="relative w-[48px] shrink-0 overflow-hidden rounded-[1px] border border-gold/30 bg-ink shadow-[0_12px_26px_-16px_oklch(0_0_0/0.95)] sm:w-[60px]">
        {character.portrait ? (
          <Image
            src={character.portrait}
            alt=""
            fill
            sizes="64px"
            className="object-cover object-top"
            style={{ filter: 'sepia(0.2) saturate(0.86) contrast(1.04) brightness(0.92)' }}
          />
        ) : (
          <span className="grid size-full place-items-center font-display text-[20px] text-gold/70">
            {character.seal}
          </span>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(to_top,oklch(0.16_0.02_44/0.92),transparent)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-[linear-gradient(to_right,transparent,oklch(0.16_0.02_44/0.6))]"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[9px] tracking-[0.28em] text-gold/60">你</span>
          <span className="truncate font-display text-[15px] leading-none tracking-[0.04em] text-paper/95 sm:text-[16px]">
            {character.name}
          </span>
          <span className="ml-auto flex shrink-0 items-baseline gap-0.5 font-display leading-none tabular-nums">
            <span className={cn('text-[19px]', low ? 'text-rust' : 'text-paper')}>{duel.vigor}</span>
            <span className="text-[10px] text-paper/40">/{duel.maxVigor}</span>
          </span>
        </div>

        {/* 气力：你的血 */}
        <div className="flex items-center gap-1" aria-label={`气力 ${duel.vigor} / ${duel.maxVigor}`}>
          <Heart
            className={cn('size-3 shrink-0', low ? 'text-rust' : 'text-[oklch(0.7_0.16_28)]')}
            fill="currentColor"
            aria-hidden="true"
          />
          <span className="relative block h-[8px] flex-1 overflow-hidden rounded-[1px] bg-paper/15">
            <span
              className={cn(
                'absolute inset-y-0 left-0 transition-[width] duration-500 ease-out',
                low
                  ? 'bg-[linear-gradient(to_right,oklch(0.56_0.2_27),oklch(0.7_0.19_32))]'
                  : 'bg-[linear-gradient(to_right,oklch(0.6_0.17_26),oklch(0.76_0.14_34))]',
              )}
              style={{ width: `${ratio}%` }}
            />
          </span>
        </div>

        {/* 心力：这一回合还能出几张 */}
        <div className="flex items-center gap-1.5">
          <span className="text-[9.5px] tracking-[0.2em] text-gold/60">心力</span>
          <span className="flex items-center gap-1" aria-label={`剩余心力 ${duel.energy}`}>
            {Array.from({ length: ENERGY_PER_TURN }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'size-2 rotate-45 rounded-[1px] transition-all duration-300',
                  i < duel.energy
                    ? 'bg-gold shadow-[0_0_7px_oklch(0.74_0.09_80/0.7)]'
                    : 'border border-paper/25 bg-transparent',
                )}
              />
            ))}
          </span>
          <span className="ml-auto shrink-0 text-[9.5px] tracking-[0.08em] text-paper/35">
            第 {duel.turn}/{turns} 回合
          </span>
        </div>
      </div>
    </section>
  )
}

/* ── 身外之物 ──
   天子有国库与民心，诗人只有诗名。它不进护甲 ——
   别人打不到你的库房，但你办事要动它，结局也看它。 */
function EstateRow({ estate }: { estate: EstateState }) {
  const keys = Object.keys(estate) as EstateKey[]
  if (keys.length === 0) return null
  return (
    <div className="mt-1 flex items-center gap-3 px-0.5" aria-label="身外之物">
      <span className="shrink-0 text-[9.5px] tracking-[0.28em] text-paper/25">身外</span>
      {keys.map((key) => (
        <span key={key} className="flex items-baseline gap-1">
          <span className="text-[10px] tracking-[0.04em] text-paper/45">{estateLabel(key)}</span>
          <span className="font-display text-[12px] leading-none tabular-nums text-gold/80">
            {estate[key] ?? 0}
          </span>
        </span>
      ))}
    </div>
  )
}

/* ───────────── 六维：你的六层护甲 ───────────── */

/**
 * 六维不是六个装饰数字，是你的护甲。
 *
 * 这一维越厚，他这一刀挡下来的越多；某一维被磨到见底，
 * 那一维就再挡不住什么，每一刀都直接落在气力上。
 * 他打你的弱点维更狠 —— 所以那一格永远最先薄下去。
 */
function ArmorRow({ resources, weak }: { resources: ResourceState; weak: ResourceKey }) {
  return (
    <section aria-label="你的六维护甲" className="flex items-stretch gap-1.5">
      <span className="hidden shrink-0 items-center text-[9.5px] tracking-[0.3em] text-paper/25 [writing-mode:vertical-rl] sm:flex">
        护甲
      </span>
      <ul className="grid min-w-0 flex-1 grid-cols-3 gap-1 sm:grid-cols-6 sm:gap-1.5">
        {resourcesMeta.map(({ key, label }) => {
          const value = Math.max(0, Math.min(100, resources[key]))
          const isWeak = key === weak
          const empty = value <= 0
          const critical = value <= 25
          return (
            <li
              key={key}
              title={
                empty
                  ? `${label}已被磨空 —— 他再打这一维，每一刀都直接落在气力上`
                  : `${label} ${value}：越厚挡得越多，磨空了就挡不住`
              }
              className={cn(
                'relative rounded-[1px] border px-1.5 py-1 transition-colors duration-300',
                empty
                  ? 'border-rust/60 bg-rust/15'
                  : isWeak
                    ? 'border-rust/45 bg-rust/10'
                    : 'border-paper/12 bg-ink/40',
              )}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span
                  className={cn(
                    'flex items-center gap-1 text-[10px] tracking-[0.04em]',
                    empty ? 'text-rust' : critical ? 'text-[oklch(0.84_0.1_40)]' : isWeak ? 'text-[oklch(0.86_0.09_55)]' : 'text-paper/60',
                  )}
                >
                  {label}
                  {isWeak && (
                    <span className="rounded-[1px] bg-rust/85 px-[3px] text-[8px] leading-[11px] tracking-normal text-[oklch(0.98_0.01_60)]">
                      弱
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    'font-display text-[13px] leading-none tabular-nums sm:text-[14px]',
                    empty ? 'text-rust' : 'text-paper/90',
                  )}
                >
                  {value}
                </span>
              </div>
              <span className="relative mt-1 block h-[4px] overflow-hidden rounded-[1px] bg-paper/15">
                <span
                  className={cn(
                    'absolute inset-y-0 left-0 transition-[width] duration-500 ease-out',
                    empty
                      ? 'bg-rust'
                      : isWeak
                        ? 'bg-[linear-gradient(to_right,oklch(0.68_0.16_34),oklch(0.85_0.1_62))]'
                        : 'bg-[linear-gradient(to_right,oklch(0.74_0.07_78),oklch(0.88_0.055_86))]',
                  )}
                  style={{ width: `${value}%` }}
                />
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ───────────── 手牌 ───────────── */

function Hand({
  duel,
  onPlay,
  showHints,
  sound,
  locked,
}: {
  duel: DuelState
  onPlay: (card: PlayCard) => void
  showHints: boolean
  sound: { muted: boolean; volume: number }
  /** 他正在出手：这一瞬牌桌上的牌不能动 */
  locked?: boolean
}) {
  const hasCounter = duel.hand.some((c) => counterOf(duel, c))
  const count = duel.hand.length
  const middle = (count - 1) / 2

  /* 翻面：桌面悬停即看，触屏按住 0.4 秒翻过来。牌面只留数字，说明在这里 */
  const [peek, setPeek] = useState<{ card: PlayCard; mode: 'hover' | 'hold' } | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  return (
    <div className="relative">
      {/* 桌沿：手牌落在一片暗下去的案面上，不是浮在空中 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-6%] -bottom-2 top-1 rounded-[2px] bg-[radial-gradient(ellipse_at_50%_100%,oklch(0.08_0.005_40/0.62)_0%,oklch(0.1_0.005_40/0.28)_55%,transparent_100%)]"
      />
      {showHints && (
        <p className="mb-1 flex items-center gap-1.5 text-[10px] tracking-[0.14em] text-gold/55">
          <Sparkles className="size-3 shrink-0" aria-hidden="true" />
          {hasCounter ? '金边那几张能破他这一手 —— 破完只伤一半' : '没有能破的牌。硬打换血，或让他这一手落下来'}
          <span className="hidden text-paper/30 sm:inline">· 悬停可翻面看全解</span>
        </p>
      )}

      {/* 翻面的那张：浮在手牌之上，不挡出牌 */}
      {peek && (
        <>
          {peek.mode === 'hold' && (
            <span
              role="presentation"
              onClick={() => setPeek(null)}
              className="fixed inset-0 z-40 bg-ink/45"
            />
          )}
          <div className="pointer-events-none fixed inset-x-0 bottom-[152px] z-50 flex justify-center px-3 sm:bottom-[194px]">
            <div className="animate-in fade-in slide-in-from-bottom-2 max-h-[56vh] overflow-y-auto duration-200">
              <CardPeek card={peek.card} onClose={peek.mode === 'hold' ? () => setPeek(null) : undefined} />
            </div>
          </div>
        </>
      )}

      <ul
        aria-label="手牌"
        className="relative -mx-3 flex snap-x snap-mandatory items-end gap-1 overflow-x-auto px-6 pt-3 pb-1 sm:mx-0 sm:justify-center sm:gap-2 sm:overflow-visible sm:px-0"
      >
        {duel.hand.map((card, index) => {
          const affordable = duel.energy >= card.cost
          const counter = counterOf(duel, card)
          const lean = (index - middle) * 2.6
          const lift = Math.abs(index - middle) * 3.5
          return (
            <li
              key={card.id}
              className="shrink-0 snap-start"
              style={{
                transform: `rotate(${lean.toFixed(2)}deg)`,
                marginBottom: `${lift.toFixed(1)}px`,
                zIndex: 10 + index,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  /* 刚翻过面：这一下只是把牌扣回去，不出 */
                  if (held.current) {
                    held.current = false
                    setPeek(null)
                    return
                  }
                  setPeek(null)
                  onPlay(card)
                }}
                disabled={!affordable || locked}
                aria-label={`${card.name}，消耗 ${card.cost} 心力，气力伤害 ${card.power}${
                  counter ? `，可化解${counter.kind}` : ''
                }`}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setPeek({ card, mode: 'hover' })
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setPeek((p) => (p?.mode === 'hover' ? null : p))
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse') return
                  held.current = false
                  clearTimeout(holdTimer.current)
                  holdTimer.current = setTimeout(() => {
                    held.current = true
                    playSound('tap', sound)
                    setPeek({ card, mode: 'hold' })
                  }, 380)
                }}
                onPointerUp={() => clearTimeout(holdTimer.current)}
                onPointerCancel={() => clearTimeout(holdTimer.current)}
                onContextMenu={(e) => e.preventDefault()}
                onFocus={() => setPeek({ card, mode: 'hover' })}
                onBlur={() => setPeek((p) => (p?.mode === 'hover' ? null : p))}
                className={cn(
                  'group relative block h-[140px] w-[110px] origin-bottom rounded-[3px] text-left transition-all duration-200 ease-out sm:h-[170px] sm:w-[152px]',
                  affordable
                    ? 'hover:z-40 hover:rotate-0 hover:scale-[1.06] hover:-translate-y-2 focus-visible:z-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'
                    : 'cursor-not-allowed opacity-60 saturate-[0.35]',
                )}
              >
                <CardFace card={card} dimmed={!affordable} highlight={!!counter} />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ───────────── 他出手 ───────────── */

/**
 * 点了「结束本回合」之后，他出的招逐条摊开。
 *
 * 从前这些数字是一瞬间跳完的：血条一抖、飘几个字就没了，
 * 玩家分不清是哪一手打中了哪一维、护甲挡了多少。
 * 现在每一手都要停一下，写清楚：落在哪一维、护甲挡下多少、气力掉了多少。
 */
function ResolveReport({
  events,
  phase,
  onDone,
}: {
  events: DuelEvent[]
  phase: DuelPhase
  onDone: () => void
}) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1200 + events.length * 460)
    return () => clearTimeout(timer)
  }, [events, onDone])

  const verdict =
    phase === 'won'
      ? '他退了'
      : phase === 'lost'
        ? '你撑不住了'
        : phase === 'drawn'
          ? '僵持未决'
          : null

  return (
    <div
      role="presentation"
      onClick={onDone}
      className="fixed inset-0 z-40 flex items-end justify-center px-3 pb-5 sm:items-center sm:pb-0"
    >
      <div className="w-full max-w-lg animate-in fade-in slide-in-from-bottom-3 rounded-sm border border-rust/45 bg-[oklch(0.125_0.018_42/0.975)] p-3 shadow-[0_24px_60px_-20px_oklch(0_0_0/0.95)] backdrop-blur-md duration-200">
        <p className="flex items-center gap-2 text-[10px] tracking-[0.34em] text-rust/85">
          <span className="inline-block size-1.5 rotate-45 bg-rust" aria-hidden="true" />
          他 出 手
          <span className="ml-auto text-[9px] tracking-[0.1em] text-paper/25">点一下收起</span>
        </p>

        <ul className="mt-2 space-y-1.5">
          {events.map((ev, index) => {
            if (ev.type === 'saved') {
              return (
                <li
                  key={index}
                  className="animate-report-line flex items-center gap-2.5 opacity-0"
                  style={{ animationDelay: `${0.1 + index * 0.34}s` }}
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-[1px] border border-gold/35 bg-gold/10 text-gold/80">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display text-[14px] leading-none tracking-[0.06em] text-paper/45 line-through">
                      {ev.intent.kind}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-gold/70">
                      被你按住，没落地
                    </span>
                  </span>
                </li>
              )
            }
            if (ev.type === 'heal') {
              return (
                <li
                  key={index}
                  className="animate-report-line flex items-center gap-2.5 opacity-0"
                  style={{ animationDelay: `${0.1 + index * 0.34}s` }}
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-[1px] border border-paper/20 bg-ink/50 text-paper/60">
                    <Shield className="size-3" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display text-[14px] leading-none tracking-[0.06em] text-paper/70">
                      {ev.intent.kind}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-paper/45">
                      他退回阵中，缓了一口气
                    </span>
                  </span>
                  <span className="font-display text-[17px] leading-none tabular-nums text-paper/80">
                    +{ev.amount}
                  </span>
                </li>
              )
            }

            const Icon = intentIcon[ev.intent.kind]
            return (
              <li
                key={index}
                className="animate-report-line flex items-center gap-2.5 opacity-0"
                style={{ animationDelay: `${0.1 + index * 0.34}s` }}
              >
                <span
                  className={cn(
                    'grid size-6 shrink-0 place-items-center rounded-[1px] border',
                    ev.weak
                      ? 'border-[oklch(0.62_0.17_34)] bg-[oklch(0.58_0.16_32/0.35)] text-[oklch(0.9_0.1_48)]'
                      : 'border-rust/45 bg-rust/12 text-[oklch(0.84_0.1_45)]',
                  )}
                >
                  <Icon className="size-3" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-1.5">
                    <span className="font-display text-[14px] leading-none tracking-[0.06em] text-paper/90">
                      {ev.intent.kind}
                    </span>
                    {ev.weak && (
                      <span className="rounded-[1px] bg-rust/85 px-1 text-[8.5px] leading-[13px] text-[oklch(0.98_0.01_60)]">
                        弱点
                      </span>
                    )}
                    <span className="text-[9.5px] tracking-[0.04em] text-paper/35">
                      落点 {RESOURCE_LABEL[ev.target]}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-relaxed text-paper/50">
                    {ev.leak > 0 ? (
                      <>
                        护甲挡下 <span className="text-paper/75 tabular-nums">{ev.absorbed}</span>
                        <span className="mx-1 text-paper/20" aria-hidden="true">·</span>
                        <span className="text-rust">气力 −{ev.leak}</span>
                      </>
                    ) : (
                      <>
                        <span className="text-paper/70 tabular-nums">{ev.absorbed}</span> 点全被护甲吃下
                        <span className="mx-1 text-paper/20" aria-hidden="true">·</span>
                        <span className="text-gold/70">气力未损</span>
                      </>
                    )}
                  </span>
                </span>
                <span className="shrink-0 font-display text-[18px] leading-none tabular-nums text-[oklch(0.9_0.1_48)]">
                  −{ev.damage}
                </span>
              </li>
            )
          })}
        </ul>

        {verdict && (
          <p
            className="animate-report-line mt-2.5 border-t border-paper/10 pt-2 text-right font-display text-[13px] tracking-[0.2em] text-gold/80 opacity-0"
            style={{ animationDelay: `${0.2 + events.length * 0.34}s` }}
          >
            {verdict}
          </p>
        )}
      </div>
    </div>
  )
}

/* ───────────── 开战说明 ───────────── */

const RULES: { title: string; body: string }[] = [
  { title: '读他', body: '他每回合先亮出要出什么招、落在哪一维 —— 那就是这一回合的题。' },
  {
    title: '破他',
    body: '牌角写「破 冲阵」的，撞上他的招就能化解，但这一下只伤他一半；不破，牌打满，他的招原样落在你身上。',
  },
  {
    title: '你的血',
    body: '左下角那条气力就是你的命，归零当场失手。他的招先落在你的六维上：智、政、武、统、魅、意各是一层护甲，这一维越厚挡下的越多，挡不住的才扣气力。',
  },
]

function DuelGuide({
  opponent,
  turns,
  onClose,
}: {
  opponent: Opponent
  turns: number
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="这一局的规矩"
      className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink/85 px-4 backdrop-blur-sm duration-200"
    >
      <div className="paper-texture animate-in fade-in zoom-in-95 relative w-full max-w-xl overflow-hidden rounded-[2px] border-2 border-gold/60 text-ink shadow-[0_30px_80px_-20px_oklch(0_0_0/0.9)] duration-300">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-10 font-display text-[170px] leading-none text-ink/[0.05] select-none"
        >
          陣
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] rounded-[1px] border border-ink/12"
        />

        <div className="relative px-5 pt-5 pb-4 sm:px-8 sm:pt-7 sm:pb-6">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-1 bg-rust" aria-hidden="true" />
            <p className="text-[10px] tracking-[0.4em] text-rust/80">阵 前 令</p>
            <span className="h-px flex-1 bg-ink/15" />
            <span className="font-display text-[10px] tracking-[0.2em] text-ink/40">
              {turns} 回合
            </span>
          </div>

          <h2 className="mt-2.5 font-display text-[27px] leading-tight tracking-[0.02em] text-ink sm:text-[31px]">
            与 {opponent.name} 对阵
          </h2>
          <p className="mt-1 text-[12px] tracking-[0.06em] text-ink/55">
            {opponent.title} · 破其气力至 {opponent.breakAt} 点，他就退了
          </p>

          <ol className="mt-4 grid gap-2.5">
            {RULES.map((rule, index) => (
              <li key={rule.title} className="flex gap-2.5">
                <span className="mt-px grid size-[22px] shrink-0 place-items-center rounded-[1px] bg-primary font-display text-[11px] leading-none text-primary-foreground shadow-[0_1px_2px_oklch(0.3_0.1_30/0.4)]">
                  {index + 1}
                </span>
                <p className="text-[12.5px] leading-[1.7] text-ink/75">
                  <span className="mr-1.5 font-display text-[13.5px] tracking-[0.14em] text-ink">
                    {rule.title}
                  </span>
                  {rule.body}
                </p>
              </li>
            ))}
          </ol>

          <p className="mt-3.5 flex items-start gap-1.5 border-t border-ink/12 pt-3 text-[12px] leading-relaxed text-ink/60">
            <Shield className="mt-0.5 size-3.5 shrink-0 text-rust/70" aria-hidden="true" />
            <span>
              此人的弱点在
              <span className="mx-1 font-display text-[14px] text-rust">{RESOURCE_LABEL[opponent.weak]}</span>
              —— 他打你这一维伤害 ×1.5，那一维护甲最先被磨穿。护甲格上标「弱」的就是它。
            </span>
          </p>

          <p className="mt-2 text-[11px] leading-relaxed text-ink/45">
            牌面只留领域印、心力、心数伤害与「破」字。悬停或长按一张牌，可翻面看它的释文与史识；全部牌在牌库。
          </p>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="group flex h-11 flex-1 items-center justify-center gap-2 rounded-sm bg-primary text-[13px] tracking-[0.26em] text-primary-foreground shadow-[0_6px_16px_-6px_oklch(0.5_0.15_30/0.9)] transition-all hover:brightness-110"
            >
              入 局
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 items-center rounded-sm border border-ink/25 px-4 text-[11.5px] tracking-[0.16em] text-ink/55 transition-colors hover:border-ink/45 hover:text-ink/80"
            >
              知道了
            </button>
          </div>
          <p className="mt-2 text-center text-[9.5px] tracking-[0.2em] text-ink/30">
            对局中随时点右上角的 ? 再看一遍
          </p>
        </div>
      </div>
    </div>
  )
}

/* ───────────── 落幕 ───────────── */

/**
 * 结算不是一张报表。
 *
 * 黑场漫上来 → 他从墨里浮出 → 他那一句一字一字打出来 → 史笔接上 → 战况退到角落。
 * 玩家先"看见"发生了什么，再去看数字；史实仍是主角（教育性在这里），
 * 但它是史家插进来的一句话，不是并排摆着的两栏文档。
 */
function DuelFinale({
  duel,
  tally,
  opponent,
  event,
  nextEventName,
  onContinue,
  onCatalog,
}: {
  duel: DuelState
  tally: { answered: number; taken: number; loss: number; damage: number; cards: number }
  opponent: Opponent
  event: GameEvent
  nextEventName?: string
  onContinue: () => void
  onCatalog: () => void
}) {
  const won = duel.phase === 'won'
  const lost = duel.phase === 'lost'
  const [full, setFull] = useState(false)

  /* 失手时那句台词：先说他打穿了哪一维护甲，再说气力 */
  const firstBroken = duel.broken[0]

  const line = won
    ? opponent.yieldLine
    : lost
      ? firstBroken
        ? `${RESOURCE_LABEL[firstBroken]}先破，护甲一薄，气力就跟着尽了。`
        : '气力尽了，此局无从再续。'
      : '他没退，你也没垮。史书上这一页，没有你的名字。'

  const chars = Array.from(line)
  const base = 1080
  const step = 58
  const afterLine = base + chars.length * step + 240

  /* 史实只先给一句：一场戏的旁白不能是整段列传。全文按需展开 */
  const firstSentence = event.history.result.match(/^[^。！？]*[。！？]/)?.[0] ?? event.history.result

  return (
    <div className="animate-scrim-fall fixed inset-0 z-40 overflow-y-auto bg-[oklch(0.075_0.008_50/0.975)] text-paper">
      {/* 一层极暖的余光：黑场不能是死黑，得像有人刚刚吹了灯 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_32%,oklch(0.32_0.035_62/0.34)_0%,transparent_62%)]"
      />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-5 py-5 sm:px-8">
        {/* 顶栏：这一则的名字，战况退到角上 */}
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] tracking-[0.34em] text-gold/55">
              {event.era}
              <span aria-hidden="true" className="mx-1.5 text-paper/20">
                ·
              </span>
              {event.name}
            </p>
          </div>
          <p className="shrink-0 text-right text-[9.5px] leading-relaxed tracking-[0.1em] text-paper/30 tabular-nums">
            化解 {tally.answered} · 硬吃 {tally.taken}
            <br />
            折损 {tally.loss} · 出牌 {tally.cards}
          </p>
        </header>

        {/* 他 —— 一幅竖幅画像从暗里浮出来，不去硬融黑场，就让它是一幅画 */}
        <section className="flex flex-1 flex-col items-center justify-center py-3">
          <div className="animate-duelist-emerge relative flex h-[32vh] max-h-[292px] min-h-[176px] items-stretch justify-center">
            {opponent.portrait ? (
              <div className="relative h-full w-[212px] shadow-[0_26px_64px_-26px_oklch(0_0_0/0.95)] sm:w-[248px]">
                {/* 装裱：一层浅赭绫边，一层细线 */}
                <div className="relative h-full w-full bg-[oklch(0.86_0.028_74)] p-[5px]">
                  <div className="relative h-full w-full overflow-hidden bg-ink">
                    <Image
                      src={opponent.portrait}
                      alt=""
                      fill
                      priority
                      sizes="(max-width: 640px) 52vw, 248px"
                      className="object-cover object-top"
                      style={{
                        filter: won
                          ? 'sepia(0.24) saturate(0.52) contrast(1.05) brightness(0.84)'
                          : 'sepia(0.2) saturate(0.62) contrast(1.07) brightness(0.8)',
                      }}
                    />
                    {/* 画心的暗角与底光，人像从纸里透出来 */}
                    <span className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_oklch(0.14_0.02_50/0.55)]" />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,oklch(0.12_0.015_48/0.5),transparent)]" />
                  </div>
                  <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] border border-ink/25" />
                </div>
                {/* 画上的一道侧光，像灯从左边照过来 */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(104deg,oklch(1_0_0/0.14)_0%,transparent_38%)]"
                />
              </div>
            ) : (
              <div className="relative h-full w-[212px] sm:w-[248px]">
                <InkFace name={opponent.name} />
              </div>
            )}
          </div>

          <p
            className="animate-ending-rise mt-1 text-[9.5px] tracking-[0.3em] text-paper/40"
            style={{ animationDelay: '520ms' }}
          >
            {opponent.name}
            <span aria-hidden="true" className="mx-1.5 text-paper/20">
              ·
            </span>
            {opponent.title}
          </p>

          {/* 他退之前/之后再没有别的话 —— 这一句就是全部 */}
          <blockquote className="mt-4 max-w-[26em] text-center font-display text-[19px] leading-[1.85] tracking-[0.05em] text-paper/92 sm:text-[24px]">
            <span className="text-gold/45">「</span>
            {chars.map((char, i) => (
              <span
                key={`${char}-${i}`}
                className="animate-ending-word inline-block"
                style={{ animationDelay: `${base + i * step}ms` }}
              >
                {char === ' ' ? '\u3000' : char}
              </span>
            ))}
            <span className="text-gold/45">」</span>
          </blockquote>

          {/* 判印：这一局落在纸上的那个字 */}
          <div
            className="animate-ending-rise mt-5 flex items-center gap-3"
            style={{ animationDelay: `${afterLine + 120}ms` }}
          >
            <span className="inline-block -rotate-[5deg]">
              <Seal
                text={won ? '胜' : lost ? '失' : '未'}
                className={cn(
                  'size-11 text-lg shadow-[0_0_26px_-6px_oklch(0_0_0/0.9)] sm:size-12',
                  won ? 'border-ink/40 bg-gold text-ink outline-gold/30' : 'outline-primary/25',
                )}
              />
            </span>
            <span className="text-left">
              <span className="block font-display text-[13px] tracking-[0.22em] text-paper/80">
                {won ? '他 退 了' : lost ? '你 没 撑 住' : '未 分 胜 负'}
              </span>
              <span className="mt-0.5 block text-[10px] tracking-[0.14em] text-paper/40">
                气力 {duel.hp} / 溃败线 {duel.breakAt}
              </span>
            </span>
          </div>
        </section>

        {/* 史笔 */}
        <section className="mt-1">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="animate-rule-widen h-px flex-1 origin-left bg-[linear-gradient(to_right,transparent,oklch(0.74_0.09_80/0.5))]"
              style={{ animationDelay: `${afterLine}ms` }}
            />
            <p
              className="animate-subtitle-rise text-[10px] tracking-[0.42em] text-gold/75"
              style={{ animationDelay: `${afterLine}ms` }}
            >
              史 书 写 道
            </p>
            <span
              aria-hidden="true"
              className="animate-rule-widen h-px flex-1 origin-right bg-[linear-gradient(to_left,transparent,oklch(0.74_0.09_80/0.5))]"
              style={{ animationDelay: `${afterLine}ms` }}
            />
          </div>

          <p
            className="animate-subtitle-rise mt-3 font-display text-[17px] leading-snug tracking-[0.05em] text-paper/90 sm:text-[20px]"
            style={{ animationDelay: `${afterLine + 260}ms` }}
          >
            {event.history.choice}
          </p>
          <p
            className="animate-ending-rise mt-2 text-[13.5px] leading-[1.95] text-paper/62"
            style={{ animationDelay: `${afterLine + 520}ms` }}
          >
            {firstSentence}
          </p>

          <button
            type="button"
            onClick={() => setFull((v) => !v)}
            className="animate-ending-rise mt-2 text-[11px] tracking-[0.14em] text-gold/60 transition-colors hover:text-gold"
            style={{ animationDelay: `${afterLine + 760}ms` }}
            aria-expanded={full}
          >
            {full ? '收起' : '看这一段史实的全部 ›'}
          </button>

          {full && (
            <div className="animate-in fade-in slide-in-from-top-1 mt-2 space-y-1.5 border-l border-gold/30 pl-3 duration-300">
              <p className="text-[12px] leading-[1.9] text-paper/70">{event.history.result}</p>
              <p className="text-[11.5px] leading-[1.9] text-paper/48">
                <span className="mr-1.5 tracking-[0.2em] text-gold/55">何以如此</span>
                {event.history.analysis}
              </p>
            </div>
          )}
        </section>

        {/* 收场 */}
        <div
          className="animate-ending-rise mt-5 flex flex-wrap items-center gap-2 pb-2"
          style={{ animationDelay: `${afterLine + 900}ms` }}
        >
          <button
            type="button"
            onClick={onContinue}
            className="group flex h-10 flex-1 items-center justify-center gap-2 rounded-sm border border-gold bg-gold/15 px-4 text-[13px] tracking-[0.2em] text-gold transition-all hover:bg-gold hover:text-ink sm:flex-none sm:px-7"
          >
            {nextEventName ? `续演 · ${nextEventName}` : '收 束 此 局'}
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onCatalog}
            className="flex h-10 items-center rounded-sm border border-paper/20 px-4 text-[11.5px] tracking-[0.18em] text-paper/50 transition-colors hover:border-paper/40 hover:text-paper/80"
          >
            回目录
          </button>
        </div>
      </div>
    </div>
  )
}

/* ───────────── 背景 ───────────── */

function Scene({ event, resolved }: { event: GameEvent; resolved: boolean }) {
  const scene = event.scene
  const rootRef = useRef<HTMLDivElement>(null)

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

/* ── 三步教学 ──
   第一局不放规则说明，只推着人做三个动作。
   每一步只讲一件事，讲完就退，不占牌桌。 */
const TUTORIAL_STEPS = [
  {
    no: '一',
    title: '先看他这一手',
    body: '上面高亮的那一条，写着他这回合末要干的事：落在哪一维护甲，「−21」是伤害有多大。先读它，再决定出什么牌。',
    hint: '看高亮的那一条',
    next: '知道了',
  },
  {
    no: '二',
    title: '用「破」接住',
    body: '牌底写「破 进谗」的，正好能化解他这一手 —— 化解了，这一招就打不出来。代价是这张牌只伤他一半。',
    hint: '打出一张带「破」的牌',
  },
  {
    no: '三',
    title: '结束这一回合',
    body: '没被化解的招会落下来：先扣护甲，挡不住的才扣气力。点「结束本回合」，战报会一条条告诉你挡了多少。',
    hint: '点高亮的那枚按钮',
  },
] as const

function TutorialTip({ step, onNext }: { step: number; onNext: () => void }) {
  const s = TUTORIAL_STEPS[step] ?? TUTORIAL_STEPS[0]
  return (
    <div className="pointer-events-none fixed right-3 bottom-[21%] z-50 w-[min(92vw,336px)] px-1 sm:right-6">
      <div className="animate-rise pointer-events-auto rounded-[3px] border border-gold/45 bg-ink/96 px-4 py-3 shadow-[0_26px_64px_-26px_oklch(0_0_0/1)] backdrop-blur-md">
        <div className="flex items-baseline gap-2">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-[1px] bg-gold/90 font-display text-[11px] leading-none text-ink">
            {s.no}
          </span>
          <p className="font-display text-[14px] leading-none tracking-[0.1em] text-gold">{s.title}</p>
          <span className="ml-auto text-[9.5px] tracking-[0.18em] text-paper/30 tabular-nums">
            {step + 1} / 3
          </span>
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-paper/70">{s.body}</p>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[10px] tracking-[0.12em] text-gold/70">
            <span className="size-1.5 animate-pulse rounded-full bg-gold" aria-hidden="true" />
            {s.hint}
          </span>
          {'next' in s && s.next ? (
            <button
              type="button"
              onClick={onNext}
              className="shrink-0 rounded-[2px] border border-gold/55 px-2.5 py-1 text-[10.5px] tracking-[0.16em] text-gold transition-colors hover:bg-gold/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {s.next}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

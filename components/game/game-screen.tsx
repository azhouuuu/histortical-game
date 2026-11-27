'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronRight,
  Eye,
  Flag,
  Heart,
  HelpCircle,
  Layers,
  Sparkles,
  Swords,
  Target,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { GameHud } from './game-hud'
import { InkFace } from './ink-face'
import { OpponentDossier } from './opponent-dossier'
import { CardFace } from './card-face'
import { FoeCardFace } from './foe-card-face'
import { CardPeek } from './card-peek'
import { HistoryInterlude } from './history-interlude'
import { Seal } from './seal'
import { playSound } from '@/lib/audio'
import type { PlayCard } from '@/lib/cards'
import {
  classVigor,
  type Character,
  type Choice,
  type GameEvent,
  type ResourceKey,
  type ResourceState,
  type FacultyState,
  type Retainer,
} from '@/lib/game-data'
import {
  absorbOf,
  beginFoeTurn,
  canPlay,
  closeEmptyFoeTurn,
  currentFoeStep,
  damageOf,
  DRAW_PER_TURN,
  emptyTally,
  HAND_MAX,
  isSpent,
  playCard as commitCard,
  resolveFoeStep,
  startDuel,
  troopsOf,
  type DuelPhase,
  type DuelState,
  type FoeStep,
  type Opponent,
} from '@/lib/duel'
import { portraitOf, turnsOf } from '@/lib/opponents'
import { composeEcho, type Beat } from '@/lib/narrative'
import { boons } from '@/lib/retainer-boon'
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
  /** 本局被磨穿的护甲维（气力制之后不再有，留空以兼容旧存档） */
  broken: ResourceKey[]
  /** 闪过几招 */
  answered: number
  /** 硬吃几招 */
  taken: number
  /** 一共掉了多少气力 */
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
  deck: PlayCard[]
  opponent: Opponent
  brightness: number
  showHints: boolean
  sound: { muted: boolean; volume: number }
  /** 第一局：手牌三张、每回合一条意图、气力加厚，配三步引导 */
  tutorial?: boolean
  /**
   * 牌桌是否已经「端上案」。
   *
   * 「请做出决策」那层黑幕散开的时候，如果牌局是硬切出来的，
   * 敌方画像、气力条、手牌会一齐涌上来，看着像卡了一下。
   * 现在黑幕开始淡出时把这张牌桌同步淡入，两边交叉溶解。
   */
  revealed?: boolean
  onRecord: (won: boolean) => void
  onContinue: (result: EventResult) => void
  onBack: () => void
  onSave: () => void
  onSettings: () => void
  onCodex: () => void
  /** 打开人物志 —— 六维、身外之物、名臣这些账，从牌桌上撤下来，各归各家 */
  onSheet: () => void
  /** 这一幕跟着你来的幕僚。空着就是独自应战 —— 牌桌与阵前令都要说清楚 */
  retainers?: Retainer[]
  /** 阵前单挑的结果：正数压他气力，负数削你气力 */
  edge?: number
}

/** 正中那一撞：你打出去的那张牌，飞起来、落下、或者被闪开 */
type Clash = {
  key: number
  card: PlayCard
  damage: number
  dodged: boolean
  healed: number
  locked: boolean
}

export function GameScreen({
  character,
  eventIndex,
  event,
  nextEventName,
  resources,
  deck,
  opponent,
  brightness,
  showHints,
  sound,
  tutorial = false,
  revealed = true,
  onRecord,
  onContinue,
  onBack,
  onSave,
  onSettings,
  onCodex,
  onSheet,
  retainers = [],
  edge = 0,
}: GameScreenProps) {
  /* 教学局多给一回合：第一局的目标是让人把三个动作做完 */
  const turns = turnsOf(event.difficulty) + (tutorial ? 1 : 0)
  /** 你的气力上限：按门类定，帝王武将扛得住，文臣文人本钱在别处。
      教学局给一倍半 —— 第一局不该死在算账上 */
  const vigor = Math.round(classVigor[character.className] * (tutorial ? 1.6 : 1))
  /* 牌桌上用的是「此刻」的六维，不是起手那一套。
     从前这里读的是 character.start —— 于是玩家在十二则里长的那几十点，
     一点都没进牌桌，成长就只是数字变好看。 */
  const stats: FacultyState = resources ?? character.start ?? {
    zhi: 60,
    zheng: 60,
    wu: 60,
    tong: 60,
    mei: 60,
    yi: 60,
  }
  /* 野战：你的兵由统率算，他的人数是事件写死的 */
  const troops = event.foeTroops ? troopsOf(stats.tong, event.foeTroops) : undefined
  /* 幕府带来的牌桌助益 —— 招贤若不落到这里，那条线就只是加几个六维 */
  const boonIds = retainers.map((r) => r.id)
  const [duel, setDuel] = useState<DuelState>(() =>
    startDuel(opponent, deck, { vigor, stats, tutorial, turns, boons: boonIds, troops, edge }),
  )
  const [phase, setPhase] = useState<'play' | 'result'>('play')
  /** 开战说明：第一则自动弹一次，之后从右上角的问号再打开 */
  const [guide, setGuide] = useState(false)
  /** 这一局的令已经递过没有 —— 手动开过一次就不再自动弹 */
  const guideShown = useRef(false)
  /** 这一局压过幕没有。牌桌是垫在开场过场与「请做出决策」底下的，挂载时 `revealed`
      本来就是真 —— 拿它当「牌桌已露面」会骗人。只有它由假转真，才算真正开演。 */
  const wasVeiled = useRef(false)
  useEffect(() => {
    /* 幕还在：认下这一局演过幕，浮层一律压着 */
    if (!revealed) {
      wasVeiled.current = true
      return
    }
    if (!wasVeiled.current || eventIndex !== 0 || guideShown.current) return
    /* 幕散 → 牌面淡入 420ms → 再看一眼对手与手牌，规矩才落下来。
       这里不能按挂载时间兜底：剧情点多久是玩家说了算，计时器会抢在戏前面响。 */
    const timer = setTimeout(() => {
      /* 这一拍里玩家可能自己点开过问号 —— 那就别再弹第二下 */
      if (guideShown.current) return
      guideShown.current = true
      setGuide(true)
    }, 1600)
    return () => clearTimeout(timer)
  }, [eventIndex, revealed])
  /** 敌方详情：他是谁、守备多厚 —— 从敌方面板右侧的「?」打开 */
  const [dossier, setDossier] = useState(false)
  const [echoes, setEchoes] = useState<Beat[]>([])
  const [tally, setTally] = useState(emptyTally)
  /** duel.played 每回合会清空，结算要看的是全程 */
  const [playedAll, setPlayedAll] = useState<PlayCard[]>([])
  const [flash, setFlash] = useState(0)
  const [shake, setShake] = useState(0)
  const [clash, setClash] = useState<Clash | null>(null)
  /** 他这一手正打过来，等你决定闪不闪 */
  const [foe, setFoe] = useState<{
    key: number
    step: FoeStep
    result: 'dodged' | 'hit' | 'heal' | null
    dodgeName?: string
  } | null>(null)
  /** 他挨打的那一下：换 key 让退步动作重播一次 */
  const [hurt, setHurt] = useState(0)
  /** 心力回满的那一下：让蓝条走一道亮 */
  const [refill, setRefill] = useState(0)
  /** 一回合落幕，一道朱线横过去 —— 短局里节奏得让人听见 */
  const [turnCut, setTurnCut] = useState(0)
  useEffect(() => {
    if (duel.turn <= 1) return
    setTurnCut((n) => n + 1)
  }, [duel.turn])
  const seq = useRef(0)

  /* ── 教学：三步 ── */
  /** 等牌桌露脸、阵前令也收起了才起步 —— 规矩还没读完就催人上手，这三句都白说 */
  const [tip, setTip] = useState(-1)
  const tipArmed = useRef(false)
  useEffect(() => {
    if (!tutorial || !revealed || guide || tipArmed.current) return
    /* 幕没散过就不算开演 —— 剧情正演着，气泡不该先浮上来 */
    if (!wasVeiled.current) return
    /* 第一则的令还在路上（那一千六百毫秒），先等它 —— 别让气泡抢在规矩前头，
       否则它刚冒出来就被说明盖住，玩家两样都没读成 */
    if (eventIndex === 0 && !guideShown.current) return
    tipArmed.current = true
    setTip(0)
  }, [tutorial, revealed, guide, eventIndex])
  useEffect(() => {
    if (tip === 1 && duel.played.length > 0) setTip(2)
  }, [duel.played.length, tip])

  /* 分出胜负就自动收场 —— 先让他这一手的结算落定 */
  useEffect(() => {
    if (phase !== 'play' || foe) return
    if (duel.phase !== 'won' && duel.phase !== 'lost' && duel.phase !== 'drawn') return
    const timer = setTimeout(() => setPhase('result'), 900)
    return () => clearTimeout(timer)
  }, [duel.phase, phase, foe])

  /* ── 出牌 ──
     牌离开手，飞到画面正中停一下：他还有闪避就闪开，闪不开就实打实落下去。 */
  const play = (card: PlayCard) => {
    if (phase !== 'play') return
    const refuse = canPlay(duel, card)
    if (refuse) {
      playSound('loss', sound)
      return
    }
    const result = commitCard(duel, card)
    if (!result) return
    const { state, outcome } = result

    setClash({
      key: (seq.current += 1),
      card,
      damage: outcome.damage,
      dodged: outcome.dodged,
      healed: outcome.healed,
      locked: outcome.locked,
    })
    setDuel(state)
    setPlayedAll((prev) => [...prev, card])
    setTally((prev) => ({
      ...prev,
      cards: prev.cards + 1,
      damage: prev.damage + outcome.damage,
    }))

    if (outcome.dodged) playSound('loss', sound)
    else if (outcome.damage > 0) {
      setHurt((n) => n + 1)
      playSound(card.rarity === 'epic' ? 'gain' : 'tap', sound)
      /* 手上这一记得让屏幕知道：八点以上抖一下，十四点以上闪一道白 */
      if (outcome.damage >= 8) setShake((n) => n + 1)
      if (outcome.damage >= 14) setFlash((n) => n + 1)
    } else if (outcome.healed > 0) playSound('confirm', sound)
    else playSound('tap', sound)
  }

  /* 正中那一撞：停一会儿就撤 */
  useEffect(() => {
    if (!clash) return
    const hold = clash.dodged ? 900 : 1080
    const timer = setTimeout(() => setClash(null), hold)
    return () => clearTimeout(timer)
  }, [clash])

  /* ── 他出手 ──
     结束回合之后，他一条一条地打过来。每一条都给你一次闪避的机会。 */
  const settle = (dodge: PlayCard | null) => {
    if (!foe || foe.result) return
    const r = resolveFoeStep(duel, opponent, turns, dodge)
    const ev = r.event
    setDuel(r.state)
    setFoe({
      ...foe,
      result: ev?.type === 'dodged' ? 'dodged' : ev?.type === 'heal' ? 'heal' : 'hit',
      dodgeName: dodge?.name,
    })
    if (ev?.type === 'dodged') {
      playSound('confirm', sound)
      setTally((prev) => ({ ...prev, dodged: prev.dodged + 1 }))
    } else if (ev?.type === 'hit') {
      playSound('loss', sound)
      setFlash((n) => n + 1)
      setShake((n) => n + 1)
      setTally((prev) => ({ ...prev, taken: prev.taken + 1, loss: prev.loss + ev.damage }))
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.([8, 26, 10])
    }

    /* 他打完了、下一回合开始：把这一回合的账记进本纪 */
    if (r.advanced && r.state.phase === 'play') {
      setRefill((n) => n + 1)
      const beat: Beat = {
        ...composeEcho({
          turn: duel.turn,
          played: duel.played,
          momentum: duel.maxHp - r.state.hp,
          goal: Math.max(1, duel.maxHp - duel.breakAt),
          resources,
          previous: echoes,
        }),
        eventName: event.name,
      }
      setEchoes((prev) => [...prev, beat])
    }
  }

  /** settle 每渲染一次就换一个身份，写进依赖会让计时器反复重来 —— 用 ref 定住 */
  const settleRef = useRef(settle)
  settleRef.current = settle

  useEffect(() => {
    if (duel.phase !== 'foe' || foe) return
    const step = currentFoeStep(duel, opponent)
    if (step) {
      setFoe({ key: (seq.current += 1), step, result: null })
      return
    }
    /* 轮到他却抽不出招：不能让 phase 停在 foe ——
       「结束回合」是按 play 启用的，这一屏会变成一个按不动的死局 */
    setDuel((d) => closeEmptyFoeTurn(d, turns))
  }, [duel, opponent, foe, turns])

  /* 他自己回气的那些招：不用问，落了就过 */
  useEffect(() => {
    if (!foe || foe.result || foe.step.heal <= 0) return
    const timer = setTimeout(() => settleRef.current(null), 900)
    return () => clearTimeout(timer)
  }, [foe])

  /* 结算完停一下，再走他的下一手 */
  useEffect(() => {
    if (!foe || !foe.result) return
    const timer = setTimeout(() => setFoe(null), 780)
    return () => clearTimeout(timer)
  }, [foe])

  /* 结束回合：把剩下的心力交出去，轮到他 —— 他此刻才抽这一手 */
  const finishTurn = () => {
    if (phase !== 'play' || duel.phase !== 'play') return
    setTip(-1)
    setClash(null)
    setDuel(beginFoeTurn(duel, opponent))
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
      broken: [],
      answered: tally.dodged,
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
  const spent = isSpent(duel)

  return (
    <div
      className="relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper"
      /* 亮度为 100 时不能设 filter —— 哪怕写 brightness(1) 也会创建包含块，
         让所有 position:fixed 的后代（阵前令、决策幕、过场）改以这个容器为基准定位。
         容器被内容撑到 600 多像素高，弹窗就会整体下移、下半截挤出视口。 */
      style={brightness === 100 ? undefined : { filter: `brightness(${brightness / 100})` }}
    >
      {/* 牌桌整体跟着黑幕一起淡入 —— 不让它硬切出来 */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 ease-out',
          revealed ? 'opacity-100 transition-opacity duration-[420ms]' : 'opacity-0',
        )}
      >
        <Scene event={event} resolved={phase !== 'play'} />
      </div>

      {flash > 0 && (
        <span
          key={flash}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 animate-impact-flash bg-[radial-gradient(circle_at_50%_45%,oklch(0.96_0.06_80/0.7)_0%,oklch(0.96_0.06_80/0.16)_35%,transparent_70%)]"
        />
      )}

      <div
        className={cn(
          'relative z-10 flex min-h-dvh flex-col ease-out',
          revealed ? 'opacity-100 transition-opacity duration-[420ms]' : 'opacity-0',
        )}
      >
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
          onHelp={() => {
            guideShown.current = true
            setGuide(true)
          }}
          onSheet={onSheet}
        />

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pt-1 pb-4 sm:px-8 sm:pb-6">
          <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col">
            {phase === 'play' ? (
              <div className="flex shrink-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 px-1 pb-2">
                <span className="font-display text-[16px] leading-none tracking-[0.02em] text-gold/90">
                  {event.name}
                </span>
                <span className="text-[10px] tracking-[0.2em] text-paper/40">{event.era}</span>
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
                  hurt={hurt}
                  onDossier={() => setDossier(true)}
                />

                {/* 中缝吃掉中间那块空 —— 线落在正中，上下才像一张牌桌 */}
                <div className="flex min-h-[48px] flex-1 items-center">
                  <div className="w-full">
                    <BattleDivider name={character.name} />
                  </div>
                </div>

                {/* 下半场：你 —— 立绘、气力、心力在左手边，手牌就在旁边 */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
                  <PlayerCard
                    character={character}
                    duel={duel}
                    turns={turns}
                    refill={refill}
                    coach={tip === 0}
                  />

                  <div className="flex min-w-0 flex-1 flex-col" data-tour="hand">
                    <div className="mb-1 flex items-center gap-2">
                      {showHints ? (
                        <p className="flex min-w-0 items-center gap-1.5 text-[10px] tracking-[0.14em] text-gold/55">
                          <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{hintOf(duel, turns)}</span>
                        </p>
                      ) : (
                        <span />
                      )}
                      <span
                        className="ml-auto shrink-0 font-display text-[10px] leading-none tracking-[0.1em] tabular-nums text-paper/35"
                        aria-label={`手牌 ${duel.hand.length} / ${HAND_MAX}`}
                        title={`手牌 ${duel.hand.length} / ${HAND_MAX} —— 每回合补 ${DRAW_PER_TURN} 张`}
                      >
                        牌 {duel.hand.length}
                        <span className="text-paper/20">/{HAND_MAX}</span>
                      </span>
                      <button
                        type="button"
                        aria-label="结束回合"
                        data-tour="end-turn"
                        onClick={finishTurn}
                        disabled={duel.phase !== 'play'}
                        className={cn(
                          'group flex h-9 shrink-0 items-center gap-1.5 rounded-sm border px-3.5 text-xs tracking-[0.2em] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-40',
                          spent || lastTurn
                            ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:brightness-110'
                            : 'border-gold/50 bg-ink/50 text-gold hover:border-gold hover:bg-gold/15',
                          tip === 2 && 'ring-2 ring-gold/55 ring-offset-2 ring-offset-ink',
                        )}
                      >
                        {lastTurn
                          ? '收 束 此 则'
                          : duel.energy <= 0
                            ? '心 力 已 尽 · 结 束'
                            : spent
                              ? '无 牌 可 出 · 结 束'
                              : '结 束 本 回 合'}
                        <ChevronRight
                          className="size-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <Hand duel={duel} onPlay={play} sound={sound} locked={duel.phase !== 'play'} />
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
                sound={sound}
                onContinue={finish}
                onCatalog={onBack}
              />
            )}
          </div>
        </main>
      </div>

      {/* 阵前令开着时先把气泡摘下 —— 它现在是挂到 body 上的，层级比弹窗高 */}
      {phase === 'play' && tip >= 0 && !guide && (
        <TutorialTip step={tip} onNext={() => setTip(tip === 0 ? 1 : -1)} />
      )}

      {/* 正中那一撞 */}
      {turnCut > 0 && <TurnCurtain key={`turn-${turnCut}`} turn={duel.turn} turns={turns} />}
      {clash && <ClashStage clash={clash} duel={duel} />}
      {foe && (
        <FoeTurnStage
          foe={foe}
          duel={duel}
          opponent={opponent}
          sound={sound}
          onDodge={settle}
          onTake={() => settle(null)}
        />
      )}

      {guide && (
        <DuelGuide
          opponent={opponent}
          turns={turns}
          retainers={retainers}
          onClose={() => setGuide(false)}
        />
      )}

      {dossier && (
        <OpponentDossier opponent={opponent} duel={duel} onClose={() => setDossier(false)} />
      )}
    </div>
  )
}

/** 手牌上方那一句提示：这一回合该怎么花心力 */
function hintOf(duel: DuelState, turns: number) {
  if (duel.phase === 'foe') return '他的牌过来了 —— 手里有避牌就能挡'
  /* 手上只剩避牌时 isSpent 也为真，但心力其实还剩着 —— 别把它说成「心力尽了」 */
  if (isSpent(duel)) {
    return duel.energy > 0 ? '手上只剩避牌，这一回合打不出手 —— 结束吧' : '心力尽了，这一回合再出不了牌'
  }
  /* 手里的回合快用完了：该抢了。藏起来的招本来就值得试探，但不能试到收卷 */
  const left = turns - duel.turn
  const need = Math.max(0, duel.maxHp - duel.breakAt) - Math.max(0, duel.maxHp - duel.hp)
  if (left <= 1) return `就剩这一回合 —— 还差 ${need} 点，压不下去便是未竟`
  if (left === 2) return `只剩两回合 —— 还差 ${need} 点，该抢了`
  if (duel.hand.length <= 2) return '手牌不多了 —— 结束回合还能补几张回来'
  if (duel.vigor <= duel.maxVigor * 0.4) return '气力见底了，回气的牌比多砍一刀要紧'
  return '他的六路守备不一样 —— 打弱的那一路最疼'
}

/* ───────────── 上半场：他 ───────────── */

function OpponentStage({
  duel,
  opponent,
  need,
  pressed,
  hurt,
  onDossier,
}: {
  duel: DuelState
  opponent: Opponent
  need: number
  pressed: number
  /** 挨打的次数：换一次就退半步 */
  hurt: number
  onDossier: () => void
}) {
  const ratio = duel.maxHp === 0 ? 0 : (duel.hp / duel.maxHp) * 100
  const breakRatio = (duel.breakAt / duel.maxHp) * 100
  const close = duel.hp <= duel.breakAt * 1.35
  const face = portraitOf(opponent)

  return (
    <section
      key={hurt}
      aria-label={`对手 ${opponent.name}`}
      className={cn(
        'relative isolate overflow-hidden rounded-[2px] border bg-[oklch(0.155_0.02_44/0.96)] shadow-[inset_0_1px_0_oklch(0.8_0.06_70/0.12)]',
        hurt > 0 ? 'border-rust/70 animate-opp-hit' : 'border-rust/30',
      )}
    >
      {/* 立绘：贴右侧，左缘化进墨里。没有画像的心魔用墨团 */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[46%] sm:w-[34%] sm:max-w-[300px]">
        {face ? (
          <Image
            src={face}
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 46vw, 300px"
            className="animate-opp-breathe object-cover"
            style={{
              objectPosition: '50% 12%',
              maskImage: 'linear-gradient(to right, transparent 0%, #000 24%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 24%)',
              filter: 'sepia(0.2) saturate(0.9) contrast(1.03) brightness(0.95)',
            }}
          />
        ) : (
          <InkFace name={opponent.name} showName={false} />
        )}
        <span className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.155_0.02_44/0.96)_0%,oklch(0.155_0.02_44/0.35)_18%,transparent_56%)]" />
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,oklch(0.15_0.02_44/0.95),transparent)]" />
      </div>

      {/* 挨刀：一道白刃斜着划过去 */}
      {hurt > 0 && (
        <span
          key={`slash-${hurt}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 animate-opp-slash bg-[linear-gradient(100deg,transparent_30%,oklch(1_0_0/0.62)_47%,oklch(0.94_0.08_62/0.4)_53%,transparent_70%)]"
        />
      )}

      <div className="relative flex min-h-[132px] flex-col p-2.5 sm:min-h-[182px] sm:p-3.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[9.5px] tracking-[0.34em] text-rust/70">
              <span className="inline-block h-2.5 w-px bg-rust/60" aria-hidden="true" />
              对 手
            </p>
            <h2 className="mt-0.5 font-display text-[24px] leading-[1.05] tracking-[0.04em] text-paper [text-shadow:0_2px_18px_oklch(0.1_0_0/0.8)] sm:text-[32px]">
              {opponent.name}
            </h2>
            <p className="mt-1 truncate text-[10px] tracking-[0.14em] text-paper/45">
              {opponent.title}
            </p>
          </div>

          <button
            type="button"
            aria-label="查看敌方详情"
            onClick={onDossier}
            className="ml-auto grid size-7 shrink-0 place-items-center rounded-full border border-paper/35 bg-ink/70 font-display text-[13px] leading-none text-paper/70 backdrop-blur-sm transition-colors hover:border-gold/70 hover:bg-gold/15 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:size-8 sm:text-[15px]"
          >
            ?
          </button>
        </div>

        {/* 他这一回合要打哪几路、手里有没有避牌，都不再摆出来 ——
            牌翻过来才知道。牌桌上剩下的信息只有两条：他有多经打，以及他会闪。 */}
        <div className="mt-auto pt-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] tracking-[0.28em] text-rust/90">气 力</span>
            <span className="flex items-baseline gap-0.5 font-display leading-none tabular-nums text-paper">
              <span className="text-[21px]">{duel.hp}</span>
              <span className="text-[12px] text-paper/45">/ {duel.maxHp}</span>
            </span>
            <span
              className={cn(
                'relative h-[11px] flex-1 overflow-hidden rounded-[1px] transition-colors',
                /* 将破时连底槽也一起暖起来 —— 光一条细黄在暗褐底上太容易被吞掉 */
                close
                  ? 'bg-[oklch(0.36_0.05_74/0.85)] shadow-[0_0_16px_oklch(0.9_0.17_88/0.45)]'
                  : 'bg-paper/12',
              )}
            >
              <span
                className={cn(
                  'absolute inset-y-0 left-0 transition-[width] duration-500 ease-out',
                  close
                    ? 'bg-[linear-gradient(to_right,oklch(0.88_0.19_82),oklch(0.97_0.17_96))] shadow-[0_0_14px_oklch(0.9_0.17_88/0.8)]'
                    : 'bg-[linear-gradient(to_right,oklch(0.62_0.16_32),oklch(0.7_0.15_36))]',
                )}
                style={{ width: `${ratio}%` }}
              >
                {/* 顶面一道高光，让这条金从底纹里立起来 */}
                {close && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(to_bottom,oklch(1_0.08_96/0.85),transparent)]"
                  />
                )}
              </span>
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

/* ───────────── 你：立绘、气力、心力 ───────────── */

function PlayerCard({
  character,
  duel,
  turns,
  refill,
  coach,
}: {
  character: Character
  duel: DuelState
  turns: number
  refill: number
  /** 教学第一步：指一下这条蓝 */
  coach?: boolean
}) {
  const ratio = duel.maxVigor === 0 ? 0 : Math.max(0, (duel.vigor / duel.maxVigor) * 100)
  const low = duel.vigor <= Math.max(1, Math.round(duel.maxVigor * 0.35))
  const spirit = duel.maxEnergy === 0 ? 0 : (duel.energy / duel.maxEnergy) * 100

  return (
    <section aria-label={`你 · ${character.name}`} className="flex min-w-0 items-stretch gap-2 sm:w-[184px] sm:shrink-0 sm:gap-2.5">
      <div className="relative w-[48px] shrink-0 overflow-hidden rounded-[1px] border border-gold/30 bg-ink shadow-[0_12px_26px_-16px_oklch(0_0_0/0.95)] sm:w-[56px]">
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

        {/* 气力：你的血，朱色 */}
        <div className="flex items-center gap-1" aria-label={`气力 ${duel.vigor} / ${duel.maxVigor}`}>
          <Heart
            className={cn('size-3 shrink-0', low ? 'text-rust' : 'text-[oklch(0.7_0.16_28)]')}
            fill="currentColor"
            aria-hidden="true"
          />
          <span className="relative block h-[7px] flex-1 overflow-hidden rounded-[1px] bg-paper/15">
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

        {/* 兵力：只有野战才有 —— 兵多，刀重一分，挨的轻一分 */}
        {duel.troops && (
          <div
            className="flex items-center gap-1"
            aria-label={`兵力 ${duel.troops.mine} 对 ${duel.troops.foe}`}
            title="兵力由统率而定。兵多，打出去更重，挨的也更轻"
          >
            <Users className="size-3 shrink-0 text-[oklch(0.74_0.09_78)]" aria-hidden="true" />
            <span className="relative block h-[5px] flex-1 overflow-hidden rounded-[1px] bg-paper/12">
              <span
                className="absolute inset-y-0 left-0 bg-[linear-gradient(to_right,oklch(0.52_0.07_72),oklch(0.76_0.1_82))]"
                style={{ width: `${Math.round(absorbOf(duel.troops) * 100)}%` }}
              />
            </span>
            <span className="shrink-0 font-display text-[8.5px] leading-none tabular-nums text-paper/45">
              {duel.troops.mine}
              <span className="text-paper/25"> : {duel.troops.foe}</span>
            </span>
          </div>
        )}

        {/* 心力：这一回合还能使多大力气，石青色 */}
        <div
          className={cn(
            'flex items-center gap-1 rounded-[2px] transition-shadow',
            coach && 'ring-2 ring-gold/60 ring-offset-4 ring-offset-ink',
          )}
          data-tour="vigor"
          aria-label={`心力 ${duel.energy} / ${duel.maxEnergy}`}
          title="心力：出牌与闪避共用。只在下一回合恢复"
        >
          <Zap
            className={cn('size-3 shrink-0', duel.energy > 0 ? 'text-spirit' : 'text-spirit/35')}
            fill="currentColor"
            aria-hidden="true"
          />
          <span className="relative block h-[7px] flex-1 overflow-hidden rounded-[1px] bg-[oklch(0.3_0.04_240/0.55)]">
            <span
              className={cn(
                'absolute inset-y-0 left-0 rounded-[1px] transition-[width] duration-500 ease-out',
                duel.energy > 0
                  ? 'bg-[linear-gradient(to_right,oklch(0.5_0.13_248),oklch(0.72_0.11_234))]'
                  : 'bg-[oklch(0.4_0.05_246)]',
              )}
              style={{ width: `${Math.max(0, spirit)}%` }}
            />
            {refill > 0 && (
              <span
                key={refill}
                aria-hidden="true"
                className="animate-spirit-fill absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(to_right,transparent,oklch(0.92_0.06_220/0.9),transparent)]"
              />
            )}
          </span>
          <span className="w-7 shrink-0 text-right font-display text-[11px] leading-none tabular-nums text-spirit">
            {duel.energy}
            <span className="text-[9px] text-spirit/40">/{duel.maxEnergy}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[9px] tracking-[0.2em] text-paper/35">力 气</span>
          <span className="flex items-center gap-[3px]" aria-hidden="true">
            {Array.from({ length: duel.maxEnergy }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'size-[7px] rotate-45 rounded-[1px] transition-all duration-300',
                  i < duel.energy
                    ? 'bg-spirit shadow-[0_0_6px_oklch(0.7_0.11_236/0.7)]'
                    : 'border border-spirit/30 bg-transparent',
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

/* ───────────── 手牌 ───────────── */

function Hand({
  duel,
  onPlay,
  sound,
  locked,
}: {
  duel: DuelState
  onPlay: (card: PlayCard) => void
  sound: { muted: boolean; volume: number }
  /** 他正在出手：这一瞬牌桌上的牌不能动 */
  locked?: boolean
}) {
  const count = duel.hand.length
  const middle = (count - 1) / 2
  /* 手牌是攒着的，有时会有七八张 —— 超过五张就让它们叠一点，像手里攥着的一把 */
  const overlap = count > 5 ? Math.min(26, (count - 5) * 9) : 0

  /* 翻面：桌面悬停即看，触屏按住 0.4 秒翻过来 */
  const [peek, setPeek] = useState<{ card: PlayCard; mode: 'hover' | 'hold' } | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-6%] -bottom-2 top-1 rounded-[2px] bg-[radial-gradient(ellipse_at_50%_100%,oklch(0.08_0.005_40/0.62)_0%,oklch(0.1_0.005_40/0.28)_55%,transparent_100%)]"
      />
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
              <CardPeek
                card={peek.card}
                damage={
                  peek.card.kind === 'attack' ? damageOf(duel, peek.card) : undefined
                }
                guard={peek.card.domain ? duel.guard[peek.card.domain] : undefined}
                onClose={peek.mode === 'hold' ? () => setPeek(null) : undefined}
              />
            </div>
          </div>
        </>
      )}

      <ul
        aria-label="手牌"
        className="relative -mx-3 flex snap-x snap-mandatory items-end gap-1 overflow-x-auto px-6 pt-3 pb-1 sm:mx-0 sm:justify-center sm:gap-1.5 sm:px-0"
      >
        {duel.hand.map((card, index) => {
          const usable = canPlay(duel, card) === null
          const isDodge = card.kind === 'dodge'
          const lean = (index - middle) * 2.6
          const lift = Math.abs(index - middle) * 3.5
          /* 攻击牌与带伤害的特殊牌都要按眼前这人重算一遍 */
          const damage = (card.damage ?? 0) > 0 ? damageOf(duel, card) : undefined
          return (
            <li
              key={card.id}
              className="animate-card-arrive shrink-0 snap-start"
              style={{
                transform: `rotate(${lean.toFixed(2)}deg)`,
                marginBottom: `${lift.toFixed(1)}px`,
                marginLeft: index === 0 ? 0 : -overlap,
                zIndex: 10 + index,
                animationDelay: `${index * 45}ms`,
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  if (held.current) {
                    held.current = false
                    setPeek(null)
                    return
                  }
                  setPeek(null)
                  onPlay(card)
                }}
                disabled={!usable || locked}
                aria-label={
                  isDodge
                    ? `${card.name}，闪避牌，留到他出手时再打`
                    : `${card.name}，消耗 ${card.cost} 心力，${
                        (card.heal ?? 0) > 0 && (card.damage ?? 0) === 0
                          ? `回气 ${card.heal}`
                          : `伤害 ${damage ?? 0}`
                      }`
                }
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
                  'group relative block h-[140px] w-[110px] origin-bottom rounded-[3px] text-left transition-all duration-200 ease-out sm:h-[176px] sm:w-[150px]',
                  usable
                    ? 'hover:z-40 hover:rotate-0 hover:scale-[1.06] hover:-translate-y-2 focus-visible:z-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'
                    : isDodge
                      ? 'opacity-90'
                      : 'cursor-not-allowed opacity-60 saturate-[0.35]',
                )}
              >
                <CardFace card={card} dimmed={!usable && !isDodge} damage={damage} />
                {isDodge && !locked && (
                  <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-[1px] border border-[oklch(0.8_0.13_84/0.9)] bg-[linear-gradient(to_bottom,oklch(0.32_0.08_76/0.98),oklch(0.19_0.04_68/0.98))] px-1.5 py-px font-display text-[9px] leading-[13px] tracking-[0.18em] text-[oklch(0.91_0.14_86)] shadow-[0_0_12px_-2px_oklch(0.8_0.12_80/0.7)]">
                    闪 避
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ───────────── 回合交替 ───────────── */

const TURN_ORDINAL = ['一', '二', '三', '四', '五', '六', '七', '八']

function TurnCurtain({ turn, turns }: { turn: number; turns: number }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setGone(true), 1100)
    return () => clearTimeout(id)
  }, [])
  if (gone) return null
  return (
    <div
      aria-hidden="true"
      className="animate-turn-cut pointer-events-none fixed inset-x-0 top-0 z-[45] flex h-[100dvh] flex-col items-center justify-center px-6"
    >
      <span className="animate-turn-line h-px w-full max-w-2xl origin-center bg-[linear-gradient(to_right,transparent,oklch(0.72_0.13_40/0.85),transparent)]" />
      <div className="my-3 flex items-baseline gap-3">
        <span className="font-display text-[clamp(26px,5vw,40px)] leading-none tracking-[0.18em] text-gold [text-shadow:0_2px_20px_oklch(0.1_0_0/0.9)]">
          第 {TURN_ORDINAL[turn - 1] ?? turn} 回合
        </span>
        <span className="text-[11px] tracking-[0.3em] text-paper/40">共 {turns} 回合</span>
      </div>
      <span className="animate-turn-line h-px w-full max-w-2xl origin-center bg-[linear-gradient(to_right,transparent,oklch(0.72_0.13_40/0.85),transparent)]" />
    </div>
  )
}

/* ───────────── 正中那一撞 ───────────── */

function ClashStage({ clash, duel }: { clash: Clash; duel: DuelState }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[46] flex flex-col items-center justify-center gap-3 px-4"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 animate-[fade-in_180ms_ease-out] bg-[oklch(0.09_0.008_50/0.72)]"
      />

      <div className="relative flex flex-col items-center gap-3">
        {/* 命中的那一瞬：他那一侧透出一圈朱光 */}
        {!clash.dodged && clash.damage > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-16 -z-10 animate-[fade-in_240ms_ease-out] rounded-full bg-[radial-gradient(circle,oklch(0.58_0.19_40/0.4),transparent_62%)] blur-2xl"
          />
        )}
        <div
          className={cn(
            'w-[168px] sm:w-[204px]',
            clash.dodged ? 'animate-clash-slip' : 'animate-clash-rise',
          )}
        >
          <div className="aspect-[150/176] drop-shadow-[0_24px_50px_oklch(0_0_0/0.75)]">
            <CardFace card={clash.card} damage={clash.damage} />
          </div>
        </div>

        {/* 结果：闪开 / 落下 —— 数字用绝对定位居中弹，才不会被牌压住 */}
        <div className="relative mt-2 flex min-h-[86px] w-full items-center justify-center">
          {clash.dodged ? (
            <span className="animate-slip-stamp flex items-center gap-2 rounded-[2px] border border-spirit/70 bg-[oklch(0.2_0.05_244/0.92)] px-3 py-1.5 font-display text-[15px] tracking-[0.2em] text-spirit shadow-[0_10px_30px_-10px_oklch(0_0_0/0.9)]">
              他闪开了 · 这一手白打
            </span>
          ) : clash.healed > 0 ? (
            <span className="animate-damage-pop absolute top-1/2 left-1/2 font-display text-[34px] leading-none text-[oklch(0.84_0.11_150)] [text-shadow:0_2px_20px_oklch(0.1_0_0/0.9)]">
              +{clash.healed} 气力
            </span>
          ) : (
            <span
              className={cn(
                'animate-damage-pop absolute top-1/2 left-1/2 font-display leading-none tabular-nums text-[oklch(0.86_0.16_48)] [text-shadow:0_2px_22px_oklch(0.1_0_0/0.92)]',
                clash.damage >= 12 ? 'text-[54px] sm:text-[68px]' : 'text-[42px] sm:text-[54px]',
              )}
            >
              −{clash.damage}
            </span>
          )}
        </div>
        {clash.locked && !clash.dodged && (
          <p className="text-[10.5px] tracking-[0.2em] text-spirit/80">先声夺人 · 他这一回合不能再闪</p>
        )}
        <p className="text-[10px] tracking-[0.24em] text-paper/40">
          {duel.hp <= duel.breakAt ? '他退了' : `他的气力 ${duel.hp} / ${duel.maxHp}`}
        </p>
      </div>
    </div>
  )
}

/** 硬吃：一张空白的墨牌，和一排避牌并排放着 —— 挡不住，就用它 */
function TakeCard({ damage, onTake }: { damage: number; onTake: () => void }) {
  return (
    <button
      type="button"
      onClick={onTake}
      aria-label={`硬吃这一击，掉 ${damage} 气力`}
      className="group flex aspect-[150/176] w-[clamp(70px,13.6vh,96px)] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[3px] border-2 border-dashed border-rust/45 bg-[oklch(0.145_0.015_42/0.94)] transition-colors hover:border-rust hover:bg-[oklch(0.21_0.035_38/0.96)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      <span className="font-display text-[32px] leading-none text-[oklch(0.86_0.11_46)] transition-transform group-hover:scale-110">
        受
      </span>
      <span className="font-display text-[17px] leading-none tabular-nums text-[oklch(0.88_0.14_44)]">
        −{damage}
      </span>
      <span className="text-[8px] tracking-[0.18em] text-paper/35">气 力</span>
    </button>
  )
}

/** 他出手：牌翻过来、落在牌桌正中 —— 你从自己这一手牌里挑一张挡，或者受着。
 *
 *  从前这里只把「避牌」挑出来问你，手里其余几张不露面，看着像弹窗在审问你。
 *  现在整手牌都摊在桌面上：能挡的那几张亮着，挡不了的暗下去并写清缘由
 *  （不是避牌 / 心力不够）。选哪张、还是干脆受一下，都在同一张桌子上完成。 */
function FoeTurnStage({
  foe,
  duel,
  sound,
  onDodge,
  onTake,
}: {
  foe: { key: number; step: FoeStep; result: 'dodged' | 'hit' | 'heal' | null; dodgeName?: string }
  duel: DuelState
  opponent: Opponent
  sound: { muted: boolean; volume: number }
  onDodge: (card: PlayCard) => void
  onTake: () => void
}) {
  const waiting = !foe.result && foe.step.damage > 0
  const blocked = duel.hand.filter((c) => c.kind === 'dodge' && c.cost <= duel.energy).length

  return (
    <div aria-live="polite" className="fixed inset-0 z-[47] flex flex-col overflow-hidden">
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[oklch(0.075_0.008_46/0.88)] backdrop-blur-[2px]"
      />

      {/* ── 上半：他的牌落在正中 ── */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto px-4 pt-5 pb-1">
        <p className="text-[9.5px] tracking-[0.36em] text-rust/75">他 出 手</p>

        <div
          className={cn(
            'h-[min(196px,30vh)] shrink-0',
            foe.result === 'hit' && 'animate-hit-shake',
          )}
        >
          <div className="aspect-[150/176] h-full animate-clash-fall drop-shadow-[0_26px_56px_oklch(0_0_0/0.85)]">
            <FoeCardFace step={foe.step} />
          </div>
        </div>

        <div className="relative flex min-h-[44px] w-full shrink-0 items-center justify-center">
          {foe.result === 'hit' ? (
            <span className="animate-damage-pop font-display text-[34px] leading-none whitespace-nowrap text-[oklch(0.86_0.16_48)] [text-shadow:0_2px_20px_oklch(0.1_0_0/0.9)]">
              −{foe.step.damage} 气力
            </span>
          ) : foe.result === 'dodged' ? (
            <span className="animate-slip-stamp flex items-center gap-2 rounded-[2px] border border-spirit/70 bg-[oklch(0.2_0.05_244/0.92)] px-3 py-1.5 font-display text-[14px] tracking-[0.16em] text-spirit">
              以「{foe.dodgeName ?? '避锋'}」挡下了
            </span>
          ) : foe.result === 'heal' ? (
            <span className="animate-damage-pop font-display text-[22px] leading-none whitespace-nowrap text-gold">
              他缓了一口气
            </span>
          ) : (
            <span className="text-[10px] tracking-[0.22em] text-paper/40">
              这一手冲着你的{foe.step.weak ? '软处' : '正面'}来
            </span>
          )}
        </div>
      </div>

      {/* ── 下半：你这一手牌摊开，选一张挡，或者受着 ── */}
      {waiting && (
        <div className="animate-rise relative shrink-0 border-t border-paper/12 bg-[oklch(0.115_0.012_44/0.97)] px-2.5 pt-2 pb-3.5 sm:px-6">
          <div className="mx-auto w-full max-w-4xl">
            <div className="mb-1 flex items-baseline gap-2">
              <span className="text-[9px] tracking-[0.3em] text-paper/45">你 的 牌</span>
              <span
                className="flex items-baseline gap-0.5 font-display text-[11px] tabular-nums text-spirit"
                aria-label={`心力 ${duel.energy} / ${duel.maxEnergy}`}
              >
                {duel.energy}
                <span className="text-[9px] text-spirit/45">/{duel.maxEnergy} 心力</span>
              </span>
              <span className="ml-auto text-[9.5px] tracking-[0.12em] text-paper/35">
                {blocked > 0 ? '点一张避牌挡下' : '手里没有能用的避牌 —— 受着'}
              </span>
            </div>

            <ul aria-label="应对他的这一手" className="-mx-1 flex items-end gap-1.5 overflow-x-auto px-1 pb-1">
              {duel.hand.map((card) => {
                const isDodge = card.kind === 'dodge'
                const poor = isDodge && card.cost > duel.energy
                const ok = isDodge && !poor
                return (
                  <li key={card.id} className="shrink-0">
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => {
                        playSound('confirm', sound)
                        onDodge(card)
                      }}
                      aria-label={
                        ok
                          ? `用${card.name}挡这一手，消耗 ${card.cost} 心力`
                          : isDodge
                            ? `${card.name}，心力不够，需 ${card.cost} 点`
                            : `${card.name}，不能用来挡`
                      }
                      className={cn(
                        'group relative block w-[clamp(66px,13vh,92px)] shrink-0 rounded-[3px] text-left transition-all duration-200 ease-out',
                        ok
                          ? 'shadow-[0_0_0_2px_oklch(0.72_0.1_240/0.6)] hover:-translate-y-1.5 hover:z-10 hover:shadow-[0_0_0_2px_oklch(0.78_0.11_238/0.95),0_0_26px_-2px_oklch(0.66_0.12_238/0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spirit'
                          : 'cursor-not-allowed',
                      )}
                    >
                      <div className="aspect-[150/176]">
                        <CardFace card={card} dimmed={!ok} />
                      </div>
                      {!ok && (
                        <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-[oklch(0.11_0.01_44/0.9)] py-[3px] text-center text-[8.5px] tracking-[0.08em] text-paper/55">
                          {poor ? `缺 ${card.cost - duel.energy} 心` : '挡不了'}
                        </span>
                      )}
                      {ok && (
                        <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[1px] border border-spirit/70 bg-[oklch(0.22_0.05_244/0.96)] px-1.5 py-px font-display text-[8.5px] leading-[13px] tracking-[0.16em] text-spirit">
                          可 挡
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
              <li className="shrink-0 pt-2">
                <TakeCard damage={foe.step.damage} onTake={onTake} />
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
/* ───────────── 开战说明 ───────────── */

/** 规则句里的一枚数字：放大、换色。玩家不必读完整句，先看见 4、8、13 */
function Num({ children, tone = 'gold' }: { children: ReactNode; tone?: 'gold' | 'rust' }) {
  return (
    <b
      className={cn(
        'mx-[0.06em] font-display text-[1.24em] leading-none font-normal tabular-nums',
        tone === 'rust' ? 'text-[oklch(0.5_0.17_30)]' : 'text-[oklch(0.54_0.14_64)]',
      )}
    >
      {children}
    </b>
  )
}

/* 四块硬规则：一句话拆成三段，每段只留一个动作或一个数 */
const RULES: {
  title: string
  icon: typeof Zap
  tone: 'spirit' | 'gold' | 'rust'
  lines: ReactNode[]
}[] = [
  {
    title: '心力',
    icon: Zap,
    tone: 'spirit',
    lines: [
      <>
        每回合 <Num tone="rust">4</Num> 点
      </>,
      <>出牌 · 闪避共用</>,
      <>回合结束回满</>,
    ],
  },
  {
    title: '手牌',
    icon: Layers,
    tone: 'gold',
    lines: [
      <>
        每回合补 <Num tone="rust">4</Num> 张
      </>,
      <>
        手上至多 <Num tone="rust">8</Num> 张
      </>,
      <>打不完不弃</>,
    ],
  },
  {
    title: '交手',
    icon: Swords,
    tone: 'rust',
    lines: [<>有无避牌 · 看不出</>, <>打哪几路 · 翻牌才知</>],
  },
  {
    title: '胜负',
    icon: Flag,
    tone: 'gold',
    lines: [<>你归零 · 失手</>, <>回合用尽 · 未竟</>],
  },
]

/* 第二层：点 [?] 才展开的原句。首屏不摆长句，但一个字都不删 */
const RULE_DETAIL: { title: string; body: string }[] = [
  { title: '心力', body: '每回合 4 点，出牌与闪避共用；用完只能结束回合，下回合才回满。' },
  { title: '手牌', body: '打不完的牌留着不弃，每回合再补 4 张，手上最多 8 张。' },
  { title: '交手', body: '他手里有没有避牌，看不出；他这一手打哪几路，也等牌翻过来才知道。' },
  { title: '胜负', body: '压到溃败线他就退，你归零则失手；回合用尽算未竟。' },
]

const TONE_ICON = {
  spirit: 'bg-[oklch(0.52_0.13_248/0.12)] text-[oklch(0.46_0.13_248)]',
  gold: 'bg-[oklch(0.6_0.13_66/0.14)] text-[oklch(0.5_0.13_62)]',
  rust: 'bg-[oklch(0.5_0.17_30/0.12)] text-[oklch(0.5_0.17_30)]',
} as const

function DuelGuide({
  opponent,
  turns,
  retainers,
  onClose,
}: {
  opponent: Opponent
  turns: number
  retainers: Retainer[]
  onClose: () => void
}) {
  /** 第二层「此令详解」：首屏只放提炼过的规则，原句收在这里 */
  const [detail, setDetail] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (detail) {
          setDetail(false)
          return
        }
        onClose()
      }
      if (e.key === 'Enter' && !detail) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detail, onClose])

  const face = portraitOf(opponent)
  const startHp = opponent.hp
  /* 溃败区在气力条上的占比：13 / 44 */
  const dangerPct = Math.max(4, Math.min(100, (opponent.breakAt / startHp) * 100))
  const empty = retainers.length === 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="这一局的规矩"
      className="animate-in fade-in fixed inset-x-0 top-0 z-50 flex h-[100dvh] items-center justify-center bg-ink/88 px-3 backdrop-blur-sm duration-200"
    >
      <div className="paper-texture animate-in fade-in zoom-in-95 relative max-h-[calc(100dvh-12px)] w-full max-w-3xl overflow-hidden rounded-[2px] border-2 border-gold/55 text-ink shadow-[0_30px_80px_-20px_oklch(0_0_0/0.9)] duration-300">
        {/* 云纹：从右缘一圈圈浅弧压出去，替掉原来那个「陣」水印 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-24 opacity-[0.07] [background-image:repeating-radial-gradient(circle_at_100%_46%,transparent_0_9px,oklch(0.3_0.03_50)_9px_10px)]"
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-[5px] rounded-[1px] border border-ink/12" />

        {/* 对手剪影：压暗、去色、左缘化开 —— 看得见人影，认不出是谁 */}
        {face && (
          <div aria-hidden="true" className="pointer-events-none absolute top-0 right-0 h-[82%] w-[46%] overflow-hidden">
            <Image
              src={face}
              alt=""
              fill
              sizes="40vw"
              className="object-cover object-top opacity-[0.26] grayscale contrast-[1.35] brightness-[0.68] [mask-image:linear-gradient(to_left,black_26%,transparent_94%)]"
            />
            <span className="absolute inset-0 bg-[linear-gradient(to_top,var(--paper)_2%,transparent_44%)]" />
            <span className="absolute top-[8%] right-[7%] -rotate-6 font-display text-[clamp(20px,3.2vh,30px)] leading-none tracking-[0.1em] text-[oklch(0.5_0.17_30/0.42)] select-none">
              隋
            </span>
          </div>
        )}

        <div className="relative px-4 py-3 sm:px-6 sm:py-4">
          {/* ── 第一眼：谁，以及怎么赢 ── */}
          <div className="flex items-start gap-2 text-[10px] tracking-[0.34em] text-ink/45">
            <span className="font-display text-[12px] text-rust">阵 前 令</span>
            <span aria-hidden="true" className="mt-[7px] h-px w-5 bg-ink/20" />
            <span className="font-display text-[11.5px] tabular-nums">{turns} 回合</span>
          </div>

          <div className="mt-1.5 max-w-[76%]">
            <h2 className="font-display text-[clamp(22px,4.3vh,34px)] leading-[1.14] tracking-[0.04em] text-ink">
              与 {opponent.name} 对阵
            </h2>
            <p className="mt-1 text-[11.5px] tracking-[0.1em] text-ink/52">{opponent.title}</p>
          </div>

          {/* 胜负条件：整屏最亮的一行 */}
          <div className="mt-2 flex items-center gap-3 border-y border-ink/15 bg-[oklch(0.5_0.17_30/0.055)] py-1.5 pr-3 pl-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-rust/40 bg-rust/10">
              <Target className="size-[17px] text-[oklch(0.5_0.17_30)]" aria-hidden="true" />
            </span>
            <p className="flex min-w-0 flex-1 items-baseline gap-1 text-[clamp(12px,1.8vh,14.5px)] leading-none text-ink/72">
              破其气力至
              <span className="mx-0.5 translate-y-[3px] font-display text-[clamp(26px,5.4vh,38px)] leading-none text-[oklch(0.5_0.17_30)] tabular-nums">
                {opponent.breakAt}
              </span>
              点，他便退了
            </p>
            <div className="hidden w-[32%] shrink-0 sm:block">
              <div className="flex items-baseline justify-between text-[clamp(9.5px,1.3vh,11px)] tracking-[0.14em] text-ink/42">
                <span>溃败线</span>
                <span className="tabular-nums">气力 {startHp}</span>
              </div>
              <div className="relative mt-1 h-[5px] w-full bg-ink/12">
                <span
                  className="absolute inset-y-0 left-0 bg-[linear-gradient(to_right,oklch(0.5_0.17_30),oklch(0.56_0.16_32/0.45))]"
                  style={{ width: `${dangerPct}%` }}
                />
                <span className="absolute inset-y-0 right-0 w-px bg-ink/35" />
              </div>
            </div>
          </div>

          {/* ── 第二眼：四块硬规则，一句一段 ── */}
          <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {RULES.map(({ title, icon: Icon, tone, lines }) => (
              <li key={title} className="border border-ink/12 bg-[oklch(1_0_0/0.36)] px-2 py-[7px]">
                <p className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'grid size-[clamp(18px,2.4vh,21px)] shrink-0 place-items-center rounded-[2px]',
                      TONE_ICON[tone],
                    )}
                  >
                    <Icon className="size-[clamp(10px,1.4vh,12px)]" aria-hidden="true" />
                  </span>
                  <span className="font-display text-[clamp(12px,1.9vh,15px)] tracking-[0.2em] text-ink/88">
                    {title}
                  </span>
                </p>
                <ul className="mt-[5px] space-y-[2px]">
                  {lines.map((line, i) => (
                    <li key={i} className="text-[clamp(10.5px,1.62vh,13.5px)] leading-[1.55] text-ink/68">
                      {line}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>

          {/* ── 第三眼：这一局的特殊处（弱点 / 幕府） ── */}
          <div className="mt-2 flex flex-col gap-1.5 sm:flex-row">
            <div className="relative flex min-w-0 items-start gap-2 border border-rust/30 bg-rust/[0.06] px-2 py-[6px] sm:w-[45%]">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-rust/60" />
              <Eye className="mt-[2px] size-[13px] shrink-0 text-[oklch(0.5_0.17_30)]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-baseline gap-x-1.5 font-display text-[clamp(11.5px,1.6vh,13px)] tracking-[0.14em] text-[oklch(0.46_0.16_30)]">
                  弱 点 · {RESOURCE_LABEL[opponent.weak]}
                  <span className="text-[9px] tracking-[0.08em] text-rust/65">守备最薄</span>
                </p>
                <p className="mt-[2px] text-[clamp(10px,1.5vh,13px)] leading-[1.5] text-ink/62">
                  同一张牌打这里，落下去最疼。
                </p>
              </div>
            </div>

            {/* 幕府：旁白体。空着更要紧，但它是「境况」，不该和规则抢字号 */}
            <div className="min-w-0 flex-1 border-l-2 border-ink/18 pl-2">
              <p className="flex items-center gap-1.5 text-[clamp(9.5px,1.32vh,11px)] tracking-[0.2em] text-ink/42">
                <Users className="size-[11px]" aria-hidden="true" />
                幕 府 · {empty ? '无人同行' : `${retainers.length} 人在侧`}
              </p>
              {empty ? (
                <p
                  className="mt-[3px] text-[clamp(10px,1.5vh,13px)] leading-[1.6] text-ink/58"
                  style={{ fontFamily: '"Kaiti SC", "KaiTi", "STKaiti", serif' }}
                >
                  这一局没有人替你筹谋。少一张牌、少一点心力，也少一条更早露出来的溃败线。
                </p>
              ) : (
                <p className="mt-[3px] text-[clamp(10px,1.5vh,13px)] leading-[1.55] text-ink/62">
                  {retainers.slice(0, 3).map((r) => (
                    <span key={r.id} className="mr-2.5 inline-block whitespace-nowrap">
                      <span className="font-display tracking-[0.06em] text-ink/85">{r.name}</span>
                      <span aria-hidden="true" className="mx-0.5 text-ink/25">
                        ·
                      </span>
                      {boons[r.id]?.short ?? r.boon}
                    </span>
                  ))}
                  {retainers.length > 3 && (
                    <span className="text-ink/45">余 {retainers.length - 3} 人</span>
                  )}
                </p>
              )}
            </div>
          </div>

          {/* ── 出手：一枚朱漆大印，旁边一枚 [?] ── */}
          <div className="mt-3 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="group relative flex h-[42px] w-[min(360px,68%)] items-center justify-center gap-3 overflow-hidden rounded-[2px] border border-[oklch(0.38_0.12_30)] bg-[linear-gradient(to_bottom,oklch(0.54_0.16_32),oklch(0.43_0.155_30))] text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.22),inset_0_-3px_8px_oklch(0_0_0/0.32),0_9px_20px_-9px_oklch(0.4_0.15_30/0.95)] transition-all hover:brightness-[1.08] active:translate-y-[1px]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:repeating-linear-gradient(96deg,oklch(1_0_0/0.6)_0_1px,transparent_1px_4px)]"
              />
              <Swords className="size-[16px] text-gold/60" strokeWidth={1.4} aria-hidden="true" />
              <span className="text-[15px] tracking-[0.4em] drop-shadow-[0_1px_2px_oklch(0_0_0/0.5)]">拔剑入局</span>
              <Swords className="size-[16px] -scale-x-100 text-gold/60" strokeWidth={1.4} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setDetail(true)}
              aria-label="此令详解"
              title="此令详解（局中按 ? 可重看）"
              className="grid size-[34px] shrink-0 place-items-center rounded-full border border-ink/28 text-ink/50 transition-colors hover:border-ink/55 hover:text-ink/85"
            >
              <HelpCircle className="size-[15px]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* ── 详解层：原句都在这儿，首屏不让它们占地方 ── */}
        {detail && (
          <div
            role="dialog"
            aria-label="此令详解"
            onClick={() => setDetail(false)}
            className="animate-in fade-in absolute inset-0 z-30 flex flex-col bg-paper duration-150"
          >
            <div className="flex items-center justify-between border-b border-ink/15 px-4 py-2">
              <p className="flex items-center gap-1.5 font-display text-[13.5px] tracking-[0.26em] text-ink/85">
                <span aria-hidden="true" className="inline-block h-2.5 w-[3px] bg-rust" />
                此 令 详 解
              </p>
              <button
                type="button"
                aria-label="收起"
                onClick={(e) => {
                  e.stopPropagation()
                  setDetail(false)
                }}
                className="grid size-6 place-items-center text-ink/45 hover:text-ink/80"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="m-auto w-full px-4 py-3">
                <ul className="grid gap-2 sm:grid-cols-2">
                  {RULE_DETAIL.map((r) => (
                    <li key={r.title} className="border border-ink/12 bg-ink/[0.03] px-3 py-2">
                      <p className="font-display text-[clamp(12px,1.7vh,13.5px)] tracking-[0.16em] text-ink/85">
                        {r.title}
                      </p>
                      <p className="mt-1 text-[clamp(11px,1.55vh,13px)] leading-[1.65] text-ink/68">{r.body}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-2.5 border-l-2 border-ink/20 pl-2.5">
                  <p className="text-[9.5px] tracking-[0.2em] text-ink/42">
                    <Users className="mr-1 inline size-[11px] align-[-1px]" aria-hidden="true" />
                    幕 府 · {empty ? '无人同行' : `${retainers.length} 人在侧`}
                  </p>
                  <p
                    className="mt-1 text-[clamp(11px,1.55vh,13px)] leading-[1.7] text-ink/62"
                    style={{ fontFamily: '"Kaiti SC", "KaiTi", "STKaiti", serif' }}
                  >
                    {empty
                      ? '这一局没有人替你筹谋。求贤那一页若空手过，牌桌上就是这样 —— 少一张牌、少一点心力，也少一条更早露出来的溃败线。'
                      : retainers.map((r) => `${r.name}：${boons[r.id]?.detail ?? r.boon}`).join('；')}
                  </p>
                </div>
              </div>
            </div>

            <p className="border-t border-ink/12 py-1.5 text-center text-[10px] tracking-[0.14em] text-ink/38">
              点任意处收起
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

/* ───────────── 落幕 ───────────── */

function DuelFinale({
  duel,
  tally,
  opponent,
  event,
  nextEventName,
  sound,
  onContinue,
  onCatalog,
}: {
  duel: DuelState
  tally: { dodged: number; taken: number; loss: number; damage: number; cards: number }
  opponent: Opponent
  event: GameEvent
  nextEventName?: string
  sound: { muted: boolean; volume: number }
  onContinue: () => void
  onCatalog: () => void
}) {
  const won = duel.phase === 'won'
  const lost = duel.phase === 'lost'
  const face = portraitOf(opponent)
  /* 史实不再挤在这一页 —— 点「落笔收卷」才翻到那一册里去 */
  const [stage, setStage] = useState<'summary' | 'history'>('summary')
  /** 过场可能已经走完但父层没交棒（存档写失败之类），层还在、人看不见。
      给它换一个 key 重挂，才能在结算页上再点得动「落笔收卷」。 */
  const [historyKey, setHistoryKey] = useState(0)

  const openHistory = () => {
    setStage('history')
    setHistoryKey((k) => k + 1)
  }

  const line = won
    ? opponent.yieldLine
    : lost
      ? '气力尽了，此局无从再续。'
      : '他没退，你也没垮。史书上这一页，没有你的名字。'

  const chars = Array.from(line)
  const base = 1080
  const step = 58
  const afterLine = base + chars.length * step + 240

  return (
    <>
      <div className="animate-scrim-fall fixed inset-0 z-40 overflow-y-auto bg-[oklch(0.075_0.008_50/0.975)] text-paper">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_32%,oklch(0.32_0.035_62/0.34)_0%,transparent_62%)]"
        />

        <div className="relative mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-5 py-5 sm:px-8">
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
              闪过 {tally.dodged} · 硬吃 {tally.taken}
              <br />
              失血 {tally.loss} · 出牌 {tally.cards}
            </p>
          </header>

          <section className="flex flex-1 flex-col items-center justify-center py-3">
            <div className="animate-duelist-emerge relative flex h-[28vh] max-h-[252px] min-h-[118px] items-stretch justify-center">
              {face ? (
                <div className="relative h-full w-[212px] shadow-[0_26px_64px_-26px_oklch(0_0_0/0.95)] sm:w-[248px]">
                  <div className="relative h-full w-full bg-[oklch(0.86_0.028_74)] p-[5px]">
                    <div className="relative h-full w-full overflow-hidden bg-ink">
                      <Image
                        src={face}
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
                      <span className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_oklch(0.14_0.02_50/0.55)]" />
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,oklch(0.12_0.015_48/0.5),transparent)]" />
                    </div>
                    <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] border border-ink/25" />
                  </div>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(104deg,oklch(1_0_0/0.14)_0%,transparent_38%)]"
                  />
                </div>
              ) : (
                /* 没有画像的对手：一团墨里刻他的名字，不做一张空白。
                   宽度跟着屏走、字号跟着宽度收 —— 「王威 · 高君雅」六个字
                   挤在 240px 里会断成「王威 · 高君 / 雅」 */
                <div className="relative flex h-full w-[min(88vw,336px)] items-center justify-center sm:w-[min(88vw,384px)]">
                  <span aria-hidden="true" className="absolute inset-0">
                    <InkFace name={opponent.name} showName={false} />
                  </span>
                  <span className="relative max-w-full whitespace-nowrap font-display text-[clamp(21px,2.6vw,36px)] leading-none tracking-[0.14em] text-paper/88 [text-shadow:0_0_34px_oklch(0.08_0.01_45/0.95)]">
                    {opponent.name}
                  </span>
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-7 inset-y-5 border border-paper/10" />
                </div>
              )}
            </div>

            <p
              className="animate-ending-rise mt-1 text-[9.5px] tracking-[0.3em] text-paper/40"
              style={{ animationDelay: '520ms' }}
            >
              {face ? (
                <>
                  {opponent.name}
                  <span aria-hidden="true" className="mx-1.5 text-paper/20">
                    ·
                  </span>
                </>
              ) : null}
              {opponent.title}
            </p>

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

            <div
              className="animate-ending-rise mt-5 flex items-center gap-3"
              style={{ animationDelay: `${afterLine + 120}ms` }}
            >
              <span className="inline-block -rotate-[5deg]">
                <Seal
                  text={won ? '胜' : lost ? '败' : '未'}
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
                  他剩 {duel.hp} 气力 · 溃败线 {duel.breakAt}
                </span>
              </span>
            </div>

            {/* 说明与出口一起吸在底边：矮窗口里上面的内容会把它们顶出视口，
                一旦看不见「落笔收卷」，这一局就没有出口了。
                两样东西同进同出，按钮才不会压在字上 */}
            <div
              className="animate-ending-rise sticky bottom-0 z-20 mt-4 flex w-full flex-col items-center gap-3 bg-[linear-gradient(to_top,oklch(0.075_0.008_50)_78%,transparent)] pb-1 pt-4"
              style={{ animationDelay: `${afterLine}ms` }}
            >
              {/* 结果先落地，史书下一拍再翻 —— 这一页只说一句话：
                  这一局成了，还是没成。 */}
              <p className="max-w-[27em] text-center text-[11.5px] leading-[2.05] tracking-[0.1em] text-paper/38 [@media(max-height:620px)]:hidden">
                {won ? '这一页已经落定。往下翻，是史书上的同一页 ——' : '这一页没有落定。往下翻，看历史改成了什么样子 ——'}
                <br />
                {won ? '两页并排放着，看差在哪几处。' : '以及你本该拦住的，究竟是什么。'}
              </p>

              <div className="flex w-full flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={openHistory}
                  className="group flex h-10 flex-1 items-center justify-center gap-2 rounded-sm border border-gold bg-gold/15 px-4 text-[13px] tracking-[0.2em] text-gold transition-all hover:bg-gold hover:text-ink sm:flex-none sm:px-7"
                >
                  落 笔 收 卷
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
          </section>
        </div>
      </div>

    {/* 收卷那一册：先写「你走的这一页」，再与史书对照 */}
    {stage === 'history' && (
      <HistoryInterlude
        key={historyKey}
        event={event}
        phase={duel.phase === 'won' ? 'won' : duel.phase === 'lost' ? 'lost' : 'drawn'}
        foe={{ name: opponent.name, title: opponent.title }}
        hp={duel.hp}
        breakAt={duel.breakAt}
        tally={tally}
        nextEventName={nextEventName}
        sound={sound}
        onDone={onContinue}
        onCatalog={onCatalog}
      />
    )}
    </>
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

/* ── 三步教学 ── */
const TUTORIAL_STEPS = [
  {
    no: '一',
    tour: 'vigor',
    title: '先看这一条蓝',
    body: '左下那条蓝是心力，每回合四点。出牌花它，挡他的牌也花它 —— 花光了，手里攥着避牌也挡不住。',
    hint: '看那条蓝',
    next: '知道了',
  },
  {
    no: '二',
    tour: 'hand',
    title: '打他一张牌',
    body: '点一张攻击牌，它会飞到画面正中。他手里有没有避牌，看不出来 —— 可能白打，也可能实打实落下去。压到溃败线，他就退了。',
    hint: '打出一张攻击牌',
  },
  {
    no: '三',
    tour: 'end-turn',
    title: '留一点心力，再结束回合',
    body: '你按「结束回合」，他才翻牌 —— 打哪几路事先看不到。手里留一张避牌，就是你的第二条命；打不完的牌会留着。',
    hint: '点高亮的那枚按钮',
  },
] as const

/** 气账：气泡挂在 `[data-tour]` 标的那件东西旁边，不飘在画面空处。
    目标在画面下半就抬到它上方，在上半就落到它下方；上下都塞不下再退到左右。
    量不出来（元素还没挂上）时退回右下角，不硬摆。 */
function TutorialTip({ step, onNext }: { step: number; onNext: () => void }) {
  const s = TUTORIAL_STEPS[step] ?? TUTORIAL_STEPS[0]
  const boxRef = useRef<HTMLDivElement>(null)
  /** 这一步已经替玩家滚过一次没有 —— 滚动会再触发 place，不记一笔会来回晃 */
  const scrolledFor = useRef<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [pos, setPos] = useState<{
    left: number
    top: number
    /** 箭头中心的横坐标（相对气泡左沿）；-1 表示不画箭头 */
    arrowX: number
    /** 箭头挂在气泡哪条边上：气泡在目标上方 → 箭头朝下的底边 */
    arrow: 'top' | 'bottom'
  } | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const place = () => {
      const box = boxRef.current
      if (!box) return
      const W = box.offsetWidth
      const H = box.offsetHeight
      const vw = window.innerWidth
      const vh = window.innerHeight
      const pad = 12
      const gap = 14
      const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))
      const el = document.querySelector(`[data-tour="${s.tour}"]`)

      if (!el) {
        setPos({
          left: clamp(vw - W - pad, pad, Math.max(pad, vw - W - pad)),
          top: clamp(vh * 0.42, pad, Math.max(pad, vh - H - pad)),
          arrowX: -1,
          arrow: 'top',
        })
        return
      }

      const r0 = el.getBoundingClientRect()
      /* 矮窗口里牌桌比屏高，被指的那件东西可能滚在下边 —— 先把它带进视野，
         否则气泡只能飘在屏里最靠边的位置，指了个寂寞。同一步只滚一次。 */
      if ((r0.top < pad || r0.bottom > vh - pad) && scrolledFor.current !== s.tour) {
        scrolledFor.current = s.tour
        el.scrollIntoView({ block: 'nearest' })
      }
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const below = cy <= vh / 2 /* 目标在上半 → 气泡落它下方 */

      let top = below ? r.bottom + gap : r.top - gap - H
      let arrow: 'top' | 'bottom' = below ? 'top' : 'bottom'

      if (top < pad || top + H > vh - pad) {
        /* 上下都塞不下：改挂到左右 */
        if (r.right + gap + W <= vw - pad) {
          setPos({
            left: r.right + gap,
            top: clamp(cy - H / 2, pad, Math.max(pad, vh - H - pad)),
            arrowX: -1,
            arrow: 'top',
          })
          return
        }
        if (r.left - gap - W >= pad) {
          setPos({
            left: r.left - gap - W,
            top: clamp(cy - H / 2, pad, Math.max(pad, vh - H - pad)),
            arrowX: -1,
            arrow: 'top',
          })
          return
        }
        top = clamp(top, pad, Math.max(pad, vh - H - pad))
        arrow = below ? 'top' : 'bottom'
      }

      const left = clamp(cx - W / 2, pad, Math.max(pad, vw - W - pad))
      setPos({ left, top, arrowX: clamp(cx - left, 20, W - 20), arrow })
    }

    place()
    /* 头一帧字体/换行还没落定，下一帧再量一次 */
    const raf = requestAnimationFrame(place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [mounted, s.tour, step])

  if (!mounted) return null

  return createPortal(
    <div
      role="note"
      aria-label="教学"
      className="pointer-events-none fixed z-[60] w-[min(92vw,320px)] px-1"
      style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}
    >
      <div
        ref={boxRef}
        className="animate-rise pointer-events-auto relative rounded-[3px] border border-gold/45 bg-ink/96 px-4 py-3 shadow-[0_26px_64px_-26px_oklch(0_0_0/1)] backdrop-blur-md"
      >
        {pos && pos.arrowX >= 0 && (
          <span
            aria-hidden="true"
            className={cn(
              'absolute size-2.5 rotate-45 border-gold/45 bg-ink',
              pos.arrow === 'bottom'
                ? '-bottom-[5px] border-r border-b'
                : '-top-[5px] border-l border-t',
            )}
            style={{ left: pos.arrowX - 5 }}
          />
        )}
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
    </div>,
    document.body,
  )
}

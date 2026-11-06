'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowRight, Check, DoorOpen, Send, X } from 'lucide-react'
import {
  actOrdinal,
  classVigor,
  facultyKeys,
  facultiesMeta,
  facultyShort,
  meetsRequire,
  retainersOf,
  type Act,
  type Character,
  type FacultyState,
  type Retainer,
} from '@/lib/game-data'
import { opponents } from '@/lib/opponents'
import {
  beginFoeTurn,
  canPlay,
  currentFoeStep,
  damageOf,
  playCard,
  resolveFoeStep,
  startDuel,
  type DuelState,
  type FoeStep,
  type Opponent,
} from '@/lib/duel'
import type { PlayCard } from '@/lib/cards'
import { playSound } from '@/lib/audio'
import { boons } from '@/lib/retainer-boon'
import { OpponentDossier } from './opponent-dossier'
import { CardFace } from './card-face'
import { FoeCardFace } from './foe-card-face'
import { cn } from '@/lib/utils'

/* ── 求贤 ──
   一幕收场，幕府空出位子。
   谁能来，先看你自己到了什么份上 —— 这是六维除了护甲、成路之外的
   第三重用处，也是最像「人」的一重用：你的才具决定谁肯跟你。

   六维够，一封书信他就动身（遣使）；
   六维不够，只能自己去敲那扇门，在他面前把「凭什么」这三个字说圆（亲往）。
   后者是一场对局，代价是你会被打疼 —— 请人从来不是白请的。 */

type RecruitScreenProps = {
  character: Character
  /** 刚走完的这一幕 */
  act: Act
  nextAct: Act
  /** 下一幕叫什么 */
  nextActTitle: string
  faculties: FacultyState
  deck: PlayCard[]
  /** 第几幕的第几则之后 —— 过场的小字 */
  after: string
  sound: { muted: boolean; volume: number }
  onDone: (faculties: FacultyState, joined: Retainer[]) => void
}

export function RecruitScreen({
  character,
  act,
  nextAct,
  nextActTitle,
  faculties,
  deck,
  after,
  sound,
  onDone,
}: RecruitScreenProps) {
  const pool = useMemo(
    () => retainersOfAct(character.id, act),
    [character.id, act],
  )

  const [fac, setFac] = useState<FacultyState>(faculties)
  const [joined, setJoined] = useState<Retainer[]>([])
  const [tried, setTried] = useState<string[]>([])
  const [duel, setDuel] = useState<{ retainer: Retainer; opponent: Opponent } | null>(null)
  const [outcome, setOutcome] = useState<{ retainer: Retainer; won: boolean } | null>(null)
  const [leaving, setLeaving] = useState(false)

  const close = useCallback(() => {
    if (leaving) return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setLeaving(true)
  }, [leaving, sound.muted, sound.volume])

  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => onDone(fac, joined), 420)
    return () => clearTimeout(id)
  }, [leaving, onDone, fac, joined])

  /* 遗才：还空着几个位子 */
  const open = pool.filter((r) => !joined.some((j) => j.id === r.id) && !tried.includes(r.id))

  const invite = (retainer: Retainer) => {
    playSound('stamp', { muted: sound.muted, volume: sound.volume })
    setJoined((prev) => [...prev, retainer])
    setTried((prev) => [...prev, retainer.id])
    setOutcome({ retainer, won: true })
  }

  const visit = (retainer: Retainer) => {
    const opponent = opponents[retainer.opponentId]
    if (!opponent) return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setDuel({ retainer, opponent })
  }

  const settle = (retainer: Retainer, won: boolean, after: FacultyState) => {
    setFac(after)
    setTried((prev) => (prev.includes(retainer.id) ? prev : [...prev, retainer.id]))
    if (won) setJoined((prev) => [...prev, retainer])
    setDuel(null)
    setOutcome({ retainer, won })
  }

  /* 招揽对局：气力比主线薄一档 —— 这不是生死局 */
  const vigor = Math.round(classVigor[character.className] * 0.7)

  return (
    <main className="fixed inset-0 z-[56] flex flex-col overflow-y-auto bg-ink text-paper">
      <Image
        src="/images/menu-bg.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="pointer-events-none scale-105 object-cover opacity-[0.2] blur-[3px]"
        style={{ objectPosition: 'center 58%' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_76%_60%_at_50%_18%,oklch(0.26_0.02_62/0.55)_0%,oklch(0.1_0.008_50/0.95)_74%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.5)_0_1px,transparent_1px_7px)]"
      />

      <div
        className={cn(
          'relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 transition-opacity duration-300 sm:px-6',
          leaving && 'opacity-0',
        )}
      >
        {/* 卷首 */}
        <header className="shrink-0">
          <p className="text-[10px] tracking-[0.5em] text-paper/35">
            {actOrdinal[act]} · 终
          </p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h1 className="font-serif text-[clamp(26px,4vw,38px)] leading-none tracking-[0.28em] text-paper">
              求 贤
            </h1>
            <p className="text-[11px] leading-relaxed text-paper/45">
              {after} —— 幕府空出位子。看才具，也看时候。
            </p>
          </div>
          <div className="mt-3 h-px bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.55),transparent)]" />
        </header>

        {/* 六维：你自己的份上 */}
        <section aria-label="你的六维" className="mt-3 shrink-0">
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {facultyKeys.map((key) => {
              const meta = facultiesMeta.find((m) => m.key === key)
              const value = fac[key]
              return (
                <li
                  key={key}
                  className="flex items-center gap-2 rounded-sm border border-paper/10 bg-paper/[0.03] px-2 py-1.5"
                >
                  <span className="font-serif text-[15px] leading-none text-paper/60">
                    {facultyShort[key]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block h-[3px] w-full overflow-hidden rounded-full bg-paper/10">
                      <span
                        className="block h-full rounded-full bg-gold/70"
                        style={{ width: `${value}%` }}
                      />
                    </span>
                  </span>
                  <span className="font-mono text-[12px] leading-none text-paper/75">{value}</span>
                  <span className="sr-only">{meta?.label}</span>
                </li>
              )
            })}
          </ul>
        </section>

        {/* 名臣 */}
        <section
          aria-label="可招之名臣"
          className="mt-4 flex min-h-0 flex-1 flex-col justify-center gap-3"
        >
          {pool.length === 0 ? (
            <p className="w-full py-10 text-center text-[12px] leading-relaxed text-paper/35">
              这一条线上，还没有人站在门外。
            </p>
          ) : (
            <ul className="grid w-full gap-3 md:grid-cols-3">
              {pool.map((retainer) => {
                const isIn = joined.some((j) => j.id === retainer.id)
                const isOut = tried.includes(retainer.id) && !isIn
                const ok = meetsRequire(retainer.require, fac)
                return (
                  <li
                    key={retainer.id}
                    className={cn(
                      'flex min-h-[300px] flex-col rounded-sm border bg-paper/[0.02] p-4 transition-colors',
                      isIn
                        ? 'border-gold/45 bg-gold/[0.05]'
                        : isOut
                          ? 'border-paper/8 opacity-45'
                          : 'border-paper/12',
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* 小像：门里那个人先露半张脸，比一个姓字有分量 */}
                      <span
                        className={cn(
                          'relative block size-14 shrink-0 overflow-hidden rounded-[2px]',
                          isIn ? 'ring-1 ring-gold/60' : 'ring-1 ring-paper/20',
                        )}
                      >
                        {retainer.portrait ? (
                          <Image
                            src={retainer.portrait}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover object-top"
                            style={{ filter: isIn ? 'none' : 'grayscale(0.35) brightness(0.9)' }}
                          />
                        ) : (
                          <span className="flex size-full items-center justify-center bg-ink font-serif text-[19px] leading-none text-paper/60">
                            {retainer.seal}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-serif text-[18px] leading-tight text-paper">
                          {retainer.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-paper/40">
                          {retainer.title}
                        </span>
                      </span>
                    </div>

                    <p className="mt-2 text-[12.5px] leading-[1.8] text-paper/60">
                      {retainer.hesitate}
                    </p>

                    {/* 门槛逐项对照 —— 差多少，明说 */}
                    <ul className="mt-2 space-y-1 border-t border-paper/8 pt-2">
                      {(Object.entries(retainer.require) as [keyof FacultyState, number][]).map(
                        ([key, need]) => {
                          const have = fac[key]
                          const enough = have >= need
                          return (
                            <li key={key} className="flex items-center gap-1.5 text-[11.5px]">
                              <span
                                className={cn(
                                  'font-serif',
                                  enough ? 'text-paper/60' : 'text-rust/85',
                                )}
                              >
                                {facultyShort[key]}
                              </span>
                              <span className="font-mono text-paper/30">{need}</span>
                              <span className="flex-1 border-b border-dotted border-paper/15" />
                              <span
                                className={cn(
                                  'font-mono',
                                  enough ? 'text-gold/80' : 'text-rust',
                                )}
                              >
                                {have}
                              </span>
                              {enough ? (
                                <Check className="size-3 text-gold/70" />
                              ) : (
                                <X className="size-3 text-rust/80" />
                              )}
                            </li>
                          )
                        },
                      )}
                    </ul>

                    <p className="mt-2 text-[11.5px] leading-[1.7] text-paper/40">
                      入幕：{retainer.boon}
                    </p>
                    {boons[retainer.id] && (
                      <p
                        className="mt-1 flex items-baseline gap-1.5 text-[11.5px] leading-[1.7] text-gold/70"
                        title={boons[retainer.id].detail}
                      >
                        <span className="shrink-0 rounded-[1px] border border-gold/35 px-1 font-serif text-[10px] leading-[15px] tracking-[0.1em]">
                          {boons[retainer.id].name}
                        </span>
                        <span className="text-paper/50">{boons[retainer.id].short}</span>
                      </p>
                    )}

                    <div className="mt-2.5 flex-1" />

                    {isIn ? (
                      <p className="flex items-center gap-1.5 rounded-sm bg-gold/10 px-2 py-1.5 text-[11px] text-gold">
                        <Check className="size-3.5" />
                        已入幕
                      </p>
                    ) : isOut ? (
                      <p className="rounded-sm bg-paper/5 px-2 py-1.5 text-[11px] text-paper/40">
                        未至
                      </p>
                    ) : ok ? (
                      <button
                        type="button"
                        onClick={() => invite(retainer)}
                        className="flex items-center justify-center gap-1.5 rounded-sm bg-gold/85 px-2 py-1.5 text-[11.5px] font-medium text-ink transition-colors hover:bg-gold"
                      >
                        <Send className="size-3.5" />
                        遣使相邀
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => visit(retainer)}
                        className="flex items-center justify-center gap-1.5 rounded-sm border border-rust/45 px-2 py-1.5 text-[11.5px] text-rust transition-colors hover:bg-rust/10"
                      >
                        <DoorOpen className="size-3.5" />
                        亲往求见
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {/* 这一页的规则只有两句，索性写出来 —— 不然玩家不知道「亲往」是什么 */}
          {pool.length > 0 && (
            <p className="text-[11px] leading-[1.85] text-paper/32">
              名臣肯不肯来，先看你自己到了什么份上。六维够，一封书信他便动身；
              差一维，就只剩亲自登门 —— 那时要打的不是他，是他心里那句「凭什么」。
            </p>
          )}
        </section>

        {/* 收尾 */}
        <footer className="mt-4 flex shrink-0 items-center justify-between gap-3 border-t border-paper/10 pt-3">
          <p className="text-[11px] leading-[1.7] text-paper/40">
            {joined.length === 0 ? (
              <>
                <span className="text-rust/75">空手过幕：</span>
                下一幕打起来，没有人替你补牌、省心力、抬溃败线 ——
                史书照旧写，只是牌桌上你只有自己。
              </>
            ) : open.length > 0 ? (
              <>
                门外还站着 <span className="text-paper/70">{open.length}</span> 人 —— 也可以不见。
              </>
            ) : (
              '这一夜，门前的灯灭了。'
            )}
          </p>
          <button
            type="button"
            onClick={close}
            className="flex items-center gap-1.5 rounded-sm border border-paper/25 px-3.5 py-2 text-[12px] tracking-[0.14em] text-paper/80 transition-colors hover:border-gold/55 hover:text-gold"
          >
            {actOrdinal[nextAct]} · {nextActTitle}
            <ArrowRight className="size-3.5" />
          </button>
        </footer>
      </div>

      {/* 招揽对局 */}
      {duel && (
        <RecruitDuel
          key={duel.retainer.id}
          retainer={duel.retainer}
          opponent={duel.opponent}
          deck={deck}
          vigor={vigor}
          faculties={fac}
          sound={sound}
          onQuit={() => setDuel(null)}
          onResult={(won, after) => settle(duel.retainer, won, after)}
        />
      )}

      {/* 结果 */}
      {outcome && (
        <div
          role="dialog"
          aria-label="求贤结果"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/85 px-6 backdrop-blur-sm"
          onClick={() => setOutcome(null)}
        >
          <div className="w-full max-w-sm border border-paper/15 bg-ink px-6 py-7 text-center">
            <p className="text-[10px] tracking-[0.4em] text-paper/35">
              {outcome.won ? '入 幕' : '未 至'}
            </p>
            <p className="mt-3 font-serif text-[24px] tracking-[0.18em] text-paper">
              {outcome.retainer.name}
            </p>
            <p className="mt-3 text-[12px] leading-[1.9] text-paper/55">
              {outcome.won ? outcome.retainer.boon : '门没有开。他站在里面，把话说完了。'}
            </p>
            <button
              type="button"
              onClick={() => setOutcome(null)}
              className="mt-5 w-full rounded-sm border border-gold/45 py-2 text-[12px] tracking-[0.16em] text-gold transition-colors hover:bg-gold/10"
            >
              继 续
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

function retainersOfAct(characterId: string, act: Act): Retainer[] {
  return retainersOf(characterId, act)
}

/* ───────────── 招揽对局 ─────────────
   比主线的牌桌短：没有战报、没有史笔，只有「他一句推辞，你一张牌」。
   规矩是一样的：心力攻守共用，他每出一手都给你一次闪避的机会。
   心力不够，那一下就得硬吃 —— 带着这点伤去见下一幕。 */

function RecruitDuel({
  retainer,
  opponent,
  deck,
  vigor,
  faculties,
  sound,
  onQuit,
  onResult,
}: {
  retainer: Retainer
  opponent: Opponent
  deck: PlayCard[]
  vigor: number
  faculties: FacultyState
  sound: { muted: boolean; volume: number }
  onQuit: () => void
  onResult: (won: boolean, after: FacultyState) => void
}) {
  const [state, setState] = useState<DuelState>(() =>
    startDuel(opponent, deck, { vigor, stats: faculties, turns: 6 }),
  )
  const [log, setLog] = useState<string[]>([])
  /** 他这一手正打过来，等你决定闪不闪 */
  const [foe, setFoe] = useState<{ step: FoeStep; result: 'dodged' | 'hit' | 'heal' | null } | null>(null)
  /** 他为什么不肯来 —— 从右上角那个「?」看 */
  const [dossier, setDossier] = useState(false)
  const done = useRef(false)

  useEffect(() => {
    if (state.phase === 'play' || done.current) return
    done.current = true
    const t = setTimeout(() => {
      playSound(state.phase === 'won' ? 'stamp' : 'page', { muted: sound.muted, volume: sound.volume })
      onResult(state.phase === 'won', faculties)
    }, 620)
    return () => clearTimeout(t)
  }, [state.phase, faculties, onResult, sound.muted, sound.volume])

  const hit = (card: PlayCard) => {
    const r = playCard(state, card)
    if (!r) return
    playSound('tap', { muted: sound.muted, volume: sound.volume })
    const { outcome } = r
    if (outcome.dodged) {
      setLog((prev) => [`「${card.name}」被他侧身让过`, ...prev].slice(0, 3))
    } else if (outcome.damage > 0) {
      setLog((prev) => [`「${card.name}」落在他身上，−${outcome.damage}`, ...prev].slice(0, 3))
    } else if (outcome.healed > 0) {
      setLog((prev) => [`「${card.name}」回了 ${outcome.healed} 点气力`, ...prev].slice(0, 3))
    } else if (outcome.locked) {
      setLog((prev) => [`「${card.name}」先声夺人 —— 他这回合不能再闪`, ...prev].slice(0, 3))
    }
    setState(r.state)
  }

  const settleRef = useRef<(dodge: PlayCard | null) => void>(() => {})

  const settle = (dodge: PlayCard | null) => {
    if (!foe || foe.result) return
    const r = resolveFoeStep(state, opponent, 6, dodge)
    const ev = r.event
    setState(r.state)
    setFoe({
      step: foe.step,
      result: ev?.type === 'dodged' ? 'dodged' : ev?.type === 'heal' ? 'heal' : 'hit',
    })
    if (ev?.type === 'dodged') {
      setLog((prev) => [`「${dodge?.name ?? '避锋'}」闪过 —— ${ev.intent.reveal}`, ...prev].slice(0, 3))
    } else if (ev?.type === 'hit') {
      setLog((prev) => [`${ev.intent.reveal} —— 你损了 ${ev.damage} 点气力`, ...prev].slice(0, 3))
      playSound('page', { muted: sound.muted, volume: sound.volume })
    }
  }
  settleRef.current = settle

  useEffect(() => {
    if (state.phase !== 'foe' || foe) return
    const step = currentFoeStep(state, opponent)
    if (!step) return
    setFoe({ step, result: null })
  }, [state, opponent, foe])

  /* 他自己回气的招：不用问 */
  useEffect(() => {
    if (!foe || foe.result || foe.step.heal <= 0) return
    const t = setTimeout(() => settleRef.current(null), 800)
    return () => clearTimeout(t)
  }, [foe])

  useEffect(() => {
    if (!foe?.result) return
    const t = setTimeout(() => setFoe(null), 620)
    return () => clearTimeout(t)
  }, [foe])

  const rest = () => {
    if (state.phase !== 'play') return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    /* 他这一手是此刻才抽的 —— 台面上不再有预告 */
    setState(beginFoeTurn(state, opponent))
  }

  const hpPct = Math.max(0, (state.hp / state.maxHp) * 100)
  const vigPct = Math.max(0, (state.vigor / state.maxVigor) * 100)
  const spiritPct = Math.max(0, (state.energy / state.maxEnergy) * 100)
  const over = state.phase !== 'play'

  return (
    <div
      role="dialog"
      aria-label="招揽对局"
      className="fixed inset-0 z-[58] flex flex-col bg-ink px-3 py-4 text-paper sm:px-6"
    >
      {/* 他 */}
      <div className="mx-auto w-full max-w-2xl">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.4em] text-paper/35">门 内</p>
            <p className="mt-1 font-display text-[19px] leading-tight text-paper">{retainer.name}</p>
            <p className="mt-0.5 text-[11px] text-paper/40">{opponent.title}</p>
          </div>
          <div className="flex items-end gap-2">
            <div className="text-right">
              <p className="font-mono text-[11px] text-paper/50">
                {state.hp} / {state.maxHp}
              </p>
              <span className="mt-1 block h-1 w-28 overflow-hidden rounded-full bg-paper/10">
                <span
                  className="block h-full rounded-full bg-gold/70 transition-[width] duration-500"
                  style={{ width: `${hpPct}%` }}
                />
              </span>
              {/* 他这一回合还能闪几次 */}
              <span className="mt-1 flex items-center justify-end gap-1" aria-label={`他还能闪避 ${state.foeDodge} 次`}>
                <span className="text-[9px] tracking-[0.16em] text-spirit/60">避</span>
                <span
                  className={cn(
                    'size-2 rotate-45 rounded-[1px]',
                    state.foeDodge > 0 ? 'bg-spirit shadow-[0_0_6px_oklch(0.7_0.11_236/0.7)]' : 'border border-paper/25',
                  )}
                />
              </span>
            </div>
            <button
              type="button"
              aria-label="查看敌方详情"
              onClick={() => setDossier(true)}
              className="grid size-7 shrink-0 place-items-center rounded-full border border-paper/35 bg-ink/70 font-display text-[13px] leading-none text-paper/70 transition-colors hover:border-gold/70 hover:bg-gold/15 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              ?
            </button>
          </div>
        </div>
      </div>

      {/* 他打过来的那一张牌 —— 抽出来才看见，台面上没有预告 */}
      <div className="mx-auto mt-3 flex w-full max-w-2xl flex-1 flex-col justify-center gap-2">
        {foe && (
          <div
            className={cn(
              'flex items-center gap-2.5 border px-2.5 py-2',
              foe.result === 'hit'
                ? 'border-rust/70 bg-rust/15'
                : foe.result === 'dodged'
                  ? 'border-spirit/60 bg-[oklch(0.22_0.05_244/0.35)]'
                  : 'border-paper/25 bg-paper/[0.04]',
            )}
          >
            <div className="animate-clash-fall w-[64px] shrink-0 sm:w-[74px]">
              <div className="aspect-[150/176] drop-shadow-[0_12px_28px_oklch(0_0_0/0.85)]">
                <FoeCardFace step={foe.step} size="inline" />
              </div>
            </div>

            <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-paper/70">
              {foe.step.heal > 0 ? '他退回座中，缓了一口气。' : `「${foe.step.intent.reveal}」`}
              {foe.result === 'hit' && (
                <span className="mt-1 block font-display text-[13px] tabular-nums text-rust">
                  你的气力 −{foe.step.damage}
                </span>
              )}
            </span>

            {foe.result === null && foe.step.damage > 0 ? (
              <span className="flex shrink-0 items-end gap-1.5">
                {state.hand
                  .filter((c) => c.kind === 'dodge')
                  .map((card) => {
                    const ok = card.cost <= state.energy
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={!ok}
                        onClick={() => settle(card)}
                        aria-label={`用${card.name}挡这一手，消耗 ${card.cost} 心力`}
                        className={cn(
                          'relative aspect-[150/176] w-[52px] shrink-0 rounded-[3px] text-left transition-all duration-200 sm:w-[60px]',
                          ok
                            ? 'hover:-translate-y-1 hover:shadow-[0_0_0_2px_oklch(0.72_0.1_240/0.9)]'
                            : 'cursor-not-allowed',
                        )}
                      >
                        <CardFace card={card} dimmed={!ok} />
                        <span
                          className={cn(
                            'pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 rounded-[1px] border px-1 py-px text-[7.5px] tracking-[0.1em]',
                            ok
                              ? 'border-gold/70 bg-[oklch(0.2_0.03_60/0.95)] text-gold'
                              : 'border-paper/20 bg-ink/95 text-paper/35',
                          )}
                        >
                          {ok ? '挡' : '缺'}
                        </span>
                      </button>
                    )
                  })}
                <button
                  type="button"
                  onClick={() => settle(null)}
                  aria-label={`硬吃这一击，掉 ${foe.step.damage} 气力`}
                  className="flex aspect-[150/176] w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[3px] border-2 border-dashed border-rust/45 bg-[oklch(0.145_0.015_42/0.94)] transition-colors hover:border-rust hover:bg-[oklch(0.21_0.035_38/0.96)] sm:w-[60px]"
                >
                  <span className="font-display text-[20px] leading-none text-[oklch(0.84_0.1_45)]">受</span>
                  <span className="font-display text-[10px] leading-none tabular-nums text-[oklch(0.86_0.14_44)]">
                    −{foe.step.damage}
                  </span>
                </button>
              </span>
            ) : foe.result === 'dodged' ? (
              <span className="shrink-0 text-[11px] tracking-[0.1em] text-spirit">挡住了</span>
            ) : (
              <span className="shrink-0 font-display text-[13px] tabular-nums text-gold">+{foe.step.heal}</span>
            )}
          </div>
        )}

        {/* 回响 */}
        <div aria-live="polite" className="mt-2 min-h-[38px]">
          {log.slice(0, 2).map((line, i) => (
            <p
              key={`${line}-${i}`}
              className={cn('text-[10.5px] leading-relaxed', i === 0 ? 'text-paper/55' : 'text-paper/25')}
            >
              {line}
            </p>
          ))}
        </div>
      </div>

      {/* 你的手牌 */}
      <div className="mx-auto w-full max-w-2xl shrink-0">
        <div className="mb-1.5 flex items-center justify-between text-[10px] text-paper/40">
          <span className="flex items-center gap-1.5">
            气力 <span className="font-mono text-paper/70">{state.vigor}</span> / {state.maxVigor}
            <span className="inline-block h-1 w-14 overflow-hidden rounded-full bg-paper/10 align-middle">
              <span className="block h-full rounded-full bg-rust/70" style={{ width: `${vigPct}%` }} />
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            心力
            <span className="inline-block h-1 w-14 overflow-hidden rounded-full bg-[oklch(0.3_0.04_240/0.5)] align-middle">
              <span
                className="block h-full rounded-full bg-[linear-gradient(to_right,oklch(0.5_0.13_248),oklch(0.72_0.11_234))]"
                style={{ width: `${spiritPct}%` }}
              />
            </span>
            <span className="font-mono text-spirit">
              {state.energy} / {state.maxEnergy}
            </span>
          </span>
        </div>

        <ul aria-label="招揽手牌" className="flex gap-1.5 overflow-x-auto pb-1">
          {state.hand.map((card) => {
            const usable = canPlay(state, card) === null
            const isDodge = card.kind === 'dodge'
            const value =
              card.kind === 'attack'
                ? `−${damageOf(state, card)}`
                : card.kind === 'heal'
                  ? `+${card.heal ?? 0}`
                  : '免一击'
            return (
              <li key={card.id} className="flex-1">
                <button
                  type="button"
                  disabled={!usable}
                  onClick={() => hit(card)}
                  aria-label={`${card.name}${isDodge ? '（留作闪避）' : ''}`}
                  className={cn(
                    'flex h-full w-full flex-col items-start gap-1 border px-2 py-2 text-left transition-all',
                    usable
                      ? 'border-paper/20 bg-paper/[0.04] hover:border-gold/60 hover:bg-gold/[0.07]'
                      : isDodge
                        ? 'border-spirit/25 bg-[oklch(0.2_0.04_244/0.35)]'
                        : 'border-paper/8 opacity-35',
                  )}
                >
                  <span className="flex w-full items-center justify-between">
                    <span className="font-display text-[13px] leading-tight text-paper">{card.name}</span>
                    <span
                      className="grid size-[17px] place-items-center rounded-[1px] font-display text-[10px] leading-none text-paper"
                      style={{
                        backgroundImage:
                          'linear-gradient(to bottom, oklch(0.62 0.12 240), oklch(0.46 0.13 250))',
                      }}
                    >
                      {card.cost}
                    </span>
                  </span>
                  <span className="text-[9.5px] leading-snug text-paper/40">
                    {isDodge ? '留到他出手' : card.kind === 'heal' ? '回复牌' : `${card.domain}牌`}
                  </span>
                  <span
                    className={cn(
                      'font-display text-[12px] tabular-nums',
                      card.kind === 'attack'
                        ? 'text-[oklch(0.86_0.1_45)]'
                        : card.kind === 'heal'
                          ? 'text-[oklch(0.8_0.1_150)]'
                          : 'text-spirit',
                    )}
                  >
                    {value}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            aria-label="等他说话"
            onClick={rest}
            disabled={over || !!foe}
            className="flex-1 rounded-sm border border-paper/25 py-2 text-[12px] tracking-[0.16em] text-paper/80 transition-colors hover:border-gold/55 hover:text-gold disabled:opacity-40"
          >
            等 他 说 完
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="rounded-sm px-3 py-2 text-[11px] text-paper/30 transition-colors hover:text-paper/60"
          >
            门 外 等 着
          </button>
        </div>
      </div>

      {dossier && (
        <OpponentDossier opponent={opponent} duel={state} onClose={() => setDossier(false)} />
      )}
    </div>
  )
}

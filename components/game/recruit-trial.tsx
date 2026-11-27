'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { boons } from '@/lib/retainer-boon'
import type { Character, Retainer } from '@/lib/game-data'
import { trialOf, voiceOf, type TrialMeta } from '@/lib/recruit-trial'
import { SanCaiTrial } from './trials/sancai'
import { ChouTrial } from './trials/chou'
import { SanWenTrial } from './trials/sanwen'
import { DuoShuoTrial } from './trials/duoshuo'

/* ── 求贤的一关 ──
   同一个壳，四副题。壳负责：把他摆在你面前、把规则讲一次、把输赢收住。
   题由 lib/recruit-trial 分派 —— 谁考什么，按各人本事来。

   规则只在开门那一刻讲一遍：进门先说清怎么算赢，坐下以后不再打断你。
   三才自带上下两方的牌桌，壳就把自己的抬头让开，免得一件事说两遍。 */

export function RecruitTrial({
  retainer,
  character,
  light,
  sound,
  onQuit,
  onResult,
}: {
  retainer: Retainer
  /** 坐在对面的是你 —— 牌桌上得有两方 */
  character: Character
  /** 六维够：他愿意见你，出的是轻题 */
  light: boolean
  sound: { muted: boolean; volume: number }
  onQuit: () => void
  onResult: (won: boolean) => void
}) {
  const trial = trialOf(retainer.id)
  const voice = voiceOf(retainer.id)
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const [sure, setSure] = useState(false)
  const [seated, setSeated] = useState(false)
  const done = useRef(false)

  const board = trial.id === 'sancai'

  const finish = useCallback(
    (won: boolean) => {
      if (done.current) return
      done.current = true
      playSound(won ? 'stamp' : 'loss', { muted: sound.muted, volume: sound.volume })
      setVerdict(won)
    },
    [sound.muted, sound.volume],
  )

  /* 二次确认只是防手滑 —— 一旦起身，这一趟就算了 */
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 3200)
    return () => clearTimeout(t)
  }, [sure])

  return (
    <div
      role="dialog"
      aria-label={`求贤 · ${trial.name.replace(/\s/g, '')}`}
      className="fixed inset-0 z-[58] flex items-center justify-center bg-ink px-3 py-3 text-paper sm:px-6 sm:py-4"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_54%_at_50%_12%,oklch(0.24_0.02_60/0.5)_0%,oklch(0.1_0.008_50/0.96)_76%)]"
      />

      {/* 案子：牌桌要宽，才看得清牌上的字 */}
      <div
        className="relative flex max-h-full w-full max-w-[min(96vw,64rem)] flex-col border border-paper/10 bg-[oklch(0.115_0.008_52/0.72)] px-3 py-3 shadow-[0_24px_70px_-24px_oklch(0_0_0/0.95)] sm:px-4 sm:py-4"
        /* 牌桌得有一张桌子的高度，不然牌摊不开 */
        style={board ? { height: 'min(76vh, 38rem)' } : undefined}
      >
        {/* 抬头：三才自带牌桌，不重复摆 */}
        {!board && (
          <header className="flex shrink-0 items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Portrait retainer={retainer} />
              <div className="min-w-0">
                <p className="text-[9.5px] tracking-[0.4em] text-paper/30">门 内</p>
                <p className="mt-0.5 font-display text-[18px] leading-tight text-paper">
                  {retainer.name}
                </p>
                <p className="text-[10.5px] text-paper/40">{retainer.title}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="text-right">
                <p className="font-display text-[13px] tracking-[0.16em] text-gold/85">
                  {trial.name}
                </p>
                <p className="mt-0.5 text-[9.5px] tracking-[0.2em] text-paper/30">
                  考 {trial.tests}
                </p>
              </div>
              <span className="grid size-8 place-items-center rounded-[1px] border border-gold/40 font-serif text-[14px] leading-none text-gold/80">
                {trial.seal}
              </span>
            </div>
          </header>
        )}

        {/* 题目 */}
        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col',
            board ? 'mt-0' : 'mt-3 overflow-y-auto',
          )}
        >
          {trial.id === 'sancai' && (
            <SanCaiTrial
              retainer={retainer}
              player={character}
              light={light}
              sound={sound}
              onDone={finish}
            />
          )}
          {trial.id === 'chou' && <ChouTrial light={light} sound={sound} onDone={finish} />}
          {trial.id === 'sanwen' && <SanWenTrial light={light} sound={sound} onDone={finish} />}
          {trial.id === 'duoshuo' && (
            <DuoShuoTrial light={light} sound={sound} onDone={finish} />
          )}
        </div>

        {/* 起身 */}
        <footer className="mt-2 flex shrink-0 items-center justify-between gap-3">
          <span className="text-[10px] tracking-[0.16em] text-paper/20">{trial.name}</span>
          <button
            type="button"
            onClick={() => {
              if (!sure) {
                setSure(true)
                return
              }
              playSound('page', { muted: sound.muted, volume: sound.volume })
              onQuit()
            }}
            className={cn(
              'rounded-sm px-3 py-1.5 text-[11px] transition-colors',
              sure ? 'bg-rust/15 text-rust' : 'text-paper/28 hover:text-paper/55',
            )}
          >
            {sure ? '真的要走？这一趟就白来了' : '门 外 等 着'}
          </button>
        </footer>
      </div>

      {/* 开门先讲规则 —— 讲完这一次，坐下就不再提 */}
      {!seated && (
        <IntroVeil
          trial={trial}
          voice={voice}
          light={light}
          retainer={retainer}
          onSeat={() => {
            playSound('page', { muted: sound.muted, volume: sound.volume })
            setSeated(true)
          }}
        />
      )}

      {/* 收场 */}
      {verdict !== null && (
        <div
          role="dialog"
          aria-label="求贤结果"
          className="absolute inset-0 z-10 flex items-center justify-center bg-ink/92 px-6 backdrop-blur-sm"
        >
          <div className="w-full max-w-md border border-paper/15 bg-ink px-7 py-7 text-center">
            <span
              className={cn(
                'mx-auto grid size-12 place-items-center rounded-[2px] border font-serif text-[22px] leading-none',
                verdict
                  ? 'animate-seal-stamp border-gold/70 text-gold'
                  : 'border-rust/60 text-rust/85',
              )}
            >
              {verdict ? '得' : '失'}
            </span>
            <p className="mt-3 text-[10px] tracking-[0.4em] text-paper/35">
              {verdict ? '入 幕' : '未 至'}
            </p>
            <p className="mt-2 font-serif text-[23px] tracking-[0.16em] text-paper">
              {retainer.name}
            </p>
            <p className="mt-3 text-[13px] leading-[2] text-paper/62">
              {verdict ? voice.won : voice.lost}
            </p>

            {verdict && boons[retainer.id] && (
              <p className="mx-auto mt-3 flex max-w-[22em] items-baseline justify-center gap-2 text-[12.5px] leading-[1.75] text-gold/72">
                <span className="shrink-0 rounded-[1px] border border-gold/35 px-1 font-serif text-[10px] leading-[15px] tracking-[0.1em]">
                  {boons[retainer.id].name}
                </span>
                <span className="text-paper/50">{boons[retainer.id].short}</span>
              </p>
            )}

            <button
              type="button"
              onClick={() => onResult(verdict)}
              className="mt-5 w-full rounded-sm border border-gold/45 py-2.5 text-[13px] tracking-[0.2em] text-gold transition-colors hover:bg-gold/10"
            >
              出 门
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── 开门的这一屏 ──
   他先开口，然后是把规矩摆清：考什么、几局、怎么算你赢。
   说完就散，进桌以后这些字一句都不会再出现。 */
function IntroVeil({
  trial,
  voice,
  light,
  retainer,
  onSeat,
}: {
  trial: TrialMeta
  voice: { open: string; won: string; lost: string }
  light: boolean
  retainer: Retainer
  onSeat: () => void
}) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink/94 px-4 backdrop-blur-sm">
      <div
        className="w-full border border-paper/12 bg-[oklch(0.12_0.008_52)] px-6 py-6 shadow-[0_30px_90px_-30px_oklch(0_0_0/1)] sm:px-9 sm:py-8"
        style={{ maxWidth: 'min(94vw, 40rem)' }}
      >
        {/* 谁、考什么 */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Portrait retainer={retainer} size={44} />
            <div>
              <p className="text-[10px] tracking-[0.42em] text-paper/28">门 内</p>
              <p className="mt-0.5 font-display text-[22px] leading-tight text-paper">
                {retainer.name}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-[17px] tracking-[0.2em] text-gold/85">{trial.name}</p>
            <p className="mt-0.5 text-[10.5px] tracking-[0.24em] text-paper/30">考 {trial.tests}</p>
          </div>
        </div>

        {/* 他开口 */}
        <p className="mt-5 border-l-2 border-gold/35 pl-4 font-serif text-[15.5px] leading-[1.95] text-paper/70">
          {voice.open}
        </p>

        {/* 怎么算赢 —— 这句话是全屏最要紧的一句 */}
        {trial.id === 'sancai' && <SancaiWheel />}

        <p className="mt-4 text-center font-serif text-[16px] tracking-[0.06em] text-gold/85">
          {trial.rule}
        </p>

        <ul className="mt-4 space-y-2">
          {trial.brief.map((line, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-[6px] grid size-[18px] shrink-0 place-items-center rounded-[1px] border border-paper/25 font-serif text-[10px] leading-none text-paper/45">
                {i + 1}
              </span>
              <span className="text-[13.5px] leading-[1.75] text-paper/60">{line}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 border-t border-paper/8 pt-3 text-center text-[11.5px] tracking-[0.12em] text-paper/32">
          {light ? `六维够了，他让一步 —— ${trial.quota.light}` : `六维不够，他考得实 —— ${trial.quota.hard}`}
        </p>

        <button
          type="button"
          onClick={onSeat}
          className="group mt-5 w-full rounded-sm border border-gold/50 bg-gold/[0.06] py-3.5 font-serif text-[16px] tracking-[0.4em] text-gold transition-colors hover:bg-gold/[0.14]"
        >
          入 座
        </button>
      </div>
    </div>
  )
}

/* ── 三才的相克 ──
   君制臣、臣治民、民覆君 —— 三句话画成一圈，比念一遍快。 */
function SancaiWheel() {
  return (
    <svg
      viewBox="0 0 320 132"
      className="mx-auto mt-4 h-[clamp(96px,15vh,132px)] w-auto"
      role="img"
      aria-label="君制臣，臣治民，民覆君"
    >
      <defs>
        <marker
          id="sancai-arrow"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0,1 L8,5 L0,9 z" fill="oklch(0.78 0.1 78 / 0.7)" />
        </marker>
      </defs>

      {/* 三条箭头：君→臣、臣→民、民→君 */}
      <g
        stroke="oklch(0.78 0.1 78 / 0.55)"
        strokeWidth="1.7"
        fill="none"
        markerEnd="url(#sancai-arrow)"
      >
        <path d="M76,88 L128,42" />
        <path d="M192,42 L244,88" />
        <path d="M242,104 L78,104" />
      </g>

      {/* 三个字 */}
      <g fontFamily="'Noto Serif SC', serif" textAnchor="middle">
        <text x="56" y="80" fontSize="34" fill="oklch(0.88 0.1 80)">
          君
        </text>
        <text x="160" y="34" fontSize="34" fill="oklch(0.88 0.1 80)">
          臣
        </text>
        <text x="264" y="80" fontSize="34" fill="oklch(0.88 0.1 80)">
          民
        </text>
      </g>

      {/* 三个动词 */}
      {/* 动词压在箭头上：描一圈底色，线穿过去也认得出 */}
      <g
        fontFamily="'Noto Serif SC', serif"
        textAnchor="middle"
        fontSize="14"
        fill="oklch(0.82 0.08 76 / 0.85)"
        stroke="oklch(0.12 0.008 52)"
        strokeWidth="5"
        paintOrder="stroke"
      >
        <text x="96" y="76">制</text>
        <text x="224" y="76">治</text>
        <text x="160" y="126">覆</text>
      </g>
    </svg>
  )
}

function Portrait({ retainer, size = 44 }: { retainer: Retainer; size?: number }) {
  return retainer.portrait ? (
    <span
      className="relative block shrink-0 overflow-hidden rounded-[2px] ring-1 ring-paper/25"
      style={{ width: size, height: size }}
    >
      <Image
        src={retainer.portrait}
        alt=""
        fill
        sizes={`${size}px`}
        className="object-cover object-top"
        style={{ filter: 'grayscale(0.2) brightness(0.95)' }}
      />
    </span>
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-[2px] bg-paper/5 font-serif leading-none text-paper/60 ring-1 ring-paper/20"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {retainer.seal}
    </span>
  )
}

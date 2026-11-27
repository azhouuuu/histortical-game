'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import type { Character, Retainer } from '@/lib/game-data'
import {
  sancaiHand,
  sancaiFoePick,
  sancaiOf,
  sancaiOutcome,
  sancaiRevealAt,
  sancaiTemper,
  sancaiVerdict,
  type Sancai,
} from '@/lib/recruit-trial'

/* 一 · 三才
   君制臣，臣治民，民覆君。同出一门，不分胜负。

   两人各持五张（君一、臣三、民一），一局一张，出完为止。
   台上摆的是明面：他手上还剩几张、出过什么、惯用哪一路 ——
   但剩下的牌怎么排，得你自己算。
   算得出就赢，算不出就五五开。这就是「谋」。 */

type Round = { no: number; mine: Sancai; his: Sancai; verdict: 'win' | 'lose' | 'draw' }

const HAND = sancaiHand()

/** 五格手牌：哪几格已经打出去了（同名有多张时按先后占格） */
function slotUsed(played: Sancai[]) {
  const used = HAND.map(() => false)
  for (const p of played) {
    const i = HAND.findIndex((k, idx) => k === p && !used[idx])
    if (i >= 0) used[i] = true
  }
  return used
}

/** 手上还剩哪些牌（多重集） */
function remaining(played: Sancai[]) {
  const left = [...HAND]
  for (const p of played) {
    const i = left.indexOf(p)
    if (i >= 0) left.splice(i, 1)
  }
  return left
}

export function SanCaiTrial({
  retainer,
  player,
  light,
  sound,
  onDone,
}: {
  retainer: Retainer
  player: Character
  light: boolean
  sound: { muted: boolean; volume: number }
  onDone: (won: boolean) => void
}) {
  const [rounds, setRounds] = useState<Round[]>([])
  const [locked, setLocked] = useState(false)
  const [fresh, setFresh] = useState(false)
  const over = useRef(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    const list = timers.current
    /* 只清定时器。别在这里把 over 置真 —— 开发模式下 StrictMode 会挂载又卸载一次，
       那个 ref 不会跟着重置，一置真这一桌就再也出不了牌了 */
    return () => list.forEach(clearTimeout)
  }, [])

  const temper = sancaiTemper(retainer.id)
  const revealAt = sancaiRevealAt(light)

  const myPlayed = rounds.map((r) => r.mine)
  const hisPlayed = rounds.map((r) => r.his)
  const myHand = remaining(myPlayed)
  const hisHand = remaining(hisPlayed)

  const scoreMine = rounds.filter((r) => r.verdict === 'win').length
  const scoreHis = rounds.filter((r) => r.verdict === 'lose').length
  const last = rounds.length ? rounds[rounds.length - 1] : null
  const revealed = hisHand.length <= revealAt

  const pick = (key: Sancai) => {
    if (locked || over.current || !myHand.includes(key)) return
    playSound('tap', { muted: sound.muted, volume: sound.volume })

    const hisKey = sancaiFoePick(hisHand, myPlayed[myPlayed.length - 1] ?? null, temper, light)
    const verdict = sancaiVerdict(key, hisKey)
    const next = [...rounds, { no: rounds.length + 1, mine: key, his: hisKey, verdict }]
    const outcome = sancaiOutcome(
      next.filter((r) => r.verdict === 'win').length,
      next.filter((r) => r.verdict === 'lose').length,
      5 - next.length,
    )

    setRounds(next)
    setFresh(true)
    setLocked(true)
    if (verdict === 'lose') playSound('loss', { muted: sound.muted, volume: sound.volume })

    const settle = outcome !== 'going'
    const t = setTimeout(
      () => {
        setFresh(false)
        if (settle) {
          over.current = true
          onDone(outcome === 'won')
          return
        }
        setLocked(false)
      },
      settle ? 1500 : 1150,
    )
    timers.current.push(t)
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-[clamp(6px,1.2vh,14px)]">
      {/* ── 上：他 ── */}
      <Side
        tone="rust"
        label="他"
        name={retainer.name}
        title={retainer.title}
        portrait={retainer.portrait}
        seal={retainer.seal}
        played={hisPlayed}
        score={scoreHis}
        note={`惯用「${sancaiOf(temper).name}」`}
        faceUp={revealed}
        faceNote={revealed && hisHand.length > 0 ? '摊牌' : undefined}
      />

      {/* ── 中：台面 ── */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden border-y border-paper/8 bg-[oklch(0.16_0.012_56/0.5)] px-2 py-[clamp(4px,1vh,12px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_58%_76%_at_50%_50%,oklch(0.42_0.04_68/0.16)_0%,transparent_72%)]"
        />
        {/* 桌沿的四个角 —— 空白才读得成「桌面」，不是「没画完」 */}
        {[
          'left-2 top-2 border-l border-t',
          'right-2 top-2 border-r border-t',
          'left-2 bottom-2 border-l border-b',
          'right-2 bottom-2 border-r border-b',
        ].map((c) => (
          <span
            key={c}
            aria-hidden="true"
            className={cn('pointer-events-none absolute size-[clamp(8px,1.4vh,13px)] border-gold/22', c)}
          />
        ))}

        {last ? (
          <div className="relative flex w-full items-center justify-center gap-[clamp(8px,1.6vw,22px)]">
            <Played card={last.his} who="他出的" tone="rust" fresh={fresh} />

            <div className="flex w-[clamp(120px,17em,238px)] shrink-0 flex-col items-center gap-1">
              <Rounds rows={rounds} />
              <VerdictLine round={last} />
            </div>

            <Played card={last.mine} who="你出的" tone="gold" fresh={fresh} />
          </div>
        ) : (
          <div className="relative text-center">
            <p className="font-serif text-[clamp(15px,2.2vh,19px)] tracking-[0.22em] text-paper/45">
              五张牌，一人一张地出
            </p>
            <p className="mt-[clamp(4px,0.8vh,8px)] text-[clamp(12px,1.5vh,14px)] tracking-[0.1em] text-paper/25">
              他惯用「{sancaiOf(temper).name}」—— 你手上有一张能制住它
            </p>
          </div>
        )}
      </div>

      {/* ── 下：你 ── */}
      <Side
        tone="gold"
        label="你"
        name={player.name}
        title={player.title}
        portrait={player.portrait}
        seal={player.seal}
        played={myPlayed}
        score={scoreMine}
        note="出哪一张"
        playable
        locked={locked}
        onPick={pick}
      />
    </div>
  )
}

/* ── 一方 ──
   左边是人，右边是这一方的五张牌。
   他的牌背面朝上（摊牌时翻过来），你的牌可以点。 */
function Side({
  tone,
  label,
  name,
  title,
  portrait,
  seal,
  played,
  score,
  note,
  faceUp,
  faceNote,
  playable,
  locked,
  onPick,
}: {
  tone: 'gold' | 'rust'
  label: string
  name: string
  title: string
  portrait?: string
  seal: string
  played: Sancai[]
  score: number
  note?: string
  faceUp?: boolean
  faceNote?: string
  playable?: boolean
  locked?: boolean
  onPick?: (k: Sancai) => void
}) {
  const used = slotUsed(played)
  const gold = tone === 'gold'

  return (
    <div
      className={cn(
        'flex shrink-0 items-center gap-[clamp(8px,1.4vw,18px)] rounded-[2px] border px-[clamp(8px,1.2vw,14px)] py-[clamp(6px,1.2vh,12px)]',
        gold
          ? 'border-gold/22 bg-[oklch(0.5_0.06_80/0.07)]'
          : 'border-rust/20 bg-[oklch(0.5_0.06_40/0.05)]',
      )}
    >
      {/* 人 */}
      <div className="flex w-[clamp(112px,15vw,176px)] shrink-0 items-center gap-2">
        <span
          className={cn(
            'relative block size-[clamp(40px,5.4vh,58px)] shrink-0 overflow-hidden rounded-[2px] ring-1',
            gold ? 'ring-gold/35' : 'ring-paper/22',
          )}
        >
          {portrait ? (
            <Image
              src={portrait}
              alt=""
              fill
              sizes="46px"
              className="object-cover object-top"
              style={{ filter: gold ? 'none' : 'grayscale(0.45) brightness(0.86)' }}
            />
          ) : (
            <span className="grid size-full place-items-center bg-paper/5 font-serif text-[clamp(14px,1.9vh,18px)] text-paper/55">
              {seal}
            </span>
          )}
        </span>
        <div className="min-w-0">
          <p className="text-[clamp(8px,1vh,9.5px)] tracking-[0.36em] text-paper/28">{label}</p>
          <p
            className={cn(
              'truncate font-serif text-[clamp(17px,2.2vh,23px)] leading-tight',
              gold ? 'text-paper' : 'text-paper/85',
            )}
          >
            {name}
          </p>
          <p className="truncate text-[clamp(9.5px,1.15vh,11.5px)] leading-tight text-paper/35">
            {title}
          </p>
        </div>
      </div>

      {/* 五张牌 */}
      <div className="flex flex-1 items-center justify-center gap-[clamp(4px,0.7vw,9px)]">
        {HAND.map((card, i) => {
          const gone = used[i]
          const meta = sancaiOf(card)
          const back = !playable && !faceUp && !gone
          const node = (
            <>
              <span
                className={cn(
                  'absolute inset-0',
                  back
                    ? 'bg-[repeating-linear-gradient(48deg,oklch(0.22_0.02_58)_0_2px,oklch(0.14_0.012_54)_2px_4px)]'
                    : gone
                      ? 'bg-transparent'
                      : gold
                        ? 'bg-[oklch(0.26_0.03_76)]'
                        : 'bg-[oklch(0.24_0.025_48)]',
                )}
              />
              {back ? (
                <span className="relative size-[clamp(9px,1.2vh,12px)] rotate-45 border border-paper/20" />
              ) : (
                <span
                  className={cn(
                    'relative font-serif text-[clamp(24px,3.4vh,38px)] leading-none',
                    gone
                      ? 'text-paper/16'
                      : gold
                        ? 'text-gold'
                        : 'text-[oklch(0.8_0.1_42)]',
                  )}
                >
                  {meta.name}
                </span>
              )}
            </>
          )

          return playable ? (
            <button
              key={i}
              type="button"
              disabled={gone || locked}
              onClick={() => onPick?.(card)}
              aria-label={gone ? `${meta.name}已出` : `出${meta.name}：${meta.verb}${sancaiOf(meta.beats).name}`}
              className={cn(
                'relative grid h-[clamp(76px,10.4vh,122px)] w-[clamp(55px,7.6vh,90px)] place-items-center overflow-hidden rounded-[2px] border transition-all duration-200',
                gone
                  ? 'cursor-default border-dashed border-paper/12'
                  : locked
                    ? 'border-paper/12 opacity-45'
                    : 'border-gold/45 hover:-translate-y-[clamp(2px,0.5vh,6px)] hover:border-gold hover:shadow-[0_8px_18px_-8px_oklch(0.82_0.15_82/0.55)]',
              )}
            >
              {node}
              {!gone && !locked && (
                <span className="absolute inset-x-0 bottom-[3px] text-center text-[clamp(7.5px,0.95vh,9.5px)] tracking-[0.04em] text-paper/32">
                  {sancaiOf(meta.beats).name}
                </span>
              )}
            </button>
          ) : (
            <span
              key={i}
              className={cn(
                'relative grid h-[clamp(58px,8vh,96px)] w-[clamp(42px,5.8vh,70px)] place-items-center overflow-hidden rounded-[2px] border',
                gone
                  ? 'border-dashed border-paper/10'
                  : faceUp
                    ? 'border-rust/45'
                    : 'border-paper/12',
              )}
            >
              {node}
            </span>
          )
        })}
      </div>

      {/* 右手：这一方赢了几局 */}
      <div className="flex w-[clamp(74px,9vw,104px)] shrink-0 flex-col items-end gap-1">
        <span className="flex items-center gap-[3px]" aria-label={`${label}已胜 ${score} 局`}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn(
                'size-[clamp(6px,0.85vh,9px)] rotate-45 rounded-[1px] transition-colors',
                i < score
                  ? gold
                    ? 'bg-gold shadow-[0_0_7px_oklch(0.82_0.15_82/0.7)]'
                    : 'bg-rust shadow-[0_0_7px_oklch(0.6_0.16_34/0.65)]'
                  : 'border border-paper/25',
              )}
            />
          ))}
        </span>
        <span className="text-[clamp(9px,1.15vh,11.5px)] tracking-[0.1em] text-paper/32">
          {note}
          {faceNote && <span className="ml-1 text-rust/75">{faceNote}</span>}
        </span>
      </div>
    </div>
  )
}

/* ── 五局的深浅 ──
   一条横杠分五段，金的是你赢的，朱的是他赢的，灰的是平。
   打到哪儿、赢了几局，不用读字。 */
function Rounds({ rows }: { rows: Round[] }) {
  return (
    <span className="flex items-center gap-[clamp(2px,0.35vh,4px)]" aria-label={`已打完 ${rows.length} 局`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const r = rows[i]
        return (
          <span
            key={i}
            className={cn(
              'h-[clamp(4px,0.62vh,6px)] w-[clamp(14px,2vh,22px)] rounded-full transition-colors',
              !r
                ? i === rows.length
                  ? 'bg-paper/45'
                  : 'bg-paper/12'
                : r.verdict === 'win'
                  ? 'bg-gold'
                  : r.verdict === 'lose'
                    ? 'bg-rust'
                    : 'bg-paper/55',
            )}
          />
        )
      })}
    </span>
  )
}

function Played({
  card,
  who,
  tone,
  fresh,
}: {
  card: Sancai
  who: string
  tone: 'gold' | 'rust'
  fresh: boolean
}) {
  const meta = sancaiOf(card)
  return (
    <div className="flex shrink-0 flex-col items-center gap-[clamp(3px,0.7vh,7px)]">
      <span
        className={cn(
          'grid h-[clamp(96px,14.6vh,178px)] w-[clamp(70px,10.6vh,128px)] place-items-center rounded-[2px] border bg-[oklch(0.2_0.02_58)]',
          fresh && 'animate-card-deal',
          tone === 'gold' ? 'border-gold/55' : 'border-rust/50',
        )}
      >
        <span
          className={cn(
            'font-serif text-[clamp(46px,7vh,82px)] leading-none',
            tone === 'gold' ? 'text-gold' : 'text-[oklch(0.8_0.11_40)]',
          )}
        >
          {meta.name}
        </span>
      </span>
      <span className="text-[clamp(8.5px,1.05vh,10.5px)] tracking-[0.2em] text-paper/32">{who}</span>
    </div>
  )
}

function VerdictLine({ round }: { round: Round }) {
  if (round.verdict === 'draw') {
    return (
      <p className="text-center font-serif text-[clamp(16px,2.3vh,22px)] leading-[1.65] text-paper/55">
        都是{sancaiOf(round.mine).name}
        <br />
        <span className="text-paper/40">谁也说不着谁</span>
      </p>
    )
  }
  const win = round.verdict === 'win'
  const strong = win ? round.mine : round.his
  const weak = win ? round.his : round.mine
  return (
    <p
      className={cn(
        'text-center font-serif text-[clamp(16px,2.3vh,22px)] leading-[1.65]',
        win ? 'text-gold' : 'text-rust',
      )}
    >
      {sancaiOf(strong).name}
      {sancaiOf(strong).verb}
      {sancaiOf(weak).name}
      <br />
      <span className={win ? 'text-gold/70' : 'text-rust/70'}>
        {win ? '你赢这一局' : '他赢这一局'}
      </span>
    </p>
  )
}

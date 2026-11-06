'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import {
  beatsIt,
  sancaiCards,
  sancaiFoePick,
  sancaiOf,
  sancaiTemper,
  type Sancai,
} from '@/lib/recruit-trial'

/* 一 · 三才
   君制臣，臣治民，民覆君。同出一门，不分胜负。

   它像石头剪刀布，但不能靠手气 —— 所以台面上留了两样东西：
   他前三手都摊在你的视线里，他身上还带着一个改不掉的偏好。
   读得出来就能赢，读不出来就五五开 —— 这就是「谋」，
   跟牌桌上算他有没有避牌是同一件事。 */

type Round = { mine: Sancai; his: Sancai; verdict: 'win' | 'lose' | 'draw' }

export function SanCaiTrial({
  retainerId,
  light,
  sound,
  onDone,
}: {
  retainerId: string
  light: boolean
  sound: { muted: boolean; volume: number }
  onDone: (won: boolean) => void
}) {
  const target = light ? 2 : 3
  const [score, setScore] = useState({ mine: 0, his: 0 })
  const [mine, setMine] = useState<Sancai[]>([])
  const [his, setHis] = useState<Sancai[]>([])
  const [last, setLast] = useState<Round | null>(null)
  const [locked, setLocked] = useState(false)
  const over = useRef(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    const list = timers.current
    return () => {
      over.current = true
      list.forEach(clearTimeout)
    }
  }, [])

  const pick = (key: Sancai) => {
    if (locked || over.current) return
    playSound('tap', { muted: sound.muted, volume: sound.volume })

    const hisKey = sancaiFoePick(mine, sancaiTemper(retainerId))
    const verdict: Round['verdict'] =
      key === hisKey ? 'draw' : beatsIt(key, hisKey) ? 'win' : 'lose'

    const nextScore = {
      mine: score.mine + (verdict === 'win' ? 1 : 0),
      his: score.his + (verdict === 'lose' ? 1 : 0),
    }

    setLast({ mine: key, his: hisKey, verdict })
    setMine((prev) => [...prev, key])
    setHis((prev) => [...prev, hisKey])
    setScore(nextScore)
    setLocked(true)

    if (verdict === 'lose') playSound('loss', { muted: sound.muted, volume: sound.volume })

    const t = setTimeout(() => {
      if (nextScore.mine >= target) {
        over.current = true
        onDone(true)
        return
      }
      if (nextScore.his >= target) {
        over.current = true
        onDone(false)
        return
      }
      setLocked(false)
      setLast(null)
    }, 1250)
    timers.current.push(t)
  }

  const temper = sancaiOf(sancaiTemper(retainerId))

  return (
    <div className="my-auto flex w-full flex-col items-center justify-center gap-3.5">
      {/* 局分：先到几胜，摊开写 */}
      <div className="flex shrink-0 items-center justify-center gap-8">
        <Score label="你" got={score.mine} target={target} tone="gold" />
        <span aria-hidden="true" className="font-serif text-[13px] text-paper/20">
          对
        </span>
        <Score label="他" got={score.his} target={target} tone="rust" />
      </div>

      {/* 台面：他这一手与你的那一手并置 */}
      <div className="flex min-h-[110px] shrink-0 items-center justify-center gap-3 [@media(max-height:560px)]:min-h-[76px] sm:gap-5">
        {last ? (
          <>
            <Played card={last.his} who="他" tone="rust" />
            <VerdictLine round={last} />
            <Played card={last.mine} who="你" tone="gold" />
          </>
        ) : (
          <div className="max-w-[30em] text-center">
            <p className="font-serif text-[13px] leading-[2] tracking-[0.14em] text-paper/45">
              他这个人出手有定数 —— 十次里有四次是「{temper.name}」，{temper.line}。
            </p>
            <p className="mt-1 text-[11px] leading-[1.9] text-paper/30">
              这是他改不掉的路数。知道这个，你已经先看了一张。
            </p>
          </div>
        )}
      </div>

      {/* 他前三手：读人的全部依据都在这三个字上 */}
      <p className="shrink-0 text-center text-[10.5px] tracking-[0.12em] text-paper/30">
        他出过的：
        {his.length === 0 ? (
          <span className="text-paper/20">还没出过</span>
        ) : (
          <span className="ml-1 space-x-1.5">
            {his.slice(-4).map((k, i) => (
              <span
                key={`${k}-${i}`}
                className={cn(
                  'font-serif text-[12px]',
                  i === his.slice(-4).length - 1 ? 'text-paper/70' : 'text-paper/40',
                )}
              >
                {sancaiOf(k).name}
              </span>
            ))}
          </span>
        )}
      </p>

      {/* 你出哪一张 */}
      <div className="grid w-full shrink-0 grid-cols-3 gap-2">
        {sancaiCards.map((card) => {
          const beats = sancaiOf(card.key).beats
          return (
            <button
              key={card.key}
              type="button"
              disabled={locked}
              onClick={() => pick(card.key)}
              aria-label={`出${card.name}，${card.line}，可${card.verb}${sancaiOf(beats).name}`}
              className={cn(
                'group flex flex-col items-center gap-1 rounded-[2px] border px-2 py-2 transition-all sm:py-3',
                locked
                  ? 'cursor-default border-paper/8 opacity-40'
                  : 'border-paper/18 bg-paper/[0.03] hover:-translate-y-1 hover:border-gold/60 hover:bg-gold/[0.07]',
              )}
            >
              <span className="font-serif text-[23px] leading-none text-paper sm:text-[26px]">
                {card.name}
              </span>
              <span className="text-[10.5px] tracking-[0.08em] text-paper/40">{card.line}</span>
              <span className="mt-0.5 text-[10.5px] text-gold/55">
                {card.verb}
                <span className="text-paper/40">{sancaiOf(beats).name}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Score({
  label,
  got,
  target,
  tone,
}: {
  label: string
  got: number
  target: number
  tone: 'gold' | 'rust'
}) {
  return (
    <span className="flex items-center gap-2">
      <span className="text-[10.5px] tracking-[0.18em] text-paper/40">{label}</span>
      <span className="flex items-center gap-1" aria-label={`${label}已胜 ${got} 局`}>
        {Array.from({ length: target }, (_, i) => (
          <span
            key={i}
            className={cn(
              'size-2 rotate-45 rounded-[1px] transition-colors',
              i < got
                ? tone === 'gold'
                  ? 'bg-gold shadow-[0_0_7px_oklch(0.82_0.15_82/0.75)]'
                  : 'bg-rust shadow-[0_0_7px_oklch(0.6_0.16_34/0.7)]'
                : 'border border-paper/25',
            )}
          />
        ))}
      </span>
    </span>
  )
}

function Played({ card, who, tone }: { card: Sancai; who: string; tone: 'gold' | 'rust' }) {
  const meta = sancaiOf(card)
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span
        className={cn(
          'animate-card-deal grid size-[74px] place-items-center rounded-[2px] border bg-[oklch(0.18_0.02_58)] sm:size-[86px]',
          tone === 'gold' ? 'border-gold/55' : 'border-rust/55',
        )}
      >
        <span
          className={cn(
            'font-serif text-[34px] leading-none sm:text-[40px]',
            tone === 'gold' ? 'text-gold' : 'text-[oklch(0.8_0.11_40)]',
          )}
        >
          {meta.name}
        </span>
      </span>
      <span className="text-[10px] tracking-[0.16em] text-paper/35">{who}</span>
    </div>
  )
}

function VerdictLine({ round }: { round: Round }) {
  if (round.verdict === 'draw') {
    return (
      <p className="max-w-[9em] text-center font-serif text-[12px] leading-[1.9] text-paper/45">
        两家都是{sancaiOf(round.mine).name}——
        <br />
        谁也说不着谁。
      </p>
    )
  }
  const win = round.verdict === 'win'
  const strong = win ? round.mine : round.his
  const weak = win ? round.his : round.mine
  return (
    <p
      className={cn(
        'max-w-[9em] text-center font-serif text-[12px] leading-[1.9]',
        win ? 'text-gold' : 'text-rust',
      )}
    >
      {sancaiOf(strong).name}
      {sancaiOf(strong).verb}
      {sancaiOf(weak).name}
      <br />
      <span className="text-paper/40">{win ? '你赢这一局' : '他赢这一局'}</span>
    </p>
  )
}

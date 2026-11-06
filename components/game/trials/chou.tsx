'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { chou, chouTake } from '@/lib/recruit-trial'

/* 二 · 取筹
   十根筹，轮流取一至三根，取到最后一根的人赢。

   这局有一把钥匙：每轮把自己的取数补成四。找到了，先手必胜；
   找不到，就只能看他一根一根把筹取干净。
   他知道这把钥匙 —— 所以这一关考的不是运气，是你会不会算。

   但他也会走神：轻题时他心不在焉（四次里错一次半），
   重题时他算得很熟。你算得对，他就只能等你自己错。 */

const { rods } = chou

export function ChouTrial({
  light,
  sound,
  onDone,
}: {
  light: boolean
  sound: { muted: boolean; volume: number }
  onDone: (won: boolean) => void
}) {
  const need = light ? 1 : 2
  const blunder = light ? chou.blunder.light : chou.blunder.hard

  const [left, setLeft] = useState(rods)
  const [turn, setTurn] = useState<'me' | 'him'>('me')
  const [score, setScore] = useState({ mine: 0, his: 0 })
  const [round, setRound] = useState(1)
  const [phase, setPhase] = useState<'play' | 'settle'>('play')
  const [winner, setWinner] = useState<'mine' | 'his' | null>(null)
  const [log, setLog] = useState<string[]>([])
  const [hinted, setHinted] = useState(false)
  const over = useRef(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    const list = timers.current
    return () => {
      over.current = true
      list.forEach(clearTimeout)
    }
  }, [])

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms)
    timers.current.push(t)
  }

  const finishRound = (who: 'mine' | 'his') => {
    const next = { ...score, [who]: score[who] + 1 }
    setScore(next)
    setWinner(who)
    setPhase('settle')
    playSound(who === 'mine' ? 'gain' : 'loss', { muted: sound.muted, volume: sound.volume })

    if (who === 'his' && !hinted) setHinted(true)

    later(() => {
      if (over.current) return
      if (next.mine >= need || next.his >= need || round >= 3) {
        over.current = true
        onDone(next.mine >= need)
        return
      }
      setRound((r) => r + 1)
      setLeft(rods)
      setTurn('me')
      setWinner(null)
      setPhase('play')
    }, 1400)
  }

  const take = (n: number) => {
    if (phase !== 'play' || turn !== 'me' || n > left) return
    playSound('tap', { muted: sound.muted, volume: sound.volume })
    const rest = left - n
    setLeft(rest)
    setLog((prev) => [`你取了 ${n} 根`, ...prev].slice(0, 2))
    if (rest === 0) {
      finishRound('mine')
      return
    }
    setTurn('him')
  }

  /* 他取 —— 走一步算一步，但偶尔会走神 */
  useEffect(() => {
    if (phase !== 'play' || turn !== 'him' || over.current) return
    const t = setTimeout(() => {
      const n = chouTake(left, blunder)
      const rest = left - n
      setLeft(rest)
      setLog((prev) => [`他取了 ${n} 根`, ...prev].slice(0, 2))
      playSound('page', { muted: sound.muted, volume: sound.volume })
      if (rest === 0) {
        finishRound('his')
        return
      }
      setTurn('me')
    }, 780)
    timers.current.push(t)
    return () => clearTimeout(t)
  }, [turn, phase, left, blunder])

  return (
    <div className="my-auto flex w-full flex-col justify-center gap-3">
      {/* 局分 */}
      <div className="flex shrink-0 items-center justify-center gap-7">
        <Dots label="你" got={score.mine} target={need} tone="gold" />
        <span className="text-[10.5px] tracking-[0.14em] text-paper/30">
          第 {round} 局
        </span>
        <Dots label="他" got={score.his} target={need} tone="rust" />
      </div>

      {/* 案上那堆筹 —— 剩下的立着，取走的躺下 */}
      <div
        aria-label={`案上还剩 ${left} 根筹`}
        className="flex h-[clamp(64px,17vh,132px)] shrink-0 items-center justify-center gap-[6px] sm:gap-2"
      >
        {Array.from({ length: rods }, (_, i) => {
          const gone = i >= left
          return (
            <span
              key={i}
              className={cn(
                'h-[clamp(46px,12vh,84px)] w-[7px] rounded-[1px] transition-all duration-500 sm:w-[9px]',
                gone
                  ? 'translate-y-3 rotate-[74deg] bg-paper/10'
                  : 'bg-[linear-gradient(to_bottom,oklch(0.8_0.06_78),oklch(0.56_0.06_62))] shadow-[0_2px_6px_oklch(0_0_0/0.5)]',
                i === left - 1 && !gone && left <= 4 && 'bg-gold shadow-[0_0_10px_oklch(0.82_0.15_82/0.7)]',
              )}
            />
          )
        })}
      </div>

      {/* 回响：谁说了一句 */}
      <div aria-live="polite" className="min-h-[46px] shrink-0 text-center">
        {phase === 'settle' ? (
          <p
            className={cn(
              'font-serif text-[13px] tracking-[0.1em]',
              winner === 'mine' ? 'text-gold' : 'text-rust',
            )}
          >
            {winner === 'mine' ? '最后一根落在你手里。' : '最后一根，被他取走了。'}
          </p>
        ) : (
          <>
            <p
              className={cn(
                'text-[11.5px] tracking-[0.1em]',
                turn === 'me' ? 'text-paper/60' : 'text-paper/35',
              )}
            >
              {turn === 'me' ? '该你取 —— 取几根？' : '他在数筹……'}
            </p>
            {log[0] && <p className="mt-0.5 text-[10px] text-paper/25">{log[0]}</p>}
          </>
        )}
        {phase === 'play' && (light || hinted) && (
          <p className="mt-1 text-[10px] leading-[1.7] text-gold/45">
            {light
              ? '他先把话说明白：头一手取两根，往后他取几根，你补到四 —— 这样最后一根一定是他的。'
              : '他每次都把你取的数补成四 —— 你取两根之后，他取几根你就补到四。'}
          </p>
        )}
      </div>

      {/* 取几根 */}
      <div className="grid shrink-0 grid-cols-3 gap-2">
        {[1, 2, 3].map((n) => {
          const usable = phase === 'play' && turn === 'me' && n <= left
          return (
            <button
              key={n}
              type="button"
              disabled={!usable}
              onClick={() => take(n)}
              aria-label={`取 ${n} 根筹`}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-[2px] border py-2.5 transition-all',
                usable
                  ? 'border-paper/18 bg-paper/[0.03] hover:-translate-y-0.5 hover:border-gold/60 hover:bg-gold/[0.07]'
                  : 'border-paper/8 opacity-35',
              )}
            >
              <span className="font-display text-[17px] leading-none text-paper">取 {n}</span>
              <span className="text-[10px] text-paper/35">根</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Dots({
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
              'size-2 rotate-45 rounded-[1px]',
              i < got
                ? tone === 'gold'
                  ? 'bg-gold'
                  : 'bg-rust'
                : 'border border-paper/25',
            )}
          />
        ))}
      </span>
    </span>
  )
}

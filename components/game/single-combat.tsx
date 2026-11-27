'use client'

import { useEffect, useRef, useState } from 'react'
import { Swords } from 'lucide-react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'

/* ── 阵前单挑 ──
   一场仗打到主将下场，是罕见的。所以这一屏只出现在两处：
   虎牢关、洺水。其余战事，你在中军看地图就够了。

   它不考手快，考的是「你敢在多近的地方接」—— 靶区宽窄由你的武力定：
   武力高，看得清、收得住，容错就宽；武力低，只有正中那一下。

   胜负不作数生死，只换一点先手：赢了他开局气力少八，输了你自己少八。 */

const TRIES = 3
const NEED = 2

export function SingleCombat({
  name,
  line,
  myWu,
  foeWu,
  sound,
  onDone,
}: {
  name: string
  line: string
  myWu: number
  foeWu: number
  sound: { muted: boolean; volume: number }
  onDone: (won: boolean) => void
}) {
  /** 靶区宽度：武力差决定容错。十到三十之间，太宽就成了送分 */
  const zone = Math.max(9, Math.min(30, 10 + (myWu - foeWu) * 0.35 + 8))
  const speed = 52 + foeWu * 0.42

  const [pos, setPos] = useState(4)
  const [center, setCenter] = useState(() => 30 + Math.random() * 40)
  const [hits, setHits] = useState(0)
  const [tries, setTries] = useState(0)
  const [mark, setMark] = useState<'hit' | 'miss' | null>(null)
  const [paused, setPaused] = useState(false)
  const dir = useRef(1)
  const posRef = useRef(4)
  const over = useRef(false)

  /* 游标：来回走。速度由对方武力定 —— 他越快，你越难接 */
  useEffect(() => {
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      if (over.current) return
      raf = requestAnimationFrame(tick)
      if (last === 0) last = t
      const dt = Math.min(48, t - last) / 1000
      last = t
      if (paused) return
      let next = posRef.current + dir.current * speed * dt
      if (next >= 100) {
        next = 100
        dir.current = -1
      } else if (next <= 0) {
        next = 0
        dir.current = 1
      }
      posRef.current = next
      setPos(next)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [speed, paused])

  const strike = () => {
    if (paused || over.current) return
    playSound('tap', { muted: sound.muted, volume: sound.volume })

    const p = posRef.current
    const got = Math.abs(p - center) <= zone / 2
    const nextHits = hits + (got ? 1 : 0)
    const nextTries = tries + 1

    setHits(nextHits)
    setTries(nextTries)
    setMark(got ? 'hit' : 'miss')
    setPaused(true)
    if (!got) playSound('loss', { muted: sound.muted, volume: sound.volume })

    setTimeout(() => {
      setMark(null)
      if (nextHits >= NEED || nextTries >= TRIES) {
        over.current = true
        onDone(nextHits >= NEED)
        return
      }
      /* 下一次换个位置，也快一点 */
      setCenter(18 + Math.random() * 64)
      setPaused(false)
    }, 820)
  }

  /* 空格也能出槊 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        strike()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div
      role="dialog"
      aria-label="阵前单挑"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-ink/96 px-5 text-paper backdrop-blur-sm"
    >
      {/* 一整块面板 —— 散在空场上的字，读起来像加载没完成 */}
      <div className="relative w-full max-w-[min(94vw,54rem)] border border-paper/10 bg-[oklch(0.115_0.008_52/0.78)] px-[clamp(20px,3.2vw,52px)] py-[clamp(20px,3vh,40px)] shadow-[0_30px_80px_-30px_oklch(0_0_0/1)]">
        {/* 四角描金：这块地方是「阵前」，不是对话框 */}
        {['left-1.5 top-1.5 border-l border-t', 'right-1.5 top-1.5 border-r border-t', 'left-1.5 bottom-1.5 border-l border-b', 'right-1.5 bottom-1.5 border-r border-b'].map((c) => (
          <span key={c} aria-hidden="true" className={cn('pointer-events-none absolute size-3 border-gold/25', c)} />
        ))}

        {/* 抬头：阵前 · 他的名字 */}
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[linear-gradient(to_right,transparent,oklch(0.72_0.09_76/0.35))]" aria-hidden="true" />
          <span className="text-[clamp(9px,1.2vh,11px)] tracking-[0.5em] text-rust/75">阵 前 · 单 挑</span>
          <span className="h-px flex-1 bg-[linear-gradient(to_left,transparent,oklch(0.72_0.09_76/0.35))]" aria-hidden="true" />
        </div>

        <p className="mt-[clamp(10px,1.6vh,18px)] text-center font-display text-[clamp(30px,5vh,46px)] leading-none tracking-[0.06em] text-paper">
          {name}
        </p>
        <p className="mx-auto mt-[clamp(8px,1.2vh,14px)] max-w-[32em] text-center font-serif text-[clamp(13px,1.85vh,17px)] leading-[1.85] text-paper/58">
          {line}
        </p>

        {/* 轨道：靶区就是他露出来的那半尺，游标是你的槊锋 */}
        <div className="relative mt-[clamp(18px,3.4vh,40px)] h-[clamp(58px,9vh,88px)]">
          <div className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-paper/14" aria-hidden="true" />
          <div
            className="absolute top-1/2 h-[clamp(34px,5.4vh,52px)] -translate-y-1/2 rounded-[2px] border border-gold/40 bg-[linear-gradient(to_bottom,oklch(0.72_0.09_76/0.05),oklch(0.72_0.09_76/0.16),oklch(0.72_0.09_76/0.05))] transition-[left,width] duration-300"
            style={{ left: `${center - zone / 2}%`, width: `${zone}%` }}
          />
          <span
            className="absolute top-1/2 h-[clamp(46px,7.4vh,70px)] w-[2.5px] -translate-y-1/2 bg-[oklch(0.88_0.13_72)] shadow-[0_0_12px_oklch(0.88_0.13_72/0.85)]"
            style={{ left: `${pos}%` }}
          />
          {mark && (
            <span
              className={cn(
                'absolute top-1/2 -translate-y-1/2 font-serif text-[clamp(13px,1.9vh,17px)] tracking-[0.2em]',
                mark === 'hit' ? 'text-gold' : 'text-rust',
              )}
              style={{ left: mark === 'hit' ? `${center}%` : `${pos}%` }}
            >
              {mark === 'hit' ? '中' : '空'}
            </span>
          )}
        </div>

        {/* 两边的底子，摆在台面上 —— 容错宽窄是他和你武力差出来的，得让人算得出 */}
        <div className="mt-[clamp(14px,2.4vh,26px)] grid grid-cols-3 items-center">
          <div className="text-left">
            <p className="text-[clamp(9px,1.15vh,10.5px)] tracking-[0.28em] text-paper/32">你</p>
            <p className="mt-1 font-display text-[clamp(20px,2.8vh,26px)] leading-none tabular-nums text-gold/88">
              {myWu}
              <span className="ml-1 text-[10px] tracking-[0.1em] text-paper/28">武力</span>
            </p>
          </div>
          <div className="flex items-center justify-center gap-[clamp(4px,0.6vh,7px)]" aria-label={`已中 ${hits} 次，共 ${TRIES} 次机会`}>
            {Array.from({ length: TRIES }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'size-[clamp(7px,1vh,10px)] rotate-45 rounded-[1px]',
                  i < hits ? 'bg-gold' : i < tries ? 'bg-paper/20' : 'border border-paper/25',
                )}
              />
            ))}
          </div>
          <div className="text-right">
            <p className="text-[clamp(9px,1.15vh,10.5px)] tracking-[0.28em] text-paper/32">他</p>
            <p className="mt-1 font-display text-[clamp(20px,2.8vh,26px)] leading-none tabular-nums text-rust/85">
              {foeWu}
              <span className="ml-1 text-[10px] tracking-[0.1em] text-paper/28">武力</span>
            </p>
          </div>
        </div>

        <p className="mt-[clamp(8px,1.4vh,14px)] text-center text-[clamp(10px,1.3vh,12px)] tracking-[0.2em] text-paper/30">
          三槊之中中两槊 · 赢了，他开局少八点气力
        </p>

        <button
          type="button"
          onClick={strike}
          className="group mx-auto mt-[clamp(14px,2.6vh,28px)] flex items-center justify-center gap-2.5 rounded-sm border border-rust/50 bg-rust/[0.08] px-[clamp(34px,5vw,64px)] py-[clamp(10px,1.7vh,15px)] font-serif text-[clamp(14px,1.9vh,17px)] tracking-[0.42em] text-[oklch(0.86_0.1_42)] transition-colors hover:bg-rust/[0.18]"
        >
          <Swords className="size-[1.1em] opacity-70" strokeWidth={1.5} aria-hidden="true" />
          接 槊
        </button>
        <p className="mt-[clamp(6px,1vh,10px)] text-center text-[10px] tracking-[0.24em] text-paper/22">空格 / 点击</p>
      </div>
    </div>
  )
}

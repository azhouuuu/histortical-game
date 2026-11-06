'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { sanwen, sanwenNeed, type SanwenQuestion } from '@/lib/recruit-trial'

/* 三 · 三问
   三问三答，敬与疑各记一本账。

   要紧的是：真话不等于硬话。
   最像忠臣的那句「敢说话的」，在这一局里反而是空的 ——
   他听过太多这样的句子了。他要看的是你知不知道自己手里还没有东西。

   所以这一关没有「标准答案」，只有「猜得出他在问什么」。 */

export function SanWenTrial({
  light,
  sound,
  onDone,
}: {
  light: boolean
  sound: { muted: boolean; volume: number }
  onDone: (won: boolean) => void
}) {
  const need = sanwenNeed(light)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [tally, setTally] = useState({ jing: 0, yi: 0 })
  const over = useRef(false)

  useEffect(
    () => () => {
      over.current = true
    },
    [],
  )

  const q: SanwenQuestion = sanwen[index]
  const answer = picked === null ? null : q.answers[picked]

  const choose = (i: number) => {
    if (picked !== null || over.current) return
    const a = q.answers[i]
    playSound(a.jing > a.yi ? 'tap' : 'page', { muted: sound.muted, volume: sound.volume })
    setPicked(i)
    setTally((prev) => ({ jing: prev.jing + a.jing, yi: prev.yi + a.yi }))
  }

  const next = () => {
    if (picked === null) return
    if (index === sanwen.length - 1) {
      over.current = true
      onDone(tally.jing >= need)
      return
    }
    setPicked(null)
    setIndex((i) => i + 1)
  }

  return (
    <div className="my-auto flex w-full flex-col justify-center gap-2">
      {/* 敬 / 疑 两本账 */}
      <div className="flex shrink-0 items-center justify-center gap-6">
        <Meter label="敬" value={tally.jing} max={6} need={need} tone="gold" />
        <Meter label="疑" value={tally.yi} max={6} tone="rust" />
      </div>

      {/* 第几问 */}
      <p className="mt-2 shrink-0 text-center text-[10px] tracking-[0.34em] text-paper/30">
        第 {index + 1} 问 · 共 {sanwen.length} 问
      </p>

      {/* 他问 */}
      <div className="flex min-h-[96px] shrink-0 flex-col justify-center py-1.5 [@media(max-height:560px)]:min-h-[72px]">
        <div className="mx-auto flex max-w-[30em] items-start gap-2.5">
          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-[1px] border border-rust/40 font-serif text-[10px] leading-none text-rust/80">
            问
          </span>
          <p className="font-serif text-[clamp(14px,1.5vw,17px)] leading-[1.95] tracking-[0.02em] text-paper/88">
            {q.q}
          </p>
        </div>

        {/* 他听完之后 */}
        {answer && (
          <div className="animate-float-up mx-auto mt-3 flex max-w-[30em] items-start gap-2.5 border-l border-paper/12 pl-3">
            <p className="text-[12px] leading-[1.95] text-paper/55">{answer.reply}</p>
          </div>
        )}
      </div>

      {/* 三选一 / 或者继续 */}
      {answer ? (
        <div className="shrink-0">
          <p className="mb-2 flex items-center justify-center gap-3 text-[11px]">
            <span className={cn(answer.jing > 0 ? 'text-gold' : 'text-paper/25')}>
              敬 +{answer.jing}
            </span>
            <span className={cn(answer.yi > 0 ? 'text-rust' : 'text-paper/25')}>
              疑 +{answer.yi}
            </span>
          </p>
          <button
            type="button"
            onClick={next}
            className="w-full rounded-sm border border-paper/25 py-2.5 text-[12px] tracking-[0.2em] text-paper/80 transition-colors hover:border-gold/55 hover:text-gold"
          >
            {index === sanwen.length - 1 ? '答 完 了' : '他 还 有 一 问'}
          </button>
        </div>
      ) : (
        <ul className="shrink-0 space-y-1.5">
          {q.answers.map((a, i) => (
            <li key={a.text}>
              <button
                type="button"
                onClick={() => choose(i)}
                className="w-full rounded-[2px] border border-paper/15 bg-paper/[0.02] px-3 py-[7px] text-left text-[12.5px] [@media(max-height:560px)]:py-[5px] leading-[1.7] text-paper/75 transition-all hover:border-gold/50 hover:bg-gold/[0.05] hover:text-paper"
              >
                <span className="mr-2 font-serif text-[11px] text-paper/30">
                  {'甲乙丙'[i]}
                </span>
                {a.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Meter({
  label,
  value,
  max,
  need,
  tone,
}: {
  label: string
  value: number
  max: number
  need?: number
  tone: 'gold' | 'rust'
}) {
  return (
    <span className="flex items-center gap-2">
      <span className="font-serif text-[12px] text-paper/50">{label}</span>
      <span className="flex items-center gap-[3px]">
        {Array.from({ length: max }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-[9px] w-[5px] rounded-[1px] transition-colors',
              i < value
                ? tone === 'gold'
                  ? 'bg-gold'
                  : 'bg-rust'
                : 'bg-paper/12',
              need !== undefined && i === need - 1 && 'ml-1',
            )}
          />
        ))}
      </span>
      <span className="font-mono text-[10.5px] text-paper/45">
        {value}
        {need !== undefined && <span className="text-paper/25">/{need}</span>}
      </span>
    </span>
  )
}

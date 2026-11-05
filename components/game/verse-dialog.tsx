'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { cardById } from '@/lib/cards'

type Q = {
  /** 上句 */
  line: string
  /** 四个选项，第一个是正解 */
  options: [string, string, string, string]
  /** 出处 */
  from: string
  /** 答对之后一句按语 */
  note: string
}

/** 李白的牌不给打出来，得背出来 —— 一牌一题 */
const VERSES: Record<string, Q> = {
  qingping: {
    line: '云想衣裳花想容',
    options: ['春风拂槛露华浓', '一枝红艳露凝香', '名花倾国两相欢', '解释春风无限恨'],
    from: '《清平调·其一》',
    note: '沉香亭北，玄宗与贵妃在赏牡丹。他三首一挥而就 —— 这三首之后，长安再没人敢说他只是个诗人。',
  },
  tuoxie: {
    line: '安能摧眉折腰事权贵',
    options: ['使我不得开心颜', '直挂云帆济沧海', '天生我材必有用', '古来万事东流水'],
    from: '《梦游天姥吟留别》',
    note: '高力士为他脱靴，杨贵妃为他磨墨 —— 传说未必真，但长安三年之后他确实走了。',
  },
  zhangjian: {
    line: '十步杀一人',
    options: ['千里不留行', '事了拂衣去', '深藏身与名', '闲过信陵饮'],
    from: '《侠客行》',
    note: '他写侠客，其实写自己。少年时他真学过剑，也真想过凭一柄剑换一个天下。',
  },
}

export const VERSE_IDS = Object.keys(VERSES)

export function VerseDialog({
  cardId,
  sound,
  onPass,
  onClose,
}: {
  cardId: string
  sound: { muted: boolean; volume: number }
  onPass: () => void
  onClose: () => void
}) {
  const q = VERSES[cardId]
  const card = cardById(cardId)
  const [picked, setPicked] = useState<string | null>(null)
  const [wrong, setWrong] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!q) return null
  const right = picked === q.options[0]
  /* 每次进来把选项打乱，位置固定就等于背位置 */
  const [a, b, c, d] = q.options
  const seed = cardId.length + wrong
  const shuffled = [a, b, c, d]
    .map((text, i) => ({ text, key: (seed * 7 + i * 13) % 11 }))
    .sort((x, y) => x.key - y.key)
    .map((x) => x.text)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`背诗 · ${card?.name ?? ''}`}
      className="fixed inset-x-0 top-0 z-[70] flex h-[100dvh] items-center justify-center bg-ink/88 px-4 backdrop-blur-sm"
    >
      <div className="paper-texture relative w-full max-w-md overflow-hidden rounded-[2px] border-2 border-gold/60 text-ink shadow-[0_30px_80px_-20px_oklch(0_0_0/0.9)]">
        <div className="relative px-6 pt-5 pb-5">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-1 bg-rust" aria-hidden="true" />
            <p className="text-[11px] tracking-[0.4em] text-rust/80">背 诗</p>
            <span className="h-px flex-1 bg-ink/15" />
            <span className="font-display text-[11px] tracking-[0.2em] text-ink/40">{q.from}</span>
          </div>

          <p className="mt-4 font-display text-[13px] tracking-[0.3em] text-ink/45">下一句是</p>
          <p className="mt-1 font-display text-[27px] leading-[1.35] tracking-[0.08em] text-ink">
            {q.line}
            <span className="text-ink/30">，</span>
            <span className="text-ink/25">＿＿＿＿＿</span>
          </p>

          <div className="mt-4 grid gap-2">
            {shuffled.map((text) => {
              const isRight = text === q.options[0]
              const chosen = picked === text
              return (
                <button
                  key={text}
                  type="button"
                  disabled={right}
                  onClick={() => {
                    setPicked(text)
                    if (isRight) {
                      playSound('confirm', sound)
                      setTimeout(onPass, 620)
                    } else {
                      playSound('loss', sound)
                      setWrong((n) => n + 1)
                    }
                  }}
                  className={cn(
                    'rounded-[2px] border px-3.5 py-2.5 text-left font-display text-[15px] tracking-[0.1em] transition-all',
                    chosen && isRight && 'border-gold bg-gold/25 text-ink',
                    chosen && !isRight && 'border-rust bg-rust/15 text-rust line-through',
                    !chosen && 'border-ink/20 text-ink/80 hover:border-ink/45 hover:bg-ink/[0.05]',
                  )}
                >
                  {text}
                </button>
              )
            })}
          </div>

          {right ? (
            <div className="animate-rise mt-4 rounded-[2px] border border-gold/40 bg-gold/[0.08] px-3 py-2.5">
              <p className="flex items-center gap-1.5 font-display text-[13px] tracking-[0.16em] text-rust">
                录下了
                <span className="text-ink/50">·「{card?.name ?? ''}」入牌组</span>
              </p>
              <p className="mt-1.5 text-[12px] leading-[1.75] text-ink/70">{q.note}</p>
            </div>
          ) : (
            <p className="mt-3 text-center text-[11.5px] tracking-[0.14em] text-ink/45">
              {picked ? '不是这一句 —— 再想想' : '选一句接下去'}
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full text-center text-[11px] tracking-[0.2em] text-ink/35 transition-colors hover:text-ink/60"
          >
            先不背了
          </button>
        </div>
      </div>
    </div>
  )
}

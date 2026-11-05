'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'
import { Shield, X } from 'lucide-react'
import { CARD_DOMAINS, guardOf, intentHit, type DuelState, type Opponent } from '@/lib/duel'
import { RESOURCE_LABEL } from '@/lib/paths'
import { cn } from '@/lib/utils'
import { portraitOf } from '@/lib/opponents'
import { InkFace } from './ink-face'
import { intentIcon, signatureOf } from './intent-icon'

/**
 * 敌方详情。
 *
 * 原来这些东西是摊在牌桌上方的：身份一行、三枚性情标签、一段介绍，
 * 再加上气力条，一整个上半个屏幕都是他，牌反而被挤到下面去了。
 * 招揽对局更糟 —— 你得边看门槛边看牌桌，眼前全是字。
 *
 * 现在牌桌只留「名字 + 一条气力」，剩下的收进这里：
 * 想看的时候点开，看完就关，牌桌始终是干净的。
 */
export function OpponentDossier({
  opponent,
  duel,
  onClose,
}: {
  opponent: Opponent
  /** 有牌局时带上气力，没有也能开（求贤页复用） */
  duel?: DuelState | null
  onClose: () => void
}) {
  const signature = signatureOf(opponent)
  const SignatureIcon = intentIcon[signature]
  const guard = guardOf(opponent)

  /* 只挂一次、抓捕获阶段 —— 牌桌那边还有几层也在听 Esc，
     依赖里带内联 onClose 会让监听反复拆装，正好错过按键 */
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeRef.current()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <div
      role="dialog"
      aria-label="敌方详情"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[oklch(0.06_0.006_50/0.82)] p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-full w-full max-w-2xl overflow-y-auto rounded-[3px] border border-rust/35 bg-[oklch(0.175_0.018_45)] shadow-[0_30px_80px_-20px_oklch(0_0_0/0.9)]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 border border-paper/8"
        />

        <button
          type="button"
          aria-label="关闭敌方详情"
          onClick={onClose}
          className="absolute top-2.5 right-2.5 z-10 grid size-8 place-items-center rounded-[2px] border border-paper/15 text-paper/50 transition-colors hover:border-gold/50 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:gap-5 sm:p-5">
          {/* 画像：他长什么样 */}
          <div className="relative h-[150px] w-full shrink-0 overflow-hidden rounded-[2px] border border-rust/25 bg-ink sm:h-[210px] sm:w-[168px]">
            {portraitOf(opponent) ? (
              <Image
                src={portraitOf(opponent) as string}
                alt=""
                fill
                sizes="(max-width: 640px) 90vw, 168px"
                className="object-cover object-top"
                style={{ filter: 'sepia(0.2) saturate(0.9) contrast(1.03)' }}
              />
            ) : (
              <InkFace name={opponent.name} dense />
            )}
            <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,oklch(0.14_0.018_44/0.9),transparent_58%)]" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[9.5px] tracking-[0.34em] text-rust/70">
              <span className="inline-block h-2.5 w-px bg-rust/60" aria-hidden="true" />
              对 手
            </p>
            <h2 className="mt-1 font-display text-[24px] leading-tight tracking-[0.04em] text-paper sm:text-[30px]">
              {opponent.name}
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed tracking-[0.1em] text-paper/65">
              {opponent.title}
            </p>

            <ul className="mt-3 flex flex-wrap items-center gap-1.5">
              <li className="flex items-center gap-1.5 rounded-[2px] border border-rust/55 bg-rust/15 px-2 py-[3px] text-[11px] tracking-[0.1em] text-[oklch(0.89_0.1_48)]">
                <Shield className="size-3 shrink-0" aria-hidden="true" />
                软处
                <span className="font-display text-[13px] leading-none text-[oklch(0.94_0.06_52)]">
                  {RESOURCE_LABEL[opponent.weak]}
                </span>
              </li>
              <li className="flex items-center gap-1 rounded-[2px] border border-paper/20 bg-ink/40 px-2 py-[3px] text-[11px] tracking-[0.1em] text-paper/70">
                <SignatureIcon className="size-3 shrink-0" aria-hidden="true" />
                惯用 {signature}
              </li>
              <li className="flex items-center gap-1 rounded-[2px] border border-paper/20 bg-ink/40 px-2 py-[3px] text-[11px] tracking-[0.1em] text-paper/70">
                每回合 {opponent.perTurn} 手
              </li>
            </ul>

            <p className="mt-3 text-[12.5px] leading-[1.85] text-paper/70">{opponent.brief}</p>

            {/* 六路守备：他哪一路厚，你打哪一路就轻 */}
            <div className="mt-3 border-t border-paper/10 pt-2.5">
              <p className="flex items-baseline justify-between text-[10px] tracking-[0.28em] text-paper/40">
                六 路 守 备
                <span className="tracking-[0.06em] text-paper/25">越厚，你这一路打得越轻</span>
              </p>
              <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                {CARD_DOMAINS.map((domain) => {
                  const value = guard[domain]
                  const soft = RESOURCE_LABEL[opponent.weak] === domain
                  return (
                    <li key={domain} className="flex items-center gap-1.5">
                      <span className={cn('w-4 shrink-0 text-[10.5px]', soft ? 'text-rust' : 'text-paper/55')}>
                        {domain.slice(0, 1)}
                      </span>
                      <span className="relative h-[5px] flex-1 overflow-hidden rounded-[1px] bg-paper/10">
                        <span
                          className={cn(
                            'absolute inset-y-0 left-0',
                            soft ? 'bg-rust/55' : 'bg-[linear-gradient(to_right,oklch(0.52_0.06_50),oklch(0.66_0.07_56))]',
                          )}
                          style={{ width: `${(value / 45) * 100}%` }}
                        />
                      </span>
                      <span className="w-5 shrink-0 text-right text-[10px] tabular-nums text-paper/45">{value}</span>
                    </li>
                  )
                })}
              </ul>
            </div>

            {/* 招式一览：他手里到底有几张牌 */}
            <div className="mt-3 border-t border-paper/10 pt-2.5">
              <p className="text-[10px] tracking-[0.28em] text-paper/40">他 的 招</p>
              <ul className="mt-1.5 flex flex-wrap gap-1">
                {opponent.intents.map((intent, index) => {
                  const Icon = intentIcon[intent.kind]
                  const heavy = intent.target === opponent.weak && !intent.heal
                  return (
                    <li
                      key={`${intent.kind}-${index}`}
                      className="flex items-center gap-1 rounded-[1px] border border-paper/15 bg-ink/40 px-1.5 py-1 text-[11px] text-paper/70"
                    >
                      <Icon className="size-3 shrink-0 text-paper/40" aria-hidden="true" />
                      {intent.kind}
                      <span className="text-paper/30">
                        {intent.heal ? `回气+${intent.heal}` : `伤${intentHit(intent, opponent.weak).final}`}
                      </span>
                      {heavy && (
                        <span className="rounded-[1px] bg-rust/70 px-1 text-[8.5px] leading-[13px] text-[oklch(0.96_0.02_60)]">
                          重
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>

            {duel && (
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-paper/10 pt-2.5 text-[11px] tracking-[0.06em] text-gold/80">
                <span>
                  气力 {duel.hp} / {duel.maxHp}
                </span>
                <span className="h-2 w-px bg-gold/30" aria-hidden="true" />
                <span>溃败线 {duel.breakAt}</span>
                <span className="text-paper/45">打到这里他就退了</span>
              </p>
            )}
          </div>
        </div>

        <p className="border-t border-paper/8 px-4 py-2 text-[10.5px] leading-relaxed tracking-[0.06em] text-paper/38 sm:px-5">
          守备是他这一路的底子：你打这一路，伤害按这个数折。软处那一路他守得最薄，打这里不减伤；
          但他打你的软处也更狠 —— 每回合那几手，多半冲那儿来。
        </p>
      </div>
    </div>
  )
}

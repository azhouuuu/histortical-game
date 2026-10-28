'use client'

import { ScrollText, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  kindName,
  rarityLabel,
  rarityTone,
  ruleBrief,
  ruleLabel,
  type PlayCard,
} from '@/lib/cards'

/**
 * 翻面详览。
 *
 * 牌桌上卡面只留一个数，完整释义在这里 —— 悬停、长按、或键盘聚焦时翻出来看，
 * 不打断出牌节奏。想看全部牌，走右上角的牌库。
 */
export function CardPeek({
  card,
  damage,
  guard,
  onClose,
}: {
  card: PlayCard
  /** 对着眼前这个对手，这一手实际能落多少 */
  damage?: number
  /** 他这一路的守备 */
  guard?: number
  onClose?: () => void
}) {
  const gold = card.kind === 'special'
  const cut =
    card.kind === 'attack' && damage !== undefined && card.damage && damage < card.damage
      ? Math.round((1 - damage / card.damage) * 100)
      : 0

  return (
    <div
      role="dialog"
      aria-label={`${card.name} 详解`}
      className="paper-texture pointer-events-auto relative w-[min(310px,82vw)] overflow-hidden rounded-[2px] border border-gold/70 text-ink shadow-[0_26px_60px_-22px_oklch(0_0_0/0.9)]"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] rounded-[1px] border border-ink/12" />

      <div className="relative px-3 pt-2.5 pb-2.5">
        {/* 抬头：名 + 稀有度 */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-[19px] leading-tight tracking-[0.08em]">{card.name}</h3>
            {card.fullName && (
              <p className="mt-0.5 text-[9px] tracking-[0.1em] text-ink/35">本名 · {card.fullName}</p>
            )}
            <p className="mt-0.5 text-[9px] tracking-[0.14em] text-ink/45">
              {kindName[card.kind]}
              {card.domain ? ` · ${card.domain}` : ''} · {card.era}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span
              className={cn(
                'rounded-[1px] border px-1 py-0.5 text-[9px] tracking-[0.1em]',
                rarityTone[card.rarity],
                card.rarity === 'epic'
                  ? 'text-rust'
                  : card.rarity === 'rare'
                    ? 'text-[oklch(0.55_0.09_70)]'
                    : 'text-ink/55',
              )}
            >
              {rarityLabel[card.rarity]}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="收起详解"
                className="grid size-5 place-items-center rounded-[1px] text-ink/35 transition-colors hover:text-ink/70"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* 三个数：花多少心力、落下多少、是什么牌 */}
        <dl className="mt-2 flex items-center gap-1.5 border-y border-ink/12 py-1.5">
          <div className="flex items-baseline gap-1">
            <dt className="text-[9px] tracking-[0.14em] text-ink/45">心力</dt>
            <dd className="font-display text-[15px] leading-none tabular-nums text-[oklch(0.45_0.13_248)]">
              {card.cost}
            </dd>
          </div>
          <span aria-hidden="true" className="h-3 w-px bg-ink/15" />
          <div className="flex items-baseline gap-1">
            <dt className="text-[9px] tracking-[0.14em] text-ink/45">
              {card.kind === 'heal' ? '回气' : card.kind === 'dodge' ? '闪避' : '伤害'}
            </dt>
            <dd className="font-display text-[15px] leading-none tabular-nums">
              {card.kind === 'heal'
                ? `+${card.heal ?? 0}`
                : card.kind === 'dodge'
                  ? card.heal
                    ? `免击 +${card.heal}`
                    : '免一击'
                  : (damage ?? card.damage ?? 0)}
            </dd>
          </div>
          <span aria-hidden="true" className="h-3 w-px bg-ink/15" />
          <div className="flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0 text-[9px] tracking-[0.14em] text-ink/45">类型</dt>
            <dd className={cn('truncate font-display text-[12px] leading-none', gold ? 'text-[oklch(0.5_0.09_64)]' : 'text-ink/70')}>
              {card.rule ? ruleLabel[card.rule] : kindName[card.kind]}
            </dd>
          </div>
        </dl>

        {/* 对着这个对手，为什么打不出全额 */}
        {card.kind === 'attack' && damage !== undefined && card.damage ? (
          <p className="mt-2 flex items-baseline gap-1.5 text-[10.5px] leading-relaxed text-ink/60">
            <span className="shrink-0 text-ink/40">对眼前这人</span>
            <span className="font-display text-[13px] leading-none tabular-nums text-[oklch(0.48_0.17_30)]">
              {damage}
            </span>
            <span className="text-ink/35">/ 原本 {card.damage}</span>
            {cut > 0 && guard !== undefined ? (
              <span className="text-ink/45">
                · 他{card.domain}守备 {guard}，削去 {cut}%
              </span>
            ) : null}
          </p>
        ) : null}

        {card.rule && (
          <p className="mt-2 border-l-2 border-[oklch(0.62_0.1_74)] pl-2 text-[10.5px] leading-[1.6] text-[oklch(0.4_0.07_62)]">
            {ruleBrief[card.rule]}
          </p>
        )}

        {card.kind === 'dodge' && (
          <p className="mt-2 border-l-2 border-[oklch(0.52_0.12_244)] pl-2 text-[10.5px] leading-[1.6] text-[oklch(0.4_0.08_244)]">
            他出手时才能打出去 —— 心力不够，手里有避牌也躲不开。
          </p>
        )}

        <p className="mt-2 flex gap-1.5 border-t border-ink/12 pt-1.5 text-[10.5px] leading-[1.7] text-ink/60">
          <ScrollText className="mt-0.5 size-3 shrink-0 text-rust/60" aria-hidden="true" />
          <span>{card.lore}</span>
        </p>
      </div>
    </div>
  )
}

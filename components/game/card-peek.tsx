'use client'

import { ScrollText, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { rarityLabel, rarityTone, type PlayCard } from '@/lib/cards'
import { resourceLabel, type ResourceKey } from '@/lib/game-data'
import { RESOURCE_LABEL, domainResource } from '@/lib/paths'

/**
 * 翻面详览。
 *
 * 牌桌上卡面只留数字，完整释义在这里 —— 悬停、长按、或键盘聚焦时翻出来看，
 * 不打断出牌节奏。想看全部牌，走右上角的牌库。
 */
export function CardPeek({ card, onClose }: { card: PlayCard; onClose?: () => void }) {
  const effects = (Object.entries(card.effects ?? {}) as [ResourceKey, number][]).filter(
    ([key]) => key in RESOURCE_LABEL,
  )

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
            <h3 className="font-display text-[18px] leading-tight tracking-[0.04em]">{card.name}</h3>
            <p className="mt-0.5 text-[9px] tracking-[0.16em] text-ink/45">
              {card.type} · {card.domain} · {card.era}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span
              className={cn(
                'rounded-[1px] border px-1 py-0.5 text-[9px] tracking-[0.1em]',
                rarityTone[card.rarity],
                card.rarity === 'epic' ? 'text-rust' : card.rarity === 'rare' ? 'text-[oklch(0.55_0.09_70)]' : 'text-ink/55',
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

        {/* 三个数：花多少、伤多少、破哪手 */}
        <dl className="mt-2 flex items-center gap-1.5 border-y border-ink/12 py-1.5">
          <div className="flex items-baseline gap-1">
            <dt className="text-[9px] tracking-[0.14em] text-ink/45">心力</dt>
            <dd className="font-display text-[15px] leading-none tabular-nums text-primary">{card.cost}</dd>
          </div>
          <span aria-hidden="true" className="h-3 w-px bg-ink/15" />
          <div className="flex items-baseline gap-1">
            <dt className="text-[9px] tracking-[0.14em] text-ink/45">伤其气力</dt>
            <dd className="font-display text-[15px] leading-none tabular-nums">{card.power ?? 0}</dd>
          </div>
          <span aria-hidden="true" className="h-3 w-px bg-ink/15" />
          <div className="flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0 text-[9px] tracking-[0.14em] text-ink/45">可破</dt>
            <dd className="truncate font-display text-[12px] leading-none text-rust">
              {card.counters?.length ? card.counters.join('、') : '—'}
            </dd>
          </div>
        </dl>

        <p className="mt-2 text-[11.5px] leading-[1.7] text-ink/80">{card.text}</p>

        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {effects.map(([key, delta]) => (
            <span
              key={key}
              className={cn(
                'rounded-[1px] border px-1 py-px text-[9.5px] leading-4 tabular-nums',
                delta > 0 ? 'border-gold/60 bg-gold/12 text-ink/75' : 'border-rust/45 bg-rust/8 text-rust',
              )}
            >
              {resourceLabel(key)}
              {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
            </span>
          ))}
          <span className="text-[9px] tracking-[0.06em] text-ink/35">
            属 {RESOURCE_LABEL[domainResource[card.domain]]}
          </span>
        </div>

        <p className="mt-2 flex gap-1.5 border-t border-ink/12 pt-1.5 text-[10.5px] leading-[1.7] text-ink/60">
          <ScrollText className="mt-0.5 size-3 shrink-0 text-rust/60" aria-hidden="true" />
          <span>{card.lore}</span>
        </p>
      </div>
    </div>
  )
}

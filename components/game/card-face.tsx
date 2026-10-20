'use client'

import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  cardTypeTone,
  rarityLabel,
  rarityTone,
  type PlayCard,
  type CardRarity,
} from '@/lib/cards'
import { resourceLabel, type ResourceKey } from '@/lib/game-data'
import { CardArt, CardBackArt } from './card-art'

const rarityGlow: Record<CardRarity, string> = {
  common: '',
  rare: 'shadow-[0_0_0_1px_oklch(0.74_0.09_80/0.35),0_10px_24px_-14px_oklch(0.74_0.09_80/0.6)]',
  epic: 'shadow-[0_0_0_1px_oklch(0.55_0.16_32/0.45),0_14px_30px_-14px_oklch(0.55_0.16_32/0.75)]',
}

export function CardFace({
  card,
  size = 'hand',
  dimmed,
  className,
}: {
  card: PlayCard
  size?: 'hand' | 'grid'
  dimmed?: boolean
  className?: string
}) {
  const effects = Object.entries(card.effects ?? {}) as [ResourceKey, number][]
  const grid = size === 'grid'

  return (
    <span
      className={cn(
        'paper-texture relative isolate flex h-full w-full flex-col overflow-hidden rounded-[3px] border-2 text-ink',
        rarityTone[card.rarity],
        rarityGlow[card.rarity],
        dimmed && 'opacity-50 saturate-50',
        className,
      )}
    >
      {/* 图版：卡面上部一幅横幅水墨，下沿化进纸里 */}
      <span
        aria-hidden="true"
        className={cn('relative block w-full shrink-0 overflow-hidden', grid ? 'h-[35%]' : 'h-[40%]')}
      >
        <CardArt domain={card.domain} seed={card.id} rarity={card.rarity} simple={grid} />
        {/* 下沿压一层纸色，墨色不硬切 */}
        <span className="absolute inset-x-0 bottom-0 h-3 bg-[linear-gradient(to_top,oklch(0.975_0.016_84/0.9),transparent)]" />
      </span>
      {/* 图版下的装裱线：一道细朱线 + 一道淡影 */}
      <span aria-hidden="true" className="relative h-px w-full shrink-0 bg-rust/35" />
      <span aria-hidden="true" className="relative h-[2px] w-full shrink-0 bg-[linear-gradient(to_bottom,oklch(0.5_0.04_66/0.12),transparent)]" />
      {/* 四角压暗，卡面有点像被翻旧了 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_26px_oklch(0.5_0.04_66/0.1)]"
      />
      {/* 刻本双线框 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] rounded-[2px] border border-ink/12"
      />

      {/* 顶上那行（心力 / 局势 / 稀有度）浮在图版上，像卡牌的美术角标 */}
      <span
        className={cn(
          'absolute inset-x-0 top-0 flex items-center justify-between gap-1',
          grid ? 'px-1.5 pt-1.5' : 'px-2.5 pt-2',
        )}
      >
        <span
          className={cn(
            'flex shrink-0 items-center justify-center rounded-full bg-primary font-display leading-none text-primary-foreground shadow-sm',
            grid ? 'size-5 text-[11px]' : 'size-6 text-sm',
          )}
          aria-label={`消耗 ${card.cost} 心力`}
        >
          {card.cost}
        </span>
        <span
          className={cn(
            'flex items-center gap-px font-display leading-none text-primary',
            grid ? 'text-[11px]' : 'text-[12px]',
          )}
          title={`局势 +${card.momentum}`}
        >
          <ArrowUpRight className={grid ? 'size-2.5' : 'size-3'} aria-hidden="true" />
          {card.momentum}
        </span>
        <span
          className={cn(
            'rounded-[2px] border bg-paper/72 leading-4 backdrop-blur-[1px]',
            grid ? 'text-[8px]' : 'text-[9px]',
            card.rarity === 'epic'
              ? 'border-rust/60 text-rust'
              : card.rarity === 'rare'
                ? 'border-gold/70 text-ink/60'
                : 'border-ink/20 text-ink/45',
          )}
        >
          {rarityLabel[card.rarity]}
        </span>
      </span>

      <span
        className={cn(
          'relative shrink-0 px-2.5 font-display leading-tight tracking-wide',
          grid ? 'mt-1 px-1.5 text-[13px]' : 'mt-1.5 text-[16px] sm:mt-2 sm:text-[18px]',
        )}
      >
        {card.name}
      </span>
      <span
        className={cn(
          'relative shrink-0 px-2.5 tracking-[0.18em] text-ink/45',
          grid ? 'mt-0.5 px-1.5 text-[8px]' : 'mt-0.5 text-[9px]',
        )}
      >
        {card.type} · {card.domain}
      </span>

      <span
        className={cn(
          'relative shrink-0 text-ink/70',
          grid
            ? 'mt-1 line-clamp-2 px-1.5 text-[9px] leading-[1.55]'
            : 'mx-2.5 mt-1.5 line-clamp-2 text-[10.5px] leading-[1.6] sm:line-clamp-3 sm:text-[11px]',
        )}
      >
        {card.text}
      </span>
      {grid && (
        <span className="relative mt-1 line-clamp-2 shrink-0 px-1.5 text-[8.5px] leading-[1.55] text-ink/45 [text-shadow:0_0_5px_oklch(0.97_0.02_84/0.9)]">
          {card.lore}
        </span>
      )}

      {!grid && <span aria-hidden="true" className="relative mx-2.5 mt-1.5 h-px shrink-0 bg-ink/10" />}
      <span className={cn('relative mt-auto flex shrink-0 items-end gap-1', grid ? 'flex-wrap px-1.5 pb-1.5' : 'mx-2.5 mt-1 pb-2')}>
        {grid ? (
          <span className="flex flex-wrap gap-0.5">
            {effects.slice(0, 2).map(([key, delta]) => (
              <span
                key={key}
                className={cn(
                  'rounded-[1px] px-0.5 text-[8px] leading-3.5 tabular-nums',
                  delta > 0 ? 'text-ink/55' : 'text-rust',
                )}
              >
                {resourceLabel(key).slice(0, 1)}
                {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
              </span>
            ))}
          </span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {effects.map(([key, delta]) => (
              <span
                key={key}
                className={cn(
                  'rounded-[2px] border px-0.5 py-px text-[9px] leading-4 tabular-nums sm:px-1 sm:text-[9.5px]',
                  delta > 0
                    ? 'border-gold/60 bg-gold/10 text-ink/75'
                    : 'border-rust/40 bg-rust/8 text-rust',
                )}
              >
                {resourceLabel(key)}
                {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
              </span>
            ))}
            {card.draw ? (
              <span className="rounded-[2px] border border-ink/20 px-0.5 py-px text-[9px] leading-4 text-ink/60 sm:px-1 sm:text-[9.5px]">
                抽 {card.draw}
              </span>
            ) : null}
          </span>
        )}
      </span>
    </span>
  )
}

/** 卡背：抽牌堆用 */
export function CardBack({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative isolate flex h-full w-full items-center justify-center overflow-hidden rounded-[3px] border-2 border-gold/50',
        className,
      )}
    >
      <CardBackArt />
      <span className="relative font-display text-2xl text-gold/75 [writing-mode:vertical-rl] [text-shadow:0_0_12px_oklch(0.74_0.09_80/0.45)]">
        史料
      </span>
      <span className="absolute inset-[4px] rounded-[2px] border border-gold/20" />
      <span className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_oklch(0.1_0_0/0.6)]" />
    </span>
  )
}

export function CardTypeTag({ card }: { card: PlayCard }) {
  return (
    <span className={cn('rounded-[2px] border px-1.5 py-0.5 text-[10px] tracking-widest', cardTypeTone[card.type])}>
      {card.type}
    </span>
  )
}

'use client'

import { cn } from '@/lib/utils'
import { rarityTone, type CardDomain, type PlayCard, type CardRarity } from '@/lib/cards'
import { resourceLabel, type ResourceKey } from '@/lib/game-data'
import { RESOURCE_LABEL, domainResource } from '@/lib/paths'
import { CardArt, CardBackArt } from './card-art'

const rarityGlow: Record<CardRarity, string> = {
  common: 'shadow-[0_6px_14px_-8px_oklch(0.1_0_0/0.85)]',
  rare: 'shadow-[0_0_0_1px_oklch(0.74_0.09_80/0.4),0_10px_22px_-12px_oklch(0.74_0.09_80/0.7)]',
  epic: 'shadow-[0_0_0_1px_oklch(0.55_0.16_32/0.5),0_12px_26px_-12px_oklch(0.55_0.16_32/0.8)]',
}

/**
 * 每一维一枚单字印。
 *
 * 牌压在手里只有巴掌大，一行「政治·统率」来不及读；一个字就够 ——
 * 智、政、武、统、魅、意，六路各一枚，扫一眼就知道这一手走的是哪条线。
 */
const domainMark: Record<CardDomain, string> = {
  智力: '智',
  政治: '政',
  武力: '武',
  统率: '统',
  魅力: '魅',
  意志: '意',
}

/** 伤害就是心：能伤他多少气力，做成一枚嵌在牌头的小纸签 */
function DamageMark({ value }: { value: number }) {
  return (
    <span
      className="flex shrink-0 items-baseline gap-[3px] rounded-[1px] border border-[oklch(0.5_0.05_58/0.45)] bg-[oklch(0.962_0.022_84)] px-[3px] py-[2px] font-display leading-none text-[oklch(0.23_0.03_44)] shadow-[0_1px_3px_oklch(0.13_0.02_40/0.5)]"
      title={`伤其气力 ${value}`}
    >
      <span className="text-[15px] tabular-nums">{value}</span>
      {/* 心与数字同高：牌头只有这两样东西会被人扫一眼，别让心缩成一个小点 */}
      <span
        aria-hidden="true"
        className="text-[15px] leading-none text-[oklch(0.55_0.2_28)]"
      >
        ♥
      </span>
    </span>
  )
}

/**
 * 卡面。
 *
 * 对局里用的这一版只留四样东西：哪一路（天头那枚印）、花几点心力（朱印）、
 * 能伤他多少（牌头右端的心）、能破他哪一手（右下小印）。
 * 一段说明文字读不完，也来不及读 —— 牌桌上的牌是兵符，不是词条。
 * 完整释义留给牌库（grid 版）与详览浮层（CardPeek）。
 */
export function CardFace({
  card,
  size = 'hand',
  dimmed,
  highlight,
  className,
}: {
  card: PlayCard
  /** hand：牌桌上的兵符；grid：牌库里的词条 */
  size?: 'hand' | 'grid'
  dimmed?: boolean
  /** 这张牌此刻能化解他的一手 */
  highlight?: boolean
  className?: string
}) {
  const effects = (Object.entries(card.effects ?? {}) as [ResourceKey, number][]).filter(
    ([key]) => key in RESOURCE_LABEL,
  )
  const grid = size === 'grid'
  const counters = card.counters ?? []

  /* ───────────── 牌库版：图 + 名 + 一句效果 + 史识 ───────────── */
  if (grid) {
    return (
      <span
        className={cn(
          'paper-texture group/card relative isolate flex h-full w-full flex-col overflow-hidden rounded-[3px] border-2 text-ink',
          rarityTone[card.rarity],
          rarityGlow[card.rarity],
          dimmed && 'opacity-55 saturate-[0.4]',
          className,
        )}
      >
        <span aria-hidden="true" className="relative block h-[35%] w-full shrink-0 overflow-hidden">
          <span className="absolute inset-0 block" style={{ filter: 'contrast(1.16) saturate(1.18)' }}>
            <CardArt domain={card.domain} seed={card.id} rarity={card.rarity} simple />
          </span>
          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.82_0.05_72/0.28),transparent_58%)]" />
          <span className="absolute inset-x-0 bottom-0 h-4 bg-[linear-gradient(to_top,oklch(0.975_0.016_84/0.95),transparent)]" />
          {/* 领域印：压在画脚，和牌桌版同一套字 */}
          <span className="absolute bottom-1 right-1.5 grid size-[15px] place-items-center rounded-[1px] bg-primary font-display text-[10px] leading-none text-primary-foreground shadow-[0_1px_3px_oklch(0.2_0.02_50/0.4)]">
            {domainMark[card.domain]}
          </span>
        </span>
        <span aria-hidden="true" className="relative h-px w-full shrink-0 bg-rust/40" />

        <span className="absolute inset-x-0 top-0 flex items-start justify-between px-1.5 pt-1.5">
          <span className="relative flex size-5 shrink-0 items-center justify-center font-display text-[11px] leading-none text-primary-foreground">
            <span className="absolute inset-0 rounded-[1px] bg-primary" aria-hidden="true" />
            <span className="relative">{card.cost}</span>
          </span>
          <span className="rounded-[2px] border border-ink/25 bg-paper/80 px-1 py-px font-display leading-none text-ink/85">
            <span className="text-[11px] tabular-nums">{card.power ?? 0}</span>
            <span aria-hidden="true" className="ml-0.5 text-[11px] text-rust">
              ♥
            </span>
          </span>
        </span>

        <span className="relative mt-1 shrink-0 px-1.5 font-display text-[13px] leading-tight tracking-[0.04em]">
          {card.name}
        </span>
        <span className="relative mt-0.5 flex shrink-0 items-center gap-1 px-1.5 text-[8px] tracking-[0.14em] text-ink/45">
          <span className="inline-block h-2 w-px bg-rust/60" aria-hidden="true" />
          {card.type}
          <span className="text-ink/25">·</span>
          {RESOURCE_LABEL[domainResource[card.domain]]}
        </span>

        <span className="relative mt-1 line-clamp-2 shrink-0 px-1.5 text-[9px] leading-[1.55] text-ink/70">
          {card.text}
        </span>
        <span className="relative mt-1 line-clamp-2 shrink-0 px-1.5 text-[8.5px] leading-[1.55] text-ink/45">
          {card.lore}
        </span>

        <span className="relative mt-auto flex shrink-0 flex-wrap gap-0.5 px-1.5 pb-1.5 pt-1">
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
      </span>
    )
  }

  /* ───────────── 牌桌版：兵符 ───────────── */
  return (
    <span
      className={cn(
        'paper-texture group/card relative isolate flex h-full w-full flex-col overflow-hidden rounded-[3px] border-2 text-ink transition-shadow duration-300',
        rarityTone[card.rarity],
        rarityGlow[card.rarity],
        highlight &&
          'shadow-[0_0_0_2px_oklch(0.74_0.09_80/0.9),0_0_26px_-4px_oklch(0.74_0.09_80/0.65)]',
        dimmed && 'opacity-55 saturate-[0.4]',
        className,
      )}
    >
      {/* 天头：这一牌走的是哪一路，压在最上面 */}
      <span className="relative z-10 flex h-[24px] w-full shrink-0 items-center justify-between gap-1 border-b border-[oklch(0.17_0.022_40)] bg-[linear-gradient(to_bottom,oklch(0.37_0.05_44),oklch(0.27_0.04_40))] px-1.5 shadow-[inset_0_1px_0_oklch(0.85_0.05_76/0.2)]">
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            className={cn(
              'grid size-[17px] shrink-0 place-items-center rounded-[1px] font-display text-[12px] leading-none shadow-[0_1px_2px_oklch(0.15_0.04_40/0.6)]',
              highlight
                ? 'bg-[oklch(0.75_0.1_80)] text-[oklch(0.19_0.03_40)]'
                : 'bg-[oklch(0.6_0.155_32)] text-[oklch(0.975_0.02_84)]',
            )}
          >
            {domainMark[card.domain]}
          </span>
          <span className="truncate text-[9.5px] tracking-[0.16em] text-[oklch(0.93_0.025_78)]/75">
            {card.domain}
          </span>
        </span>
        <DamageMark value={card.power ?? 0} />
      </span>

      {/* 图版：横幅水墨，按画幅原比例铺满卡宽 —— 裁一刀就等于毁掉构图 */}
      <span
        aria-hidden="true"
        className="relative block aspect-[200/112] w-full shrink-0 overflow-hidden"
      >
        <span
          className="absolute inset-0 block"
          style={{ filter: 'contrast(1.62) saturate(1.36) brightness(0.9)' }}
        >
          <CardArt domain={card.domain} seed={card.id} rarity={card.rarity} />
        </span>
        {/* 一层极薄的暖色罩：线描本来偏淡，压一层宣纸黄才有墨色 */}
        <span className="pointer-events-none absolute inset-0 bg-[oklch(0.9_0.045_76/0.22)] mix-blend-multiply" />
        {/* 天头一层极淡的赭色，画才不像白纸上的一条线 */}
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.82_0.05_72/0.3),transparent_54%)]" />
        {/* 图版四角压暗，画才有装裱的厚度 */}
        <span className="pointer-events-none absolute inset-0 shadow-[inset_0_0_20px_oklch(0.3_0.05_50/0.3)]" />
        <span className="absolute inset-x-0 bottom-0 h-5 bg-[linear-gradient(to_top,oklch(0.975_0.016_84/0.96),transparent)]" />
      </span>

      {/* 心力朱印：压在图上沿，一局只看这一枚数字 */}
      <span
        className="absolute left-1.5 top-[29px] flex size-7 -rotate-[2deg] items-center justify-center font-display text-[15px] leading-none shadow-[0_2px_7px_oklch(0.1_0_0/0.45)]"
        aria-label={`消耗 ${card.cost} 心力`}
      >
        <span className="absolute inset-0 rounded-[1px] bg-primary" aria-hidden="true" />
        <span
          className="absolute inset-[1.5px] rounded-[1px] border border-primary-foreground/40"
          aria-hidden="true"
        />
        <span className="relative text-primary-foreground">{card.cost}</span>
      </span>

      {/* 装裱线：一道朱线 + 一道淡影 */}
      <span aria-hidden="true" className="relative h-px w-full shrink-0 bg-[oklch(0.56_0.11_40)]" />
      <span aria-hidden="true" className="relative h-[2px] w-full shrink-0 bg-[linear-gradient(to_bottom,oklch(0.5_0.04_66/0.14),transparent)]" />

      {/* 名字 */}
      <span className="relative mt-1 shrink-0 px-2 font-display text-[18px] leading-[1.15] tracking-[0.06em] sm:text-[20px]">
        {card.name}
      </span>

      {/* 底栏：这一牌给国力带来的增减（符号）+ 可破印 */}
      <span className="relative mt-auto flex shrink-0 items-end justify-between gap-1 border-t border-ink/10 px-2 pb-1.5 pt-1">
        <span className="flex flex-wrap items-center gap-1">
          {effects.slice(0, 2).map(([key, delta]) => (
            <span
              key={key}
              className={cn(
                'rounded-[1px] px-0.5 text-[9.5px] leading-4 tabular-nums',
                delta > 0 ? 'text-ink/60' : 'text-rust',
              )}
            >
              <span className="text-[8.5px] tracking-[0.02em]">{resourceLabel(key).slice(0, 1)}</span>
              {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
            </span>
          ))}
          {card.draw ? (
            <span className="text-[9.5px] leading-4 text-ink/45">抽{card.draw}</span>
          ) : null}
        </span>

        {counters.length > 0 && (
          <span
            aria-hidden="true"
            className={cn(
              'shrink-0 rounded-[1px] px-1 py-[1.5px] font-display text-[8.5px] tracking-[0.02em] shadow-[0_1px_3px_oklch(0.1_0_0/0.3)]',
              highlight ? 'bg-primary text-primary-foreground' : 'bg-primary/65 text-primary-foreground/85',
            )}
          >
            破{counters[0]}
            {counters.length > 1 && <span className="opacity-70">+{counters.length - 1}</span>}
          </span>
        )}
      </span>

      {/* 刻本双线框 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] top-[26px] rounded-[2px] border border-ink/12"
      />

      {/* 悬停时一道光扫过卡面，纸有反光才不像贴图 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-[120%] bg-[linear-gradient(105deg,transparent_38%,oklch(1_0_0/0.34)_50%,transparent_62%)] transition-transform duration-[900ms] ease-out group-hover:translate-x-[120%]"
      />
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

'use client'

import { cn } from '@/lib/utils'
import {
  kindGlyph,
  ruleLabel,
  rarityTone,
  type CardKind,
  type PlayCard,
  type CardRarity,
} from '@/lib/cards'
import { CardArt, CardBackArt } from './card-art'

const rarityGlow: Record<CardRarity, string> = {
  common: 'shadow-[0_6px_14px_-8px_oklch(0.1_0_0/0.85)]',
  rare: 'shadow-[0_0_0_1px_oklch(0.74_0.09_80/0.4),0_10px_22px_-12px_oklch(0.74_0.09_80/0.7)]',
  epic: 'shadow-[0_0_0_1px_oklch(0.55_0.16_32/0.5),0_12px_26px_-12px_oklch(0.55_0.16_32/0.8)]',
}

/** 三类基础牌各一色：攻是朱，避是石青，愈是松绿 —— 扫一眼就知道这张牌是干什么的 */
const kindTone: Record<CardKind, { seal: string; value: string; label: string }> = {
  attack: {
    seal: 'bg-[oklch(0.55_0.16_32)] text-[oklch(0.97_0.02_84)]',
    value: 'text-[oklch(0.48_0.17_30)]',
    label: '伤 害',
  },
  dodge: {
    seal: 'bg-[oklch(0.52_0.12_244)] text-[oklch(0.97_0.015_240)]',
    value: 'text-[oklch(0.45_0.12_246)]',
    label: '闪 避',
  },
  heal: {
    seal: 'bg-[oklch(0.5_0.09_150)] text-[oklch(0.97_0.02_150)]',
    value: 'text-[oklch(0.44_0.09_152)]',
    label: '回 气',
  },
  special: {
    seal: 'bg-[oklch(0.62_0.1_74)] text-[oklch(0.99_0.01_90)]',
    value: 'text-[oklch(0.46_0.1_64)]',
    label: '其 势',
  },
}

/** 心力印：石青。和血（朱）分得开 —— 这是这一手要花掉的本钱 */
function CostSeal({ cost, large }: { cost: number; large?: boolean }) {
  return (
    <span
      aria-label={`消耗 ${cost} 心力`}
      className={cn(
        'grid shrink-0 place-items-center rounded-[2px] font-display leading-none tabular-nums shadow-[0_2px_6px_oklch(0.15_0.05_240/0.45)]',
        large ? 'size-[26px] text-[16px]' : 'size-[22px] text-[14px]',
        'text-[oklch(0.97_0.02_240)]',
      )}
      style={{
        backgroundImage:
          'linear-gradient(to bottom, oklch(0.62 0.12 240), oklch(0.46 0.13 250))',
        boxShadow:
          'inset 0 1px 0 oklch(0.85 0.06 230 / 0.55), inset 0 0 0 1px oklch(0.35 0.1 250 / 0.5), 0 2px 6px oklch(0.15 0.05 240 / 0.45)',
      }}
    >
      {cost}
    </span>
  )
}

/** 牌底那一行数值 */
function CardValue({ card, damage }: { card: PlayCard; damage?: number }) {
  /* 对着眼前这人被削掉多少 —— 挂在数字旁边，不占下面那行 */
  const base = card.damage ?? 0
  const cut = damage !== undefined && base > 0 && damage < base ? Math.round((1 - damage / base) * 100) : 0
  const hitValue = (shown: number, tone: string) => (
    <span className="flex items-baseline gap-1">
      <span className={cn('font-display text-[22px] leading-none tabular-nums', tone)}>{shown}</span>
      {cut > 0 && (
        <span className="font-display text-[9px] leading-none text-ink/40">−{cut}%</span>
      )}
    </span>
  )

  if (card.kind === 'attack') {
    return (
      <>
        <span className="text-[9px] tracking-[0.2em] text-ink/40">伤 害</span>
        {hitValue(damage ?? base, kindTone.attack.value)}
      </>
    )
  }
  if (card.kind === 'heal') {
    return (
      <>
        <span className="text-[9px] tracking-[0.2em] text-ink/40">回 气</span>
        <span className={cn('font-display text-[22px] leading-none tabular-nums', kindTone.heal.value)}>
          +{card.heal ?? 0}
        </span>
      </>
    )
  }
  if (card.kind === 'dodge') {
    return (
      <>
        <span className="text-[9px] tracking-[0.2em] text-ink/40">闪 避</span>
        <span className={cn('font-display text-[19px] leading-none', kindTone.dodge.value)}>
          {card.heal ? `免击 +${card.heal}` : '免一击'}
        </span>
      </>
    )
  }
  /* 特殊牌：它照样有伤害或回气，只是还多带一条规矩 —— 先亮数，规矩写在下一行 */
  const hits = base > 0
  const mends = (card.heal ?? 0) > 0
  if (hits) {
    return (
      <>
        <span className="text-[9px] tracking-[0.2em] text-ink/40">伤 害</span>
        {hitValue(damage ?? base, kindTone.special.value)}
      </>
    )
  }
  if (mends) {
    return (
      <>
        <span className="text-[9px] tracking-[0.2em] text-ink/40">回 气</span>
        <span className={cn('font-display text-[22px] leading-none tabular-nums', kindTone.special.value)}>
          +{card.heal ?? 0}
        </span>
      </>
    )
  }
  return (
    <>
      <span className="text-[9px] tracking-[0.2em] text-ink/40">其 势</span>
      <span className={cn('font-display text-[17px] leading-none tracking-[0.04em]', kindTone.special.value)}>
        {card.rule ? ruleLabel[card.rule] : '奇'}
      </span>
    </>
  )
}

/** 底栏第二行：这一手是干什么的，一句话。被削掉多少已经挂在数字旁边，这里不再重复 */
function cardSub(card: PlayCard, _damage?: number) {
  if (card.kind === 'attack') return `${card.domain}牌`
  if (card.kind === 'dodge') return '挡他一次出手'
  if (card.kind === 'heal') return '把自己的气力往回捞'
  return card.rule === 'pierce'
    ? '不可闪避 · 不吃守备'
    : card.rule === 'allIn'
      ? '心力全押 · 一点不留'
      : card.rule === 'lastStand'
        ? '气力越低，这一手越重'
        : card.rule === 'lockout'
          ? '这一回合他不能再闪'
          : '把气力往回捞一把'
}

/**
 * 卡面。
 *
 * 三段，从上到下：名字、图、数值。
 * 牌桌上不摆六维的加减 —— 那些账在人物志里。这里只回答一件事：
 * 这一手要花几点心力，能落下多少。
 *
 * 特殊牌一律鎏金：金边、金箔纹、金字。抽到它的时候，手里会亮一下。
 */
export function CardFace({
  card,
  size = 'hand',
  dimmed,
  highlight,
  damage,
  className,
}: {
  card: PlayCard
  /** hand：牌桌上的兵符；grid：牌库里的词条 */
  size?: 'hand' | 'grid'
  dimmed?: boolean
  /** 这张牌此刻打得出去 */
  highlight?: boolean
  /** 对着眼前这个对手，这一手实际能落多少（不给就用牌面基数） */
  damage?: number
  className?: string
}) {
  const gold = card.kind === 'special'
  const grid = size === 'grid'
  const tone = kindTone[card.kind]

  const art = (
    <span
      aria-hidden="true"
      className="relative block w-full shrink-0 overflow-hidden border-t border-[oklch(0.42_0.04_58/0.2)]"
    >
      <span className="block aspect-[186/100] w-full" style={{ filter: 'saturate(1.35) contrast(1.16) brightness(0.88)' }}>
        <CardArt
          domain={card.domain ?? '统率'}
          seed={card.baseId ?? card.id}
          rarity={card.rarity}
          simple={grid}
        />
      </span>
      <span className="pointer-events-none absolute inset-0 bg-[oklch(0.88_0.05_74/0.12)] mix-blend-multiply" />
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.78_0.06_70/0.22),transparent_50%)]" />
      {/* 图上沿压一道淡墨：不然浅色天空会把牌名区切成一条硬边 */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-[linear-gradient(to_bottom,oklch(0.6_0.04_64/0.34),transparent)]" />
      <span className="pointer-events-none absolute inset-[4px] border border-[oklch(0.42_0.05_58/0.28)]" />
      <span className="pointer-events-none absolute inset-0 shadow-[inset_0_0_18px_oklch(0.3_0.05_50/0.3)]" />
      {gold && (
        <span className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,oklch(0.86_0.12_82/0.22)_0px,oklch(0.86_0.12_82/0.22)_1px,transparent_1px,transparent_6px)] mix-blend-multiply" />
      )}
      {/* 类型印：攻 / 避 / 愈 / 奇，压在画脚 */}
      <span
        className={cn(
          'absolute bottom-1 left-1 grid size-[18px] place-items-center rounded-[1px] font-display text-[12px] leading-none shadow-[0_1px_3px_oklch(0.2_0.02_50/0.45)]',
          tone.seal,
        )}
      >
        {kindGlyph[card.kind]}
      </span>
      {gold && (
        <span className="absolute right-1 bottom-1 rounded-[1px] bg-[linear-gradient(to_bottom,oklch(0.9_0.11_84),oklch(0.74_0.11_76))] px-1 font-display text-[9px] leading-[14px] tracking-[0.1em] text-[oklch(0.27_0.06_56)] shadow-[0_1px_3px_oklch(0.2_0.05_60/0.4)]">
          金
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 h-3 bg-[linear-gradient(to_top,oklch(0.975_0.016_84/0.62),transparent)]" />
    </span>
  )

  const head = (
    <span className="relative flex w-full shrink-0 items-center gap-1.5 px-2 pt-1.5">
      <span
        className={cn(
          'min-w-0 flex-1 truncate font-display leading-[1.1] tracking-[0.06em]',
          grid ? 'text-[13px]' : 'text-[20px] sm:text-[21px]',
          gold ? 'text-[oklch(0.34_0.1_58)]' : 'text-[oklch(0.24_0.02_44)]',
        )}
      >
        {card.name}
      </span>
      <CostSeal cost={card.cost} large={!grid} />
    </span>
  )

  /* ───────────── 牌库版：名 / 图 / 数值 / 释文 ───────────── */
  if (grid) {
    return (
      <span
        className={cn(
          'paper-texture group/card relative isolate flex h-full w-full flex-col overflow-hidden rounded-[3px] border-2 text-ink',
          gold ? 'border-[oklch(0.72_0.13_82)]' : rarityTone[card.rarity],
          gold
            ? 'shadow-[0_0_0_1px_oklch(0.86_0.12_82/0.65),0_10px_24px_-12px_oklch(0.55_0.14_68/0.85)]'
            : rarityGlow[card.rarity],
          dimmed && 'opacity-55 saturate-[0.4]',
          className,
        )}
      >
        {gold && (
          <>
            {/* 金箔底纹：整张牌透一层鎏金，牌库里一眼认得出 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(155deg,oklch(0.95_0.07_86/0.6)_0%,oklch(0.9_0.09_84/0.3)_40%,transparent_66%)] mix-blend-soft-light"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[2px] z-10 rounded-[2px] shadow-[inset_0_0_0_1px_oklch(0.84_0.13_82/0.85),inset_0_0_14px_-6px_oklch(0.88_0.14_80/0.9)]"
            />
          </>
        )}
        {head}
        <span className="mt-1 block w-full shrink-0">{art}</span>
        <span className="relative flex shrink-0 items-baseline justify-between px-1.5 pt-1">
          <CardValue card={card} damage={damage} />
        </span>
        <span className="relative mt-0.5 line-clamp-2 shrink-0 px-1.5 text-[8.5px] leading-[1.5] text-ink/55">
          {cardSub(card, damage)}
        </span>
        <span className="relative mt-auto line-clamp-2 shrink-0 px-1.5 pb-1.5 pt-1 text-[8px] leading-[1.45] text-ink/40">
          {card.lore}
        </span>
      </span>
    )
  }

  /* ───────────── 牌桌版：名 / 图 / 数值 ───────────── */
  return (
    <span
      className={cn(
        'paper-texture group/card relative isolate flex h-full w-full flex-col overflow-hidden rounded-[3px] border-2 text-ink transition-shadow duration-300',
        gold ? 'border-[oklch(0.64_0.1_74)]' : rarityTone[card.rarity],
        gold
          ? 'shadow-[0_0_0_1px_oklch(0.82_0.11_80/0.5),0_14px_32px_-12px_oklch(0.55_0.14_68/0.9)]'
          : rarityGlow[card.rarity],
        highlight && 'shadow-[0_0_0_2px_oklch(0.74_0.09_80/0.85),0_0_24px_-4px_oklch(0.74_0.09_80/0.6)]',
        dimmed && 'opacity-55 saturate-[0.4]',
        className,
      )}
    >
      {/* 金色特殊牌：一层金箔底纹 + 里面再套一道细金框 */}
      {gold && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(155deg,oklch(0.95_0.07_86/0.55)_0%,oklch(0.9_0.08_84/0.26)_38%,transparent_62%)] mix-blend-soft-light"
          />
          <span
            aria-hidden="true"
            className="animate-rule-breathe pointer-events-none absolute inset-[2px] z-20 rounded-[2px] shadow-[inset_0_0_0_1px_oklch(0.84_0.12_82/0.8),inset_0_0_18px_-8px_oklch(0.86_0.13_80/0.9)]"
          />
        </>
      )}

      {head}
      <span className="relative mt-1 block w-full shrink-0">{art}</span>

      {/* 数值区：一张牌只讲一个数 */}
      <span
        className={cn(
          'relative mt-auto flex shrink-0 items-baseline justify-between gap-1 border-t px-2 pt-1 pb-1.5',
          gold ? 'border-[oklch(0.6_0.09_70/0.35)]' : 'border-ink/12',
        )}
      >
        <CardValue card={card} damage={damage} />
      </span>
      <span className="relative -mt-0.5 truncate px-2 pb-1.5 text-[8.5px] leading-none tracking-[0.02em] text-ink/40">
        {cardSub(card, damage)}
      </span>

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

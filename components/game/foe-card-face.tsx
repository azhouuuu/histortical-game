'use client'

import { intentDomain, type FoeStep } from '@/lib/duel'
import { intentIcon } from './intent-icon'
import { CardArt } from './card-art'
import { cn } from '@/lib/utils'

/**
 * 他打过来的那一手 —— 也是一张牌。
 *
 * 和我方牌同一套纸、同一段式（名 / 图 / 数），只换三处认出敌我：
 * 朱红粗边、名字走朱色、右上角一枚「他」印。
 *
 * 出的是什么牌，得等它飞过来才看见 —— 牌桌上从此没有「预告条」这种东西，
 * 所有信息都以牌的形式出现，敌我各一边。
 *
 * size：stage 是牌桌正中那张大的，inline 是招揽对局里塞在行内的小的。
 */
export function FoeCardFace({
  step,
  size = 'stage',
}: {
  step: FoeStep
  size?: 'stage' | 'inline'
}) {
  const heal = step.heal > 0
  const Icon = intentIcon[step.intent.kind]
  const small = size === 'inline'

  return (
    <div
      className={cn(
        'paper-texture relative isolate flex h-full w-full flex-col overflow-hidden rounded-[3px] border-2 text-ink',
        'border-[oklch(0.6_0.16_32)] shadow-[0_0_0_1px_oklch(0.66_0.15_34/0.5),0_18px_42px_-14px_oklch(0.08_0.01_40/0.92)]',
      )}
    >
      {/* 顶上压一道朱：这张不是你的 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-10 bg-[linear-gradient(to_bottom,oklch(0.62_0.17_34/0.18),transparent)]"
      />

      <div className={cn('relative flex shrink-0 items-center gap-1.5', small ? 'px-1.5 pt-1' : 'px-2 pt-1.5')}>
        <span
          className={cn(
            'grid shrink-0 place-items-center rounded-[1px] border border-rust/45 bg-rust/12 text-[oklch(0.44_0.15_32)]',
            small ? 'size-[15px]' : 'size-[20px]',
          )}
        >
          <Icon className={small ? 'size-2.5' : 'size-3.5'} aria-hidden="true" />
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate font-display leading-[1.1] tracking-[0.06em] text-[oklch(0.4_0.15_32)]',
            small ? 'text-[13px]' : 'text-[20px]',
          )}
        >
          {step.intent.kind}
        </span>
        <span
          className={cn(
            'shrink-0 rounded-[1px] bg-[oklch(0.55_0.16_32)] font-display tracking-[0.06em] text-[oklch(0.98_0.015_84)]',
            small ? 'px-[3px] text-[8px] leading-[12px]' : 'px-1 text-[10px] leading-[15px]',
          )}
        >
          他
        </span>
      </div>

      <span
        aria-hidden="true"
        className="relative mt-1 block w-full shrink-0 overflow-hidden border-t border-[oklch(0.48_0.08_36/0.28)]"
      >
        <span
          className="block aspect-[186/100] w-full"
          style={{ filter: 'saturate(1.3) contrast(1.18) brightness(0.84)' }}
        >
          <CardArt domain={intentDomain[step.intent.kind]} seed={step.intent.kind} rarity="common" simple={small} />
        </span>
        <span className="pointer-events-none absolute inset-[4px] border border-[oklch(0.5_0.1_34/0.26)]" />
        <span className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-[linear-gradient(to_bottom,oklch(0.5_0.08_36/0.32),transparent)]" />
        <span className="pointer-events-none absolute inset-0 bg-[oklch(0.62_0.16_32/0.07)] mix-blend-multiply" />
        <span className="pointer-events-none absolute inset-0 shadow-[inset_0_0_18px_oklch(0.32_0.08_40/0.32)]" />
      </span>

      <span
        className={cn(
          'relative mt-auto flex shrink-0 items-baseline justify-between gap-1 border-t border-rust/25',
          small ? 'px-1.5 pt-0.5 pb-1' : 'px-2 pt-1 pb-1.5',
        )}
      >
        <span className={cn('tracking-[0.2em] text-ink/40', small ? 'text-[7.5px]' : 'text-[9px]')}>
          {heal ? '回 气' : '破 你'}
        </span>
        <span
          className={cn(
            'font-display leading-none tabular-nums',
            small ? 'text-[15px]' : 'text-[22px]',
            heal ? 'text-[oklch(0.44_0.09_152)]' : 'text-[oklch(0.48_0.18_30)]',
          )}
        >
          {heal ? `+${step.heal}` : `−${step.damage}`}
        </span>
      </span>
      <span
        className={cn(
          'relative -mt-0.5 truncate tracking-[0.02em] text-ink/45',
          small ? 'px-1.5 pb-1 text-[7.5px]' : 'px-2 pb-1.5 text-[8.5px]',
        )}
      >
        {step.weak ? '打在你的软处 · 多疼四成' : step.intent.reveal}
      </span>
    </div>
  )
}

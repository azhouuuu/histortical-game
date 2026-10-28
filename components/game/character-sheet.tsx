'use client'

import Image from 'next/image'
import { X } from 'lucide-react'
import { useEffect } from 'react'
import { playSound } from '@/lib/audio'
import {
  actOrdinal,
  estatesMeta,
  facultiesMeta,
  type Act,
  type Character,
  type EstateKey,
  type EstateState,
  type FacultyKey,
  type FacultyState,
  type Retainer,
} from '@/lib/game-data'
import { cn } from '@/lib/utils'

/**
 * 人物志。
 *
 * 牌桌上只该有「他、我、两条气力、一手牌」。六维、身外之物、幕府里都有谁 ——
 * 这些是「我这个人现在什么成色」的账，摆在对局里只会挡住牌。
 * 所以它们搬到这一页：随时可查，看完就关，不占牌桌一寸。
 *
 * 六维在这里有两个身份：一是才具（起点给了多少、这一路长了多少），
 * 二是求贤的门槛（差一维，信使就白跑一趟）。
 */
export function CharacterSheet({
  character,
  resources,
  estate,
  retainers,
  act,
  age,
  sound,
  onClose,
}: {
  character: Character
  resources: FacultyState
  estate?: EstateState
  retainers: Retainer[]
  /** 此刻在哪一幕 —— 三幕条上高亮那一段 */
  act: Act
  age?: number
  sound: { muted: boolean; volume: number }
  onClose: () => void
}) {
  useEffect(() => {
    playSound('page', { muted: sound.muted, volume: sound.volume })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, sound.muted, sound.volume])

  const base = character.start
  const estateKeys = Object.keys(estate ?? {}) as EstateKey[]

  return (
    <div
      role="dialog"
      aria-label="人物志"
      className="fixed inset-0 z-[57] flex items-center justify-center bg-ink/88 px-3 py-6 backdrop-blur-sm sm:px-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-full w-full max-w-3xl overflow-y-auto rounded-[2px] border border-gold/30 bg-[oklch(0.13_0.012_48)] px-4 py-4 shadow-[0_30px_80px_-30px_oklch(0_0_0/0.95)] sm:px-6 sm:py-5"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] rounded-[1px] border border-paper/8"
        />

        {/* 抬头 */}
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-[2px] border border-gold/45 bg-ink/60 font-display text-[20px] text-gold/85">
            {character.seal}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[22px] leading-none tracking-[0.06em] text-paper">
              {character.name}
            </h2>
            <p className="mt-1 text-[11px] tracking-[0.16em] text-paper/45">
              {character.className}
              {age ? ` · ${age} 岁` : ''}
              <span className="mx-1.5 text-paper/20">·</span>
              {actOrdinal[act]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="收起人物志"
            className="grid size-7 shrink-0 place-items-center rounded-[1px] text-paper/35 transition-colors hover:text-gold"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* 三幕 */}
        {character.acts && (
          <ol className="mt-3 flex items-center gap-1.5" aria-label="三幕">
            {character.acts.map((name, i) => {
              const ordinal = (i + 1) as Act
              const done = ordinal < act
              const now = ordinal === act
              return (
                <li
                  key={name}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1 rounded-[1px] border px-2 py-1 text-[11px] tracking-[0.14em]',
                    now
                      ? 'border-gold/60 bg-gold/10 text-gold'
                      : done
                        ? 'border-paper/12 bg-paper/[0.03] text-paper/45'
                        : 'border-paper/8 text-paper/25',
                  )}
                >
                  <span className="text-[9px] tracking-[0.02em] opacity-70">
                    {i === 0 ? '起' : i === 1 ? '盛' : '落'}
                  </span>
                  {name}
                </li>
              )
            })}
          </ol>
        )}

        {/* 六维 */}
        <section aria-label="六维才具" className="mt-4">
          <p className="flex items-baseline gap-2 text-[10px] tracking-[0.3em] text-gold/60">
            六 维
            <span className="text-[10px] tracking-[0.02em] text-paper/30">
              才具，也是求贤的门槛
            </span>
          </p>
          <ul className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {facultiesMeta.map(({ key, label, brief }) => {
              const value = Math.max(0, Math.min(100, resources[key as FacultyKey] ?? 0))
              const delta = base ? value - base[key as FacultyKey] : 0
              return (
                <li
                  key={key}
                  className="rounded-[1px] border border-paper/10 bg-paper/[0.02] px-2 py-1.5"
                >
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[12.5px] tracking-[0.06em] text-paper/75">{label}</span>
                    <span className="flex items-baseline gap-1.5">
                      <span className="font-display text-[18px] leading-none tabular-nums text-paper">
                        {value}
                      </span>
                      {delta !== 0 && (
                        <span
                          className={cn(
                            'font-mono text-[9.5px] leading-none',
                            delta > 0 ? 'text-gold/70' : 'text-rust/70',
                          )}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="relative mt-1 block h-[3px] overflow-hidden rounded-[1px] bg-paper/12">
                    <span
                      className="absolute inset-y-0 left-0 bg-[linear-gradient(to_right,oklch(0.72_0.07_78),oklch(0.88_0.055_86))] transition-[width] duration-500"
                      style={{ width: `${value}%` }}
                    />
                  </span>
                  <span className="mt-1 block truncate text-[10px] text-paper/32">{brief}</span>
                </li>
              )
            })}
          </ul>
        </section>

        {/* 身外之物 */}
        {estateKeys.length > 0 && (
          <section aria-label="身外之物" className="mt-3">
            <p className="text-[10px] tracking-[0.3em] text-gold/60">身 外</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {estateKeys.map((key) => {
                const meta = estatesMeta.find((e) => e.key === key)
                return (
                  <li
                    key={key}
                    className="flex min-w-[9rem] flex-1 flex-col gap-0.5 rounded-[1px] border border-paper/10 px-2.5 py-2"
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[12.5px] tracking-[0.06em] whitespace-nowrap text-paper/75">
                        {meta?.label ?? key}
                      </span>
                      <span className="font-display text-[18px] leading-none tabular-nums text-gold/85">
                        {estate?.[key] ?? 0}
                      </span>
                    </span>
                    <span className="text-[10px] text-paper/32">{meta?.brief}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* 幕府 */}
        <section aria-label="幕府" className="mt-3">
          <p className="text-[10px] tracking-[0.3em] text-gold/60">幕 府</p>
          {retainers.length > 0 ? (
            <ul className="mt-1.5 space-y-1">
              {retainers.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center gap-2 rounded-[1px] border border-gold/20 bg-gold/[0.04] px-2.5 py-1.5"
                >
                  <span className="relative block size-8 shrink-0 overflow-hidden rounded-[1px] ring-1 ring-gold/35">
                    {r.portrait ? (
                      <Image
                        src={r.portrait}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-cover object-top"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center bg-ink font-serif text-[13px] leading-none text-gold/70">
                        {r.seal}
                      </span>
                    )}
                  </span>
                  <span className="font-display text-[14px] whitespace-nowrap text-paper/90">
                    {r.name}
                  </span>
                  <span className="hidden text-[10.5px] whitespace-nowrap text-paper/35 sm:inline">
                    {r.title}
                  </span>
                  <span className="ml-auto text-right text-[10.5px] text-gold/60">{r.boon}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 rounded-[1px] border border-dashed border-paper/12 px-2 py-2 text-[11.5px] text-paper/35">
              门前还空着。六维到了他的份上，一封书信就能请动；差一维，就只剩亲自登门。
            </p>
          )}
        </section>

        <p className="mt-3 border-t border-paper/8 pt-2 text-[11px] leading-relaxed text-paper/32">
          六维每一维各是一层甲：他打哪一维，那一维替你挡住一部分，挡不住的才落进气力。
          这一页看完就关 —— 牌桌上不必再算这些。
        </p>
      </div>
    </div>
  )
}

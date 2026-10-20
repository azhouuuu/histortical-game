'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import { characterClasses, charactersOfDynasty, dynasties, type Dynasty } from '@/lib/game-data'
import { cn } from '@/lib/utils'

const ordinals = '壹贰叁肆伍陆'

/** 左侧压墨、右侧留白的横向渐变 —— 文字压在墨上，画留在空处 */
const scrim =
  'linear-gradient(92deg, oklch(0.1 0.012 50 / 0.93) 0%, oklch(0.105 0.012 50 / 0.87) 20%, oklch(0.115 0.012 50 / 0.78) 32%, oklch(0.125 0.012 50 / 0.5) 44%, oklch(0.13 0.012 50 / 0.14) 58%, oklch(0.14 0.012 50 / 0.02) 74%, oklch(0.13 0.012 50 / 0.14) 100%)'
/** 底部再压一点，落款位置的字才不飘 */
const foot = 'linear-gradient(to top, oklch(0.08 0.008 50 / 0.42) 0%, oklch(0.09 0.008 50 / 0.08) 32%, transparent 62%)'

type DynastySelectProps = {
  progress: (dynastyId: string) => { done: number; total: number }
  onSelect: (dynasty: Dynasty) => void
  onLocked: (dynasty: Dynasty) => void
  onBack: () => void
}

export function DynastySelect({ progress, onSelect, onLocked, onBack }: DynastySelectProps) {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-ink text-paper">
      <Image src="/images/menu-bg.png" alt="" fill priority sizes="100vw" className="object-cover opacity-20" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,oklch(0.24_0.03_60/0.8)_0%,oklch(0.13_0.012_50/0.96)_48%,oklch(0.09_0.008_50)_100%)]"
      />
      <div aria-hidden="true" className="paper-texture absolute inset-0 opacity-[0.06] mix-blend-screen" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-4 sm:px-8 sm:py-4">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-1.5 text-sm text-paper/55 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            主界面
          </button>
          <p className="text-[11px] tracking-[0.4em] text-paper/40">卷 首 · 择 朝</p>
          <span className="w-14" aria-hidden="true" />
        </header>

        <div className="mt-4 flex items-end justify-between gap-4 sm:mt-5">
          <div>
            <h1 className="font-display text-[24px] leading-none tracking-wide text-paper sm:text-[30px]">
              择一朝，览一世
            </h1>
            <p className="mt-2 max-w-md text-[12px] leading-relaxed text-paper/45 sm:mt-2.5 sm:text-[13px]">
              帝王执棋、文臣进谏、武将出征、文人立言。同一段岁月，四种活法。
            </p>
          </div>
          <div aria-hidden="true" className="hidden shrink-0 items-center gap-2 pb-1.5 text-gold/40 sm:flex">
            <span className="h-px w-12 bg-current" />
            <span className="size-1.5 rotate-45 bg-primary" />
          </div>
        </div>

        <ol className="mt-4 flex flex-1 flex-col gap-2 sm:mt-4 sm:gap-2">
          {dynasties.map((dynasty, index) => (
            <li key={dynasty.id} className="flex min-h-[112px] flex-1 sm:min-h-[110px]">
              <DynastyRow
                dynasty={dynasty}
                order={index}
                progress={progress(dynasty.id)}
                onSelect={() => (dynasty.available ? onSelect(dynasty) : onLocked(dynasty))}
              />
            </li>
          ))}
        </ol>

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-paper/8 pt-2">
          <p className="text-[10.5px] tracking-[0.2em] text-paper/30">汉 · 唐 · 宋 已开放</p>
          <p className="text-[10.5px] text-paper/25">人物 → 事件 按史事先后解锁，不可越级</p>
        </div>
      </div>
    </main>
  )
}

function DynastyRow({
  dynasty,
  order,
  progress,
  onSelect,
}: {
  dynasty: Dynasty
  order: number
  progress: { done: number; total: number }
  onSelect: () => void
}) {
  const roster = charactersOfDynasty(dynasty.id)
  const locked = !dynasty.available
  const classes = Array.from(new Set(roster.map((c) => c.className))).sort(
    (a, b) => characterClasses.indexOf(a) - characterClasses.indexOf(b),
  )
  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-disabled={locked}
      className={cn(
        'group relative flex h-full w-full flex-col justify-end overflow-hidden rounded-[3px] border text-left transition-[border-color,box-shadow,transform] duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        locked
          ? 'cursor-not-allowed border-paper/10'
          : 'border-paper/15 hover:-translate-y-0.5 hover:border-gold/55 hover:shadow-[0_26px_56px_-30px_rgba(0,0,0,0.95)]',
      )}
    >
      {/* 一朝的山水 */}
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <Image
          src={dynasty.image}
          alt=""
          fill
          priority={order < 2}
          sizes="(max-width: 1024px) 100vw, 1024px"
          style={{ objectPosition: dynasty.focus }}
          className={cn(
            'object-cover transition-[transform,filter] duration-[1600ms] ease-out',
            dynasty.flip && 'scale-x-[-1]',
            locked ? 'opacity-75 saturate-[0.55] brightness-[0.92]' : 'group-hover:scale-[1.035]',
          )}
        />
      </span>
      <span aria-hidden="true" className="absolute inset-0 bg-ink/62 sm:hidden" />
      <span aria-hidden="true" className="absolute inset-0 hidden sm:block" style={{ background: scrim }} />
      <span aria-hidden="true" className="absolute inset-0" style={{ background: foot }} />
      <span aria-hidden="true" className="paper-texture absolute inset-0 opacity-[0.05] mix-blend-overlay" />

      {/* 朝代的颜色，一条竖标 */}
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 w-[2px] transition-opacity duration-500', locked ? 'opacity-30' : 'opacity-80')}
        style={{ background: dynasty.accent }}
      />
      {/* 内框：像装裱的绫边 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[4px] rounded-[1px] border border-paper/8 transition-colors duration-500 group-hover:border-gold/20"
      />

      {/* 序号 */}
      <span
        aria-hidden="true"
        className="absolute top-2.5 right-3 z-10 font-display text-[10px] tracking-[0.18em] text-paper/35 transition-colors duration-500 group-hover:text-gold/70 sm:right-6 sm:text-[11px]"
      >
        {ordinals[order]}
      </span>

      <div className="relative z-10 max-w-[88%] px-4 pt-2 pb-2.5 sm:max-w-[44%] sm:px-6 sm:pt-2.5 sm:pb-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-[25px] leading-none text-paper sm:text-[30px]">{dynasty.fullName}</h2>
          {locked ? (
            <span className="flex items-center gap-1 rounded-[2px] border border-paper/20 px-1.5 py-0.5 text-[9.5px] tracking-[0.14em] text-paper/45">
              <Lock className="size-2.5" aria-hidden="true" />
              筹备中
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="h-px w-6 bg-gold/45 transition-all duration-500 group-hover:w-12 group-hover:bg-gold"
            />
          )}
        </div>

        <p className="mt-1.5 line-clamp-1 font-display text-[12px] leading-relaxed text-paper/70 sm:text-[13px]">
          {dynasty.tagline}
        </p>

        <div className="mt-2 flex items-center gap-2 border-t border-paper/10 pt-1.5 text-[10px] text-paper/50 sm:text-[10.5px]">
          <span className="font-display tracking-[0.12em] text-paper/60 tabular-nums">{dynasty.years}</span>
          <span aria-hidden="true" className="h-2 w-px bg-paper/20" />
          {locked ? (
            <span>剧本撰写中</span>
          ) : (
            <>
              <span className="flex flex-wrap gap-x-2">
                {classes.map((cls) => (
                  <span key={cls}>
                    {cls}
                    <span className="ml-0.5 text-paper/30 tabular-nums">
                      {roster.filter((c) => c.className === cls).length}
                    </span>
                  </span>
                ))}
              </span>
              {progress.done > 0 && (
                <span className="ml-auto text-gold/75 tabular-nums">
                  已涉 {progress.done}/{progress.total}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* 入朝的箭头 */}
      {!locked && (
        <span
          aria-hidden="true"
          className="absolute right-3 bottom-3 z-10 flex size-7 items-center justify-center rounded-full border border-gold/45 bg-ink/55 text-gold/85 backdrop-blur-sm transition-all duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-ink sm:right-5 sm:bottom-4 sm:size-8"
        >
          <ArrowRight className="size-3.5 transition-transform duration-500 group-hover:translate-x-0.5" />
        </span>
      )}

      {/* 卷底进度：一条极细的金线 */}
      {!locked && pct > 0 && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-gold/70 transition-opacity duration-500"
          style={{ width: `${pct}%` }}
        />
      )}
    </button>
  )
}

'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import { characterClasses, charactersOfDynasty, dynasties, type Dynasty } from '@/lib/game-data'
import { cn } from '@/lib/utils'

type DynastySelectProps = {
  progress: (dynastyId: string) => { done: number; total: number }
  onSelect: (dynasty: Dynasty) => void
  onLocked: (dynasty: Dynasty) => void
  onBack: () => void
}

export function DynastySelect({ progress, onSelect, onLocked, onBack }: DynastySelectProps) {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-ink text-paper">
      <Image src="/images/menu-bg.png" alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,oklch(0.26_0.03_60/0.72)_0%,oklch(0.14_0.01_50/0.94)_45%,oklch(0.1_0.008_50)_100%)]"
      />
      <div aria-hidden="true" className="paper-texture absolute inset-0 opacity-[0.07] mix-blend-screen" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-5 sm:px-8 sm:py-7">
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

        <div className="mt-8 text-center sm:mt-11">
          <h1 className="font-display text-4xl leading-none tracking-wide text-paper sm:text-5xl">
            择一朝，览一世
          </h1>
          <div aria-hidden="true" className="mt-4 flex items-center justify-center gap-3 text-gold/40">
            <span className="h-px w-10 bg-current" />
            <span className="size-1.5 rotate-45 bg-primary" />
            <span className="h-px w-10 bg-current" />
          </div>
          <p className="mx-auto mt-3.5 max-w-lg text-[13px] leading-relaxed text-paper/50">
            每一朝各有其人：帝王执棋、文臣进谏、武将出征、文人立言。同一段岁月，四种活法。
          </p>
        </div>

        <ol className="mt-7 grid flex-1 grid-cols-2 gap-2.5 sm:mt-10 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {dynasties.map((dynasty, index) => (
            <li
              key={dynasty.id}
              className={cn(
                'flex',
                index === dynasties.length - 1 && dynasties.length % 2 === 1 && 'col-span-2 sm:col-span-1',
              )}
            >
              <DynastyCard
                dynasty={dynasty}
                order={index}
                progress={progress(dynasty.id)}
                onSelect={() => (dynasty.available ? onSelect(dynasty) : onLocked(dynasty))}
              />
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-col items-center gap-1.5">
          <p className="text-[11px] tracking-[0.25em] text-paper/30">
            汉 · 唐 · 宋 已开放 &nbsp;|&nbsp; 秦 · 明 筹备中
          </p>
          <p className="text-[11px] text-paper/25">人物 → 事件 按史事先后解锁，不可越级</p>
        </div>
      </div>
    </main>
  )
}

function DynastyCard({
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

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-disabled={locked}
      className={cn(
        'group relative flex w-full flex-col overflow-hidden rounded-sm border text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        locked
          ? 'cursor-not-allowed border-paper/10 opacity-55 hover:opacity-70'
          : 'border-paper/15 hover:-translate-y-1.5 hover:border-gold/70 hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,0.9)]',
      )}
    >
      <span style={{ background: dynasty.glow }} aria-hidden="true" className="absolute inset-0" />
      <span
        aria-hidden="true"
        className="absolute inset-[3px] rounded-[2px] border border-paper/8 transition-colors group-hover:border-gold/25"
      />

      {/* 朝代大字水印 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[28%] select-none text-center font-display text-[5.5rem] leading-none transition-all duration-500 group-hover:top-[25%] sm:text-[6.5rem]"
        style={{ color: dynasty.accent, opacity: 0.22 }}
      >
        {dynasty.name}
      </span>

      <div className="relative z-10 flex items-start justify-between px-3.5 pt-3">
        <span className="font-display text-[11px] tracking-[0.15em] text-paper/45 tabular-nums">
          {dynasty.years}
        </span>
        <span className="font-display text-[11px] text-gold/40">{'壹贰叁肆伍陆'[order]}</span>
      </div>

      <div className="relative z-10 mt-auto flex flex-col gap-2.5 px-3.5 pt-16 pb-3.5">
        <div className="flex items-end justify-between gap-2">
          <h2 className="font-display text-2xl leading-none text-paper">{dynasty.fullName}</h2>
          {locked ? (
            <span className="flex items-center gap-1 rounded-[2px] border border-paper/20 px-1.5 py-0.5 text-[10px] tracking-widest text-paper/45">
              <Lock className="size-2.5" aria-hidden="true" />
              筹备中
            </span>
          ) : progress.done > 0 ? (
            <span className="text-[10px] tracking-widest text-gold/80 tabular-nums">
              {progress.done}/{progress.total}
            </span>
          ) : null}
        </div>

        <p className="line-clamp-2 text-[11px] leading-relaxed text-paper/50">{dynasty.tagline}</p>

        <div className="flex items-center justify-between border-t border-paper/10 pt-2.5">
          <span className="flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] text-paper/40">
            {locked ? (
              <span>尚未开放</span>
            ) : (
              Array.from(new Set(roster.map((c) => c.className)))
                .sort((a, b) => characterClasses.indexOf(a) - characterClasses.indexOf(b))
                .map((cls) => (
                  <span key={cls}>
                    {cls} {roster.filter((c) => c.className === cls).length}
                  </span>
                ))
            )}
          </span>
          {!locked && (
            <ArrowRight
              className="size-3.5 text-paper/30 transition-all group-hover:translate-x-0.5 group-hover:text-gold"
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </button>
  )
}

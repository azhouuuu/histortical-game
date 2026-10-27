'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import {
  charactersOfPeriod,
  dynasties,
  laterDynasties,
  primaryDynasty,
  tangPeriodInfo,
  tangPeriods,
  type Dynasty,
  type TangPeriod,
} from '@/lib/game-data'
import { cn } from '@/lib/utils'

/* ── 择朝页 ──
   原先这里并排五个朝代，每个朝代三个人 —— 摊子铺得开，哪一处都浅。
   现在只做大唐，把「一个朝代」当成四段来读：
   初唐的刀兵、盛唐的诗酒、中唐的藩镇、晚唐的残照。
   一条长卷四段取景，同一张画从左往右翻，越往后越暗。

   其他朝代不删，收进卷底的「后续卷」—— 它们还会来，只是不是现在。 */

/** 四期各自的色 —— 越往后越冷、越淡 */
const periodInk: Record<TangPeriod, { accent: string; bar: string; filter: string; veil: string }> = {
  初唐: {
    accent: 'oklch(0.7 0.16 42)',
    bar: 'linear-gradient(to right, oklch(0.62 0.18 40), oklch(0.76 0.14 55))',
    filter: 'saturate(1.15) brightness(1.02) contrast(1.08) hue-rotate(-6deg)',
    veil: 'linear-gradient(100deg, oklch(0.12 0.03 35 / 0.9) 0%, oklch(0.13 0.02 40 / 0.3) 42%, oklch(0.14 0.02 45 / 0.04) 100%)',
  },
  盛唐: {
    accent: 'oklch(0.86 0.13 88)',
    bar: 'linear-gradient(to right, oklch(0.8 0.15 84), oklch(0.93 0.08 96))',
    filter: 'saturate(1.35) brightness(1.3) contrast(0.96) sepia(0.04)',
    veil: 'linear-gradient(100deg, oklch(0.16 0.04 70 / 0.72) 0%, oklch(0.22 0.04 75 / 0.16) 44%, oklch(0.26 0.05 80 / 0) 100%)',
  },
  中唐: {
    accent: 'oklch(0.64 0.09 46)',
    bar: 'linear-gradient(to right, oklch(0.52 0.07 42), oklch(0.7 0.09 54))',
    filter: 'saturate(0.66) brightness(0.82) contrast(1.14) sepia(0.3)',
    veil: 'linear-gradient(100deg, oklch(0.1 0.02 40 / 0.92) 0%, oklch(0.11 0.015 45 / 0.44) 44%, oklch(0.12 0.01 50 / 0.1) 100%)',
  },
  晚唐: {
    accent: 'oklch(0.6 0.06 240)',
    bar: 'linear-gradient(to right, oklch(0.44 0.05 235), oklch(0.62 0.06 245))',
    filter: 'saturate(0.26) brightness(0.6) contrast(1.22) hue-rotate(-22deg)',
    veil: 'linear-gradient(100deg, oklch(0.08 0.015 235 / 0.94) 0%, oklch(0.085 0.012 240 / 0.56) 44%, oklch(0.09 0.01 245 / 0.18) 100%)',
  },
}

/** 一条长卷里，这一期的取景从左往右挪 */
const focusAt: Record<TangPeriod, string> = {
  初唐: '12% 52%',
  盛唐: '38% 50%',
  中唐: '64% 54%',
  晚唐: '88% 56%',
}

const scrim =
  'linear-gradient(92deg, oklch(0.09 0.012 50 / 0.9) 0%, oklch(0.1 0.012 50 / 0.78) 20%, oklch(0.11 0.012 50 / 0.56) 36%, oklch(0.12 0.012 50 / 0.2) 56%, oklch(0.13 0.012 50 / 0.02) 76%, oklch(0.13 0.012 50 / 0.12) 100%)'

type DynastySelectProps = {
  progress: (dynastyId: string) => { done: number; total: number }
  completed: Record<string, number[]>
  onSelect: (dynasty: Dynasty, period: TangPeriod) => void
  onLocked: (dynasty: Dynasty) => void
  onBack: () => void
}

export function DynastySelect({ progress, completed, onSelect, onLocked, onBack }: DynastySelectProps) {
  const main = primaryDynasty()
  const later = laterDynasties()
  const total = progress(main.id)

  return (
    <main className="relative min-h-dvh overflow-hidden bg-ink text-paper">
      <Image
        src={main.image}
        alt=""
        fill
        priority
        sizes="100vw"
        className="scale-[1.04] object-cover opacity-25 blur-[2px]"
        style={{ objectPosition: '46% 50%' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-8%,oklch(0.26_0.035_62/0.72)_0%,oklch(0.12_0.012_50/0.95)_52%,oklch(0.085_0.008_50)_100%)]"
      />
      <div aria-hidden="true" className="paper-texture absolute inset-0 opacity-[0.06] mix-blend-screen" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-4 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-1.5 text-sm text-paper/55 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            主界面
          </button>
          <p className="text-[11px] tracking-[0.4em] text-paper/40">卷 首 · 择 期</p>
          <span className="w-14" aria-hidden="true" />
        </header>

        {/* ── 卷首：一个朝代，四副面孔 ── */}
        <div className="mt-3 flex items-end justify-between gap-4 sm:mt-4">
          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="font-display text-[34px] leading-none tracking-[0.06em] text-paper sm:text-[42px]">
                大 唐
              </h1>
              <span className="text-[11px] tracking-[0.32em] text-gold/70">618 — 907</span>
            </div>
            <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-paper/50 sm:text-[13px]">
              只做一朝，往深里做。四期各有各的题目：谁在立国、谁在写诗、谁在收拾残局。
            </p>
          </div>
          <div className="hidden shrink-0 flex-col items-end gap-1 pb-1 sm:flex">
            <span className="text-[10px] tracking-[0.3em] text-paper/35">全朝史迹</span>
            <span className="font-display text-[15px] tabular-nums text-gold/80">
              {total.done} / {total.total}
            </span>
          </div>
        </div>

        {/* ── 四条长卷 ── */}
        <ol className="mt-4 flex flex-1 flex-col justify-center gap-2.5">
          {tangPeriods.map((period, index) => {
            const info = tangPeriodInfo[period]
            const roster = charactersOfPeriod(main.id, period)
            const done = roster.reduce(
              (n, c) => n + Math.min(completed[c.id]?.length ?? 0, c.events.length),
              0,
            )
            const all = roster.reduce((n, c) => n + c.events.length, 0)
            return (
              <li key={period} className="flex min-h-[118px]">
                <PeriodRow
                  period={period}
                  index={index}
                  image={main.image}
                  info={info}
                  roster={roster}
                  done={done}
                  total={all}
                  onSelect={() => onSelect(main, period)}
                />
              </li>
            )
          })}
        </ol>

        {/* ── 卷底：后续卷 ── */}
        <div className="mt-3 border-t border-paper/10 pt-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-[10px] tracking-[0.28em] text-paper/30">后 续 卷</span>
            <span aria-hidden="true" className="h-2.5 w-px bg-paper/15" />
            {later.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onLocked(d)}
                className="group flex items-center gap-1 rounded-[1px] px-1.5 py-0.5 text-[11px] text-paper/28 transition-colors hover:bg-paper/[0.04] hover:text-paper/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <span className="font-display tracking-[0.1em]">{d.name}</span>
                <Lock className="size-2.5 opacity-50" aria-hidden="true" />
              </button>
            ))}
            <span className="ml-auto text-[10px] text-paper/22">先做完大唐，再开下一卷</span>
          </div>
        </div>
      </div>
    </main>
  )
}

/* ── 一条长卷 ── */

function PeriodRow({
  period,
  index,
  image,
  info,
  roster,
  done,
  total,
  onSelect,
}: {
  period: TangPeriod
  index: number
  image: string
  info: (typeof tangPeriodInfo)[TangPeriod]
  roster: { id: string; name: string; seal: string; portrait?: string; className: string }[]
  done: number
  total: number
  onSelect: () => void
}) {
  const ink = periodInk[period]
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const empty = roster.length === 0

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${period} · ${info.years} · ${roster.length} 位人物 · 已完成 ${done}/${total}`}
      className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[3px] border border-paper/18 text-left shadow-[inset_0_1px_0_oklch(0.92_0.02_85/0.07),0_10px_30px_-24px_oklch(0_0_0/1)] transition-[border-color,box-shadow,transform] duration-500 hover:-translate-y-0.5 hover:border-gold/55 hover:shadow-[0_26px_56px_-30px_rgba(0,0,0,0.95)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      {/* 长卷的这一段 */}
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <Image
          src={image}
          alt=""
          fill
          priority={index < 2}
          sizes="(max-width: 1024px) 100vw, 1024px"
          style={{ objectPosition: focusAt[period], filter: ink.filter }}
          className="object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.03]"
        />
      </span>
      <span aria-hidden="true" className="absolute inset-0" style={{ background: ink.veil }} />
      <span aria-hidden="true" className="absolute inset-0" style={{ background: scrim }} />
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.08_0.008_50/0.6)_0%,transparent_56%)]" />
      <span aria-hidden="true" className="paper-texture absolute inset-0 opacity-[0.05] mix-blend-overlay" />

      {/* 期的颜色：一条竖标 */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px]" style={{ background: ink.accent }} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[4px] rounded-[1px] border border-paper/8 transition-colors duration-500 group-hover:border-gold/25"
      />

      <div className="relative z-10 flex w-full items-start justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-3.5">
        <div className="flex min-w-0 items-baseline gap-3">
          <h2
            className="font-display text-[26px] leading-none tracking-[0.08em] sm:text-[30px]"
            style={{ color: ink.accent }}
          >
            {info.name}
          </h2>
          <span className="shrink-0 font-display text-[11px] tracking-[0.14em] text-paper/55 tabular-nums">
            {info.years}
          </span>
          <span className="hidden truncate font-display text-[12px] text-paper/62 sm:inline">
            {info.tagline}
          </span>
        </div>
        <span className="flex shrink-0 items-center gap-2 pt-0.5">
          <span className="text-[10px] tracking-[0.16em] text-paper/45 tabular-nums">
            {roster.length} 人 · {total} 则
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-3.5 text-paper/35 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-gold"
          />
        </span>
      </div>

      <div className="relative z-10 flex w-full items-end justify-between gap-3 px-4 pb-3 sm:px-6 sm:pb-3.5">
        <p className="line-clamp-2 max-w-[62%] text-[11px] leading-relaxed text-paper/48 sm:max-w-[64%] sm:text-[11.5px]">
          {empty ? '这一期还没落笔 —— 下一批人物在这里。' : info.brief}
        </p>

        <div className="flex shrink-0 items-center gap-2">
          {/* 人物小像 */}
          <span className="flex -space-x-1.5">
            {roster.slice(0, 4).map((c) => (
              <span
                key={c.id}
                title={`${c.className} · ${c.name}`}
                className="relative flex size-6 items-center justify-center overflow-hidden rounded-full border border-paper/25 bg-ink/80"
              >
                {c.portrait ? (
                  <Image src={c.portrait} alt="" width={48} height={48} className="size-full object-cover object-[50%_12%]" />
                ) : (
                  <span className="font-display text-[10px] text-gold/75">{c.seal}</span>
                )}
              </span>
            ))}
            {roster.length > 4 && (
              <span className="flex size-6 items-center justify-center rounded-full border border-paper/20 bg-ink/80 text-[9px] text-paper/55 tabular-nums">
                +{roster.length - 4}
              </span>
            )}
          </span>
          {/* 进度 */}
          <span className="flex items-center gap-1.5">
            <span className="relative h-[2px] w-14 overflow-hidden bg-paper/15 sm:w-20">
              <span className="absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: ink.bar }} />
            </span>
            <span className="text-[9.5px] tabular-nums text-paper/45">
              {done}/{total}
            </span>
          </span>
        </div>
      </div>
    </button>
  )
}

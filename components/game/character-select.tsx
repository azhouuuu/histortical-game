'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, Home } from 'lucide-react'
import {
  charactersOfPeriod,
  initialResources,
  resourcesMeta,
  tangPeriodInfo,
  tangPeriods,
  type Character,
  type Dynasty,
  type TangPeriod,
} from '@/lib/game-data'
import { PATH_FLOOR } from '@/lib/paths'
import { cn } from '@/lib/utils'

/* ── 择人页 ──
   原先一屏三扇屏风，一个朝代三个人，正好铺满。
   现在唐朝五个人、以后还会更多 —— 屏风装不下，也不该让人一眼看完。
   改成「按期分词」：先选初唐/盛唐/中唐/晚唐，再看这一期的人。
   一期两三人，读完不费劲，也让「分期」这件事在玩法上真正起作用。 */

type CharacterSelectProps = {
  dynasty: Dynasty
  period: TangPeriod
  completed: Record<string, number[]>
  onSelect: (character: Character) => void
  onPeriodChange: (period: TangPeriod) => void
  onBack: () => void
  onMenu: () => void
}

export function CharacterSelect({
  dynasty,
  period,
  completed,
  onSelect,
  onPeriodChange,
  onBack,
  onMenu,
}: CharacterSelectProps) {
  const roster = charactersOfPeriod(dynasty.id, period)
  const doneTotal = roster.reduce((n, c) => n + (completed[c.id]?.length ?? 0), 0)
  const allTotal = roster.reduce((n, c) => n + c.events.length, 0)
  const info = tangPeriodInfo[period]

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper">
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src={dynasty.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.06] object-cover opacity-25 blur-[3px]"
          style={{ objectPosition: dynasty.focus }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_78%_64%_at_50%_34%,oklch(0.13_0.012_50/0.5)_0%,oklch(0.07_0.008_50/0.95)_76%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.55)_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ── 顶栏 ── */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1380px] items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-5">
        <button
          type="button"
          onClick={onBack}
          className="group flex items-center gap-1.5 text-[13px] text-paper/55 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          重择期
        </button>

        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-gold/30" aria-hidden="true" />
          <p className="text-[10px] tracking-[0.45em] text-gold/70">第 二 章 · 择 人</p>
          <span className="h-px w-8 bg-gold/30" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={onMenu}
          className="group flex items-center gap-1.5 text-[13px] text-paper/55 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <Home className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">主界面</span>
        </button>
      </header>

      {/* ── 四期卷签 ── */}
      <nav
        aria-label="切换时期"
        className="relative z-20 mx-auto mt-3 flex w-full max-w-[1380px] items-center gap-px px-4 sm:mt-4 sm:px-8"
      >
        {tangPeriods.map((p) => {
          const active = p === period
          const people = charactersOfPeriod(dynasty.id, p).length
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPeriodChange(p)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex flex-1 items-center justify-center gap-1.5 rounded-[1px] px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                active ? 'bg-paper/10 text-paper' : 'text-paper/40 hover:bg-paper/[0.045] hover:text-paper/75',
              )}
            >
              <span className="font-display text-[15px] leading-none tracking-[0.12em]">{p}</span>
              <span className="text-[10px] tracking-[0.16em] opacity-55 tabular-nums">{people}</span>
              {active && <span className="absolute inset-x-2 -bottom-px h-px bg-gold/70" aria-hidden="true" />}
            </button>
          )
        })}
      </nav>

      {/* ── 期题 ── */}
      <div className="relative z-10 mx-auto mt-3 flex w-full max-w-[1380px] items-baseline gap-3 px-4 sm:mt-4 sm:px-8">
        <h1 className="font-display text-[20px] leading-none tracking-[0.08em] text-paper/90 sm:text-[23px]">
          {period}
        </h1>
        <span className="font-display text-[11px] tracking-[0.16em] text-paper/40 tabular-nums">{info.years}</span>
        <span aria-hidden="true" className="h-3 w-px bg-paper/15" />
        <p className="line-clamp-1 text-[11.5px] text-paper/45">{info.brief}</p>
      </div>

      {/* ── 人物 ── */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col px-4 pt-3 pb-2 sm:px-8 sm:pt-4">
        {roster.length > 0 ? (
          <ul className="grid flex-1 content-center justify-center gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(240px,400px))]">
            {roster.map((character) => (
              <PersonCard
                key={character.id}
                character={character}
                done={completed[character.id]?.length ?? 0}
                onSelect={() => onSelect(character)}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-[2px] border border-dashed border-paper/12 py-16">
            <p className="font-display text-[15px] tracking-[0.14em] text-paper/45">这一期还没落笔</p>
            <p className="text-[11.5px] text-paper/30">人物正在写，先看别的期。</p>
          </div>
        )}
      </div>

      {/* ── 页脚 ── */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-col gap-2 px-4 pt-2 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pb-5">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-[17px] leading-none whitespace-nowrap text-paper/90">
            {dynasty.fullName} · {period}
          </h2>
          <p className="line-clamp-1 text-[11px] tracking-wide text-paper/40">{info.tagline}</p>
        </div>

        <div className="flex items-center gap-3 text-[10px] tracking-[0.28em] text-paper/40">
          <span>本期史迹</span>
          <span className="relative h-[3px] w-24 overflow-hidden rounded-full bg-paper/12 sm:w-32">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-gold/85 transition-[width] duration-700"
              style={{ width: `${allTotal ? (doneTotal / allTotal) * 100 : 0}%` }}
            />
          </span>
          <span className="tabular-nums text-paper/65">
            {doneTotal} / {allTotal}
          </span>
          <span className="hidden h-3 w-px bg-paper/15 sm:block" aria-hidden="true" />
          <span className="hidden text-paper/30 sm:inline">按史事先后解锁</span>
        </div>
      </footer>
    </main>
  )
}

/* ── 一张人物卡 ── */

function PersonCard({
  character,
  done,
  onSelect,
}: {
  character: Character
  done: number
  onSelect: () => void
}) {
  const total = character.events.length
  const started = done > 0
  const cleared = done === total

  return (
    <li className="group relative flex min-h-[150px] md:min-h-0 md:h-[clamp(300px,46vh,420px)]">
      <button
        type="button"
        onClick={onSelect}
        aria-label={`${character.className} ${character.name} · 已演 ${done} 则，共 ${total} 则`}
        className="relative flex w-full overflow-hidden rounded-[2px] border border-paper/10 bg-[oklch(0.145_0.012_50)] text-left transition-[border-color,transform] duration-500 hover:border-gold/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold md:flex-col"
      >
        {/* 立绘：手机左栏，桌面整张铺满上半 */}
        <span className="absolute inset-y-0 left-0 w-[40%] overflow-hidden md:inset-x-0 md:top-0 md:bottom-[34%] md:w-full">
          {character.portrait ? (
            <Image
              src={character.portrait}
              alt={`${character.name}立绘`}
              fill
              sizes="(max-width: 768px) 40vw, 32vw"
              className="object-cover object-[50%_16%] brightness-[0.92] sepia-[0.08] saturate-[0.85] transition-[filter,transform] duration-[900ms] ease-out group-hover:brightness-[1.04] group-hover:sepia-0 group-hover:saturate-100 md:object-[50%_6%] md:group-hover:scale-[1.03]"
            />
          ) : (
            <PortraitFallback character={character} />
          )}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_right,transparent_46%,oklch(0.145_0.012_50/0.6)_78%,oklch(0.145_0.012_50)_99%)] md:hidden"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-1/2 bg-[linear-gradient(to_top,oklch(0.12_0.01_50/0.96),transparent)] md:block"
          />
        </span>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[7px] hidden rounded-[1px] border border-paper/8 transition-colors duration-500 group-hover:border-gold/30 md:block"
        />

        {/* 桌面：右上竖排名 + 印章 */}
        <div className="absolute top-3 right-3 hidden flex-col items-center gap-1.5 md:flex">
          <h3 className="font-display text-[26px] leading-none tracking-[0.14em] text-paper/92 [writing-mode:vertical-rl] [text-shadow:0_2px_14px_oklch(0.04_0_0/0.9)]">
            {character.name}
          </h3>
          <span
            aria-hidden="true"
            className="flex size-5.5 items-center justify-center rounded-[1px] bg-[oklch(0.52_0.17_28)] font-display text-[11px] leading-none text-paper/90"
          >
            {character.seal}
          </span>
          {started && (
            <span className="rounded-[1px] bg-gold px-1 py-0.5 text-[8.5px] leading-none tracking-widest text-ink">
              {cleared ? '已终' : '续演'}
            </span>
          )}
        </div>

        {/* 桌面：右下题跋 */}
        <div className="relative z-10 mt-auto hidden flex-col gap-1.5 px-3.5 pb-3 pt-8 md:flex">
          <div className="flex items-center gap-1.5">
            <span className="rounded-[1px] border border-gold/35 px-1 py-px text-[9px] tracking-[0.16em] text-gold/80">
              {character.className}
            </span>
            <span className="text-[9.5px] tracking-[0.14em] text-paper/40">{character.title}</span>
          </div>

          <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out group-hover:grid-rows-[1fr]">
            <div className="overflow-hidden">
              <p className="pt-0.5 text-[11px] leading-relaxed text-paper/60">{character.tagline}</p>
            </div>
          </div>

          <div className="flex items-end gap-1.5">
            {resourcesMeta.map((meta) => {
              const value = (character.start ?? initialResources)[meta.key]
              const open = value >= PATH_FLOOR
              return (
                <span key={meta.key} className="flex flex-1 flex-col gap-0.5">
                  <span className="text-[8.5px] tracking-[0.1em] text-paper/35">{meta.label}</span>
                  <span
                    className={cn(
                      'font-display text-[12px] leading-none tabular-nums',
                      open ? 'text-gold/85' : 'text-paper/45',
                    )}
                  >
                    {value}
                  </span>
                  <span className="h-[2px] w-full overflow-hidden rounded-full bg-paper/12">
                    <span
                      className={cn('block h-full', open ? 'bg-gold/60' : 'bg-paper/30')}
                      style={{ width: `${value}%` }}
                    />
                  </span>
                </span>
              )
            })}
          </div>

          <div className="mt-0.5 flex items-center gap-2">
            <span className="relative h-[2px] flex-1 overflow-hidden bg-paper/15">
              <span
                className={cn('absolute inset-y-0 left-0 transition-[width] duration-700', cleared ? 'bg-gold' : 'bg-paper/55')}
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </span>
            <span
              className={cn('shrink-0 text-[9.5px] tracking-widest tabular-nums', cleared ? 'text-gold' : 'text-paper/45')}
            >
              {done}/{total} 则
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-3 shrink-0 text-paper/30 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-gold"
            />
          </div>
        </div>

        {/* 手机：右栏 */}
        <div className="relative z-10 flex w-full flex-col justify-center gap-1.5 py-3 pr-3 pl-[44%] md:hidden">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-[22px] leading-none tracking-wide text-paper/92">{character.name}</h3>
            <span
              aria-hidden="true"
              className="flex size-4 items-center justify-center rounded-[1px] bg-[oklch(0.52_0.17_28)] font-display text-[9px] leading-none text-paper/90"
            >
              {character.seal}
            </span>
            <span className="rounded-[1px] border border-gold/35 px-1 py-px text-[9px] tracking-[0.16em] text-gold/75">
              {character.className}
            </span>
            {started && (
              <span className="rounded-[1px] bg-gold px-1 py-px text-[9px] leading-none tracking-widest text-ink">
                {cleared ? '已终' : '续演'}
              </span>
            )}
          </div>
          <p className="truncate text-[10px] tracking-[0.16em] text-gold/65">{character.title}</p>
          <p className="line-clamp-1 text-[10.5px] text-paper/45">{character.tagline}</p>
          <div className="flex items-center gap-2">
            <span className="relative h-[2px] flex-1 overflow-hidden bg-paper/15">
              <span
                className={cn('absolute inset-y-0 left-0', cleared ? 'bg-gold' : 'bg-paper/55')}
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </span>
            <span className={cn('shrink-0 text-[10px] tabular-nums', cleared ? 'text-gold' : 'text-paper/45')}>
              {done}/{total}
            </span>
            <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-paper/30" />
          </div>
        </div>
      </button>
    </li>
  )
}

function PortraitFallback({ character }: { character: Character }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_50%_36%,oklch(0.32_0.035_55)_0%,oklch(0.14_0.01_50)_74%)]">
      <span aria-hidden="true" className="font-display text-[4.5rem] leading-none text-paper/18">
        {character.seal}
      </span>
      <span aria-hidden="true" className="absolute size-18 rounded-sm border border-gold/25" />
    </div>
  )
}

'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, Home, Lock } from 'lucide-react'
import {
  charactersOfDynasty,
  dynasties,
  initialResources,
  resourcesMeta,
  type Character,
  type Dynasty,
} from '@/lib/game-data'
import { PATH_FLOOR } from '@/lib/paths'
import { cn } from '@/lib/utils'

type CharacterSelectProps = {
  dynasty: Dynasty
  completed: Record<string, number[]>
  onSelect: (character: Character) => void
  onDynastyChange: (dynasty: Dynasty) => void
  onLockedDynasty: (dynasty: Dynasty) => void
  onBack: () => void
  onMenu: () => void
}

/* 屏风序号：壹 贰 叁 …… */
const ORDINAL = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']

export function CharacterSelect({
  dynasty,
  completed,
  onSelect,
  onDynastyChange,
  onLockedDynasty,
  onBack,
  onMenu,
}: CharacterSelectProps) {
  const roster = charactersOfDynasty(dynasty.id)
  const doneTotal = roster.reduce((n, c) => n + (completed[c.id]?.length ?? 0), 0)
  const allTotal = roster.reduce((n, c) => n + c.events.length, 0)

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper">
      {/* ── 底景：朝代水墨，压成暗场 ── */}
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src={dynasty.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.06] object-cover opacity-30 blur-[3px]"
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
          重择朝代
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

      {/* ── 朝代卷签 ── */}
      <nav
        aria-label="切换朝代"
        className="relative z-20 mx-auto mt-3 flex w-full max-w-[1380px] items-center gap-px px-4 sm:mt-4 sm:px-8"
      >
        {dynasties.map((d) => {
          const active = d.id === dynasty.id
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => (d.available ? onDynastyChange(d) : onLockedDynasty(d))}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex flex-1 items-center justify-center gap-1.5 rounded-[1px] px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                active
                  ? 'bg-paper/10 text-paper'
                  : 'text-paper/40 hover:bg-paper/[0.045] hover:text-paper/75',
                !d.available && !active && 'text-paper/20',
              )}
            >
              <span className="font-display text-base leading-none tracking-[0.1em]">{d.name}</span>
              <span className="hidden text-[10px] tracking-[0.2em] opacity-55 sm:inline">
                {d.years.split(' — ')[0].replace('前 ', '前')}
              </span>
              {!d.available && <Lock className="size-2.5 opacity-50" aria-hidden="true" />}
              {active && (
                <span className="absolute inset-x-2 -bottom-px h-px bg-gold/70" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </nav>

      {/* ── 画屏 ── */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col px-4 pt-4 pb-2 sm:px-8 sm:pt-5">
        {/* 屏风上轴 */}
        <div className="relative h-2.5 overflow-hidden rounded-t-[2px] bg-[linear-gradient(to_bottom,oklch(0.52_0.052_58),oklch(0.27_0.03_50))] shadow-[inset_0_1px_0_oklch(0.72_0.07_72/0.45)]">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 right-0 left-0 bg-[repeating-linear-gradient(90deg,oklch(0_0_0/0.16)_0_2px,transparent_2px_9px)]"
          />
        </div>

        <ul className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:gap-0">
          {roster.map((character, index) => (
            <ScreenPanel
              key={character.id}
              character={character}
              index={index}
              done={completed[character.id]?.length ?? 0}
              onSelect={() => onSelect(character)}
            />
          ))}
        </ul>

        {/* 屏风下轴 */}
        <div className="relative h-3 overflow-hidden rounded-b-[2px] bg-[linear-gradient(to_bottom,oklch(0.33_0.034_50),oklch(0.19_0.022_48))] shadow-[inset_0_1px_0_oklch(0.56_0.055_68/0.4)]">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 right-0 left-0 bg-[repeating-linear-gradient(90deg,oklch(0_0_0/0.18)_0_2px,transparent_2px_9px)]"
          />
        </div>
      </div>

      {/* ── 屏下题记 ── */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-col gap-2 px-4 pt-3 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pt-4 sm:pb-5">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-xl leading-none whitespace-nowrap text-paper/90">{dynasty.fullName} · 人物谱</h1>
          <p className="line-clamp-1 text-[11px] tracking-wide text-paper/40">{dynasty.description}</p>
        </div>

        <div className="flex items-center gap-3 text-[10px] tracking-[0.28em] text-paper/40">
          <span>史迹</span>
          <span className="relative h-[3px] w-28 overflow-hidden rounded-full bg-paper/12 sm:w-36">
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

/* ── 一扇屏 ── */

function ScreenPanel({
  character,
  index,
  done,
  onSelect,
}: {
  character: Character
  index: number
  done: number
  onSelect: () => void
}) {
  const total = character.events.length
  const started = done > 0
  const cleared = done === total

  return (
    <li
      className={cn(
        'group relative flex min-h-[128px] flex-1 md:min-h-0 md:transition-[flex-grow] md:duration-500 md:ease-out md:hover:grow-[1.55]',
        index > 0 && 'border-t border-t-paper/10 md:border-t-0 md:border-l md:border-l-ink/70',
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-label={`${character.className} ${character.name} · 已演 ${done} 则，共 ${total} 则`}
        className="relative flex w-full flex-1 overflow-hidden bg-[oklch(0.145_0.012_50)] text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold md:bg-transparent"
      >
        {/* ── 立绘：手机左栏小像，桌面整扇铺满 ── */}
        <span className="absolute inset-y-0 left-0 w-[40%] overflow-hidden md:inset-0 md:w-full">
          {character.portrait ? (
            <Image
              src={character.portrait}
              alt={`${character.name}立绘`}
              fill
              sizes="(max-width: 768px) 40vw, 34vw"
              className="object-cover object-[50%_16%] brightness-[0.9] sepia-[0.1] saturate-[0.8] transition-[filter,transform] duration-[900ms] ease-out group-hover:brightness-[1.04] group-hover:sepia-0 group-hover:saturate-100 md:object-[50%_4%] md:group-hover:scale-[1.035]"
            />
          ) : (
            <PortraitFallback character={character} />
          )}
          {/* 手机端小像右缘渐隐进暗底 */}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_right,transparent_46%,oklch(0.145_0.012_50/0.55)_76%,oklch(0.145_0.012_50)_98%)] md:hidden"
          />
        </span>

        {/* ── 桌面：水墨压暗与暖光 ── */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_top,oklch(0.08_0.008_50/0.94)_0%,oklch(0.09_0.01_50/0.6)_24%,oklch(0.1_0.01_50/0.12)_56%,transparent_78%)] md:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_left,oklch(0.08_0.008_50/0.5)_0%,transparent_26%)] md:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden opacity-0 transition-opacity duration-500 [background:radial-gradient(ellipse_80%_50%_at_50%_18%,oklch(0.78_0.09_78/0.12),transparent_70%)] group-hover:opacity-100 md:block"
        />
        {/* 桌面：内框 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[9px] hidden border border-paper/10 transition-colors duration-500 group-hover:border-gold/35 md:block"
        />

        {/* ── 桌面：竖排题名（右缘） ── */}
        <div className="absolute top-5 right-5 hidden flex-col items-center gap-2.5 md:flex">
          <h2 className="font-display text-[38px] leading-none tracking-[0.16em] text-paper/90 [writing-mode:vertical-rl] [text-shadow:0_2px_16px_oklch(0.04_0_0/0.9)]">
            {character.name}
          </h2>
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-7 items-center justify-center rounded-[1px] bg-[oklch(0.52_0.17_28)] font-display text-[15px] leading-none text-paper/90 shadow-[0_1px_6px_oklch(0.04_0_0/0.65)] transition-transform duration-500 group-hover:-rotate-3"
          >
            {character.seal}
          </span>
          {started && (
            <span className="rounded-[1px] bg-gold px-1 py-0.5 text-[9px] leading-none tracking-widest text-ink">
              {cleared ? '已终' : '续演'}
            </span>
          )}
        </div>

        {/* ── 桌面：序号与类别（左缘竖排） ── */}
        <span
          aria-hidden="true"
          className="absolute top-5 left-5 hidden font-display text-[13px] tracking-[0.22em] text-gold/55 [writing-mode:vertical-rl] md:block"
        >
          {ORDINAL[index] ?? index + 1}
        </span>
        <span
          aria-hidden="true"
          className="absolute top-[4.6rem] left-5 hidden text-[10px] tracking-[0.44em] text-paper/40 [writing-mode:vertical-rl] md:block"
        >
          {character.className}
        </span>

        {/* ── 桌面：底部题跋 ── */}
        <div className="absolute inset-x-5 bottom-5 hidden md:block">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[10px] tracking-[0.22em] text-gold/75">{character.title}</p>
            <span className="shrink-0 text-[9px] tracking-[0.28em] text-gold/0 transition-colors duration-300 group-hover:text-gold/80">
              入 戏 →
            </span>
          </div>

          {/* 悬停展开：一句话气质 */}
          <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out group-hover:grid-rows-[1fr]">
            <div className="overflow-hidden">
              <p className="pt-1.5 text-xs leading-relaxed text-paper/65">{character.tagline}</p>
              {/* 起手四维：这个人的底子。主维够 58 的路才走得通 */}
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {resourcesMeta.map((meta) => {
                  const value = (character.start ?? initialResources)[meta.key]
                  const open = value >= PATH_FLOOR
                  return (
                    <span key={meta.key} className="flex flex-col gap-0.5">
                      <span className="text-[9px] tracking-[0.12em] text-paper/38">{meta.label}</span>
                      <span className={cn('font-display text-[13px] leading-none tabular-nums', open ? 'text-gold/85' : 'text-paper/45')}>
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
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <span className="relative h-[2px] flex-1 overflow-hidden bg-paper/15">
              <span
                className={cn(
                  'absolute inset-y-0 left-0 transition-[width] duration-700',
                  cleared ? 'bg-gold' : 'bg-paper/55',
                )}
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </span>
            <span
              className={cn(
                'shrink-0 text-[10px] tracking-widest tabular-nums',
                cleared ? 'text-gold' : 'text-paper/45',
              )}
            >
              {done}/{total} 则
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-3 shrink-0 text-paper/30 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-gold"
            />
          </div>
        </div>

        {/* ── 手机：右栏名录 ── */}
        <div className="relative z-10 flex w-full flex-col justify-center gap-2 py-3 pr-3 pl-[44%] md:hidden">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[24px] leading-none tracking-wide text-paper/92">
              {character.name}
            </h2>
            <span
              aria-hidden="true"
              className="flex size-4.5 items-center justify-center rounded-[1px] bg-[oklch(0.52_0.17_28)] font-display text-[10px] leading-none text-paper/90"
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
          <div className="flex items-center gap-2">
            <span className="relative h-[2px] flex-1 overflow-hidden bg-paper/15">
              <span
                className={cn(
                  'absolute inset-y-0 left-0',
                  cleared ? 'bg-gold' : 'bg-paper/55',
                )}
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </span>
            <span
              className={cn(
                'shrink-0 text-[10px] tabular-nums',
                cleared ? 'text-gold' : 'text-paper/45',
              )}
            >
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
      <span aria-hidden="true" className="font-display text-[5rem] leading-none text-paper/18">
        {character.seal}
      </span>
      <span aria-hidden="true" className="absolute size-20 rounded-sm border border-gold/25" />
    </div>
  )
}

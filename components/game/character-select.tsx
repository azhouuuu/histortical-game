'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, Home, Lock, ScrollText } from 'lucide-react'
import {
  characterClasses,
  charactersOfDynasty,
  dynasties,
  type Character,
  type CharacterClass,
  type Dynasty,
} from '@/lib/game-data'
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

type Filter = '全部' | CharacterClass

export function CharacterSelect({
  dynasty,
  completed,
  onSelect,
  onDynastyChange,
  onLockedDynasty,
  onBack,
  onMenu,
}: CharacterSelectProps) {
  const [filter, setFilter] = useState<Filter>('全部')
  const roster = charactersOfDynasty(dynasty.id)

  const classes = characterClasses.filter((c) => roster.some((x) => x.className === c))
  const shown = filter === '全部' ? roster : roster.filter((c) => c.className === filter)
  const doneTotal = roster.reduce((n, c) => n + (completed[c.id]?.length ?? 0), 0)
  const allTotal = roster.reduce((n, c) => n + c.events.length, 0)

  return (
    <main className="relative min-h-dvh overflow-hidden bg-paper text-ink">
      <Image src="/images/menu-bg.png" alt="" fill priority sizes="100vw" className="object-cover opacity-20" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.93_0.03_80/0.78)_0%,oklch(0.93_0.03_80/0.93)_45%,oklch(0.93_0.03_80/1)_100%)]"
      />
      <div aria-hidden="true" className="paper-texture absolute inset-0 opacity-40" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-5 sm:px-8 sm:py-7">
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            重择朝代
          </button>
          <p className="text-[11px] tracking-[0.4em] text-ink/45">第 二 步 · 择 人</p>
          <button
            type="button"
            onClick={onMenu}
            className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <Home className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">主界面</span>
          </button>
        </header>

        {/* 朝代切换 */}
        <nav aria-label="切换朝代" className="mt-5 flex items-stretch gap-1 border-y border-ink/10 py-1.5">
          {dynasties.map((d) => {
            const active = d.id === dynasty.id
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => (d.available ? onDynastyChange(d) : onLockedDynasty(d))}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex flex-1 items-center justify-center gap-1.5 rounded-[2px] py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  active ? 'bg-ink text-paper' : 'text-ink/55 hover:bg-ink/5 hover:text-ink',
                  !d.available && !active && 'text-ink/25',
                )}
              >
                <span className="font-display text-lg leading-none">{d.name}</span>
                <span className="hidden text-[10px] tracking-widest opacity-60 sm:inline">
                  {d.years.split(' — ')[0]}
                </span>
                {!d.available && <Lock className="size-2.5 opacity-60" aria-hidden="true" />}
              </button>
            )
          })}
        </nav>

        <section className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-display text-3xl leading-none text-ink sm:text-4xl">{dynasty.fullName}</h1>
              <span className="text-[11px] tracking-[0.2em] text-ink/40 tabular-nums">{dynasty.years}</span>
            </div>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink/60">{dynasty.description}</p>
          </div>
          <div className="flex items-center gap-2 text-[11px] tracking-widest text-ink/45">
            <span>史迹</span>
            <span className="relative h-1 w-24 overflow-hidden rounded-full bg-ink/10">
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-700"
                style={{ width: `${allTotal ? (doneTotal / allTotal) * 100 : 0}%` }}
              />
            </span>
            <span className="tabular-nums text-ink/70">
              {doneTotal} / {allTotal}
            </span>
          </div>
        </section>

        {/* 类别筛选 */}
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {(['全部', ...classes] as Filter[]).map((item) => {
            const active = filter === item
            const count = item === '全部' ? roster.length : roster.filter((c) => c.className === item).length
            return (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => setFilter(item)}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs tracking-widest transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-ink/15 text-ink/60 hover:border-ink/35 hover:text-ink',
                  )}
                >
                  {item}
                  <span className={cn('tabular-nums', active ? 'text-primary-foreground/70' : 'text-ink/35')}>
                    {count}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <ul className="mt-4 grid flex-1 grid-cols-2 content-center gap-3 sm:grid-cols-3 sm:gap-4">
          {shown.map((character, index) => (
            <li key={character.id} className="flex">
              <CharacterCard
                character={character}
                index={index}
                done={completed[character.id]?.length ?? 0}
                onSelect={() => onSelect(character)}
              />
            </li>
          ))}
        </ul>

        <p className="mt-5 text-center text-[11px] tracking-widest text-ink/35">
          事件依史事先后排列 · 须先完成前一则，方可解锁后一则
        </p>
      </div>
    </main>
  )
}

function CharacterCard({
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

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative flex w-full flex-col overflow-hidden rounded-sm border border-ink/15 bg-paper/80 text-left shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-ink/10 focus-visible:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span
        className="absolute inset-1 z-20 rounded-[2px] border border-ink/10 transition-colors group-hover:border-gold/40"
        aria-hidden="true"
      />

      <div className="relative aspect-[4/5] overflow-hidden bg-ink">
        {character.portrait ? (
          <Image
            src={character.portrait}
            alt={`${character.name}画像`}
            fill
            sizes="(max-width: 640px) 45vw, 300px"
            className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <PortraitSeal character={character} />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.18_0.012_50/0.92)_0%,oklch(0.18_0.012_50/0.35)_35%,transparent_65%)]"
        />

        <span className="absolute top-2.5 left-2.5 z-10 rounded-[2px] bg-ink/80 px-2 py-0.5 text-[10px] tracking-[0.2em] text-gold backdrop-blur-sm">
          {character.className}
        </span>
        {started && (
          <span className="absolute top-2.5 right-2.5 z-10 rounded-[2px] bg-gold px-1.5 py-0.5 text-[10px] tracking-widest text-ink">
            续演
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 pb-3">
          <h2 className="font-display text-2xl leading-none text-paper">{character.name}</h2>
          <p className="mt-1 truncate text-[10px] tracking-[0.18em] text-gold/85">{character.title}</p>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col gap-2.5 p-3.5">
        <p className="line-clamp-2 text-xs leading-relaxed text-ink/70">{character.tagline}</p>

        <div className="mt-auto flex flex-col gap-1.5 border-t border-ink/10 pt-2.5">
          <div className="flex items-center justify-between text-[11px] text-ink/50">
            <span className="flex items-center gap-1.5">
              <ScrollText className="size-3 text-primary/70" aria-hidden="true" />
              {total} 则
            </span>
            <span className={cn('tabular-nums', done === total ? 'text-gold' : 'text-ink/45')}>
              {done}/{total}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-ink/10">
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-primary/80 transition-[width] duration-500"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </span>
            <ArrowRight
              className="size-3.5 shrink-0 text-ink/35 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </button>
  )
}

function PortraitSeal({ character }: { character: Character }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,oklch(0.34_0.04_55)_0%,oklch(0.17_0.012_50)_72%)]">
      <span aria-hidden="true" className="font-display text-[7rem] leading-none text-paper/20">
        {character.seal}
      </span>
      <span aria-hidden="true" className="absolute size-24 rounded-sm border border-gold/30" />
      <span aria-hidden="true" className="absolute size-20 rounded-sm border border-gold/12" />
      <span
        aria-hidden="true"
        className="absolute right-3 bottom-14 select-none text-[10px] tracking-[0.4em] text-gold/40 [writing-mode:vertical-rl]"
      >
        {character.lifespan}
      </span>
    </div>
  )
}

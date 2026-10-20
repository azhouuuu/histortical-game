'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, BookOpen, Check, Home, Lock, Play } from 'lucide-react'
import {
  isEventUnlocked,
  nextEventIndex,
  orderedEvents,
  resourcesMeta,
  type Character,
  type Dynasty,
  type GameEvent,
  type ResourceState,
} from '@/lib/game-data'
import type { PathKey, RunStats } from '@/lib/endings'
import { cn } from '@/lib/utils'

type EventSelectProps = {
  character: Character
  dynasty: Dynasty
  completed: number[]
  accuracy: number
  resources: ResourceState
  run: RunStats
  /** 刚解锁、需要高亮的一则 */
  highlight?: number | null
  onOpen: (index: number) => void
  onLocked: (event: GameEvent) => void
  onBack: () => void
  onMenu: () => void
  onEnding: () => void
}

const yearLabel = (year: number) => (year < 0 ? `前 ${-year}` : String(year))

export function EventSelect({
  character,
  dynasty,
  completed,
  accuracy,
  resources,
  run,
  highlight,
  onOpen,
  onLocked,
  onBack,
  onMenu,
  onEnding,
}: EventSelectProps) {
  const items = orderedEvents(character)
  const total = character.events.length
  const done = completed.length
  const current = nextEventIndex(character, completed)
  /* 已经打过的牌把施政推向了哪一路 */
  const mainPath = (Object.entries(run.paths) as [PathKey, number][]).reduce(
    (best, cur) => (cur[1] > best[1] ? cur : best),
    ['文治', 0] as [PathKey, number],
  )

  return (
    <main className="relative min-h-dvh overflow-hidden bg-paper text-ink">
      <div aria-hidden="true" className="paper-texture absolute inset-0" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,oklch(0.97_0.02_80)_0%,oklch(0.9_0.03_80)_55%,oklch(0.85_0.035_78)_100%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-5 sm:px-8 sm:py-7">
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            重择人物
          </button>
          <p className="text-[11px] tracking-[0.4em] text-ink/45">第 三 步 · 择 事</p>
          <button
            type="button"
            onClick={onMenu}
            className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <Home className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">主界面</span>
          </button>
        </header>

        {/* 人物条 */}
        <section className="mt-5 flex items-center gap-3.5 border-b border-ink/10 pb-4">
          <span className="relative size-14 shrink-0 overflow-hidden rounded-sm ring-1 ring-gold/60">
            {character.portrait ? (
              <Image src={character.portrait} alt="" fill sizes="56px" className="object-cover object-top" />
            ) : (
              <span className="flex size-full items-center justify-center bg-ink font-display text-2xl text-paper/70">
                {character.seal}
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h1 className="font-display text-2xl leading-none">{character.name}</h1>
              <span className="text-[11px] tracking-widest text-ink/50">{character.title}</span>
              <span className="rounded-[2px] border border-ink/15 px-1.5 py-px text-[10px] text-ink/45">
                {dynasty.fullName} · {character.className}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="relative h-1 w-28 overflow-hidden rounded-full bg-ink/10">
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-700"
                  style={{ width: `${(done / total) * 100}%` }}
                />
              </span>
              <span className="text-[11px] tracking-widest text-ink/55 tabular-nums">
                {done} / {total} 则
              </span>
              {accuracy > 0 && (
                <span className="text-[11px] tracking-widest text-primary">合史 {accuracy}%</span>
              )}
            </div>
          </div>
        </section>

        <ul aria-label="国势" className="mt-3.5 flex flex-wrap gap-1.5">
          {resourcesMeta.map((r) => (
            <li
              key={r.key}
              className="flex items-baseline gap-1.5 rounded-[2px] border border-ink/12 bg-paper/70 px-2.5 py-1 text-[11px]"
            >
              <span className="tracking-widest text-ink/50">{r.label}</span>
              <span className="font-display text-sm text-ink tabular-nums">{resources[r.key]}</span>
            </li>
          ))}
          <li className="ml-auto self-center text-[10px] tracking-widest text-ink/40">
            {mainPath[1] > 0 ? (
              <>
                已出 {run.cardsPlayed} 牌 · 施政偏「<span className="text-primary">{mainPath[0]}</span>」
              </>
            ) : (
              '依史事先后排列'
            )}
          </li>
        </ul>

        {/* 时间轴 */}
        <ol className="relative mt-5 pb-1 sm:my-auto">
          <span
            aria-hidden="true"
            className="absolute top-9 bottom-14 left-[9px] w-px bg-[linear-gradient(to_bottom,oklch(0.5_0.15_30/0.35),oklch(0.2_0.01_50/0.12))]"
          />
          {items.map(({ event, index }) => {
            const unlocked = isEventUnlocked(index, completed)
            const isDone = completed.includes(index)
            return (
              <li key={event.id} className="relative pl-7">
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-[34px] left-[4px] size-[11px] rotate-45 border transition-colors',
                    isDone
                      ? 'border-primary bg-primary'
                      : unlocked
                        ? 'border-primary bg-paper'
                        : 'border-ink/25 bg-paper/60',
                  )}
                />
                <EventRow
                  event={event}
                  index={index}
                  done={isDone}
                  unlocked={unlocked}
                  isCurrent={current === index}
                  justUnlocked={highlight === index}
                  prevName={index > 0 ? character.events[index - 1].name : ''}
                  onOpen={() => (unlocked ? onOpen(index) : onLocked(event))}
                />
              </li>
            )
          })}
        </ol>

        <div className="mt-auto flex flex-col items-center gap-2.5 pb-2">
          {done >= total && (
            <button
              type="button"
              onClick={onEnding}
              className="group flex items-center gap-2 rounded-sm border border-primary bg-primary px-4 py-2 text-[12.5px] tracking-[0.2em] text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              查看史评结局
            </button>
          )}
          <p className="text-center text-[11px] tracking-widest text-ink/35">
            每一则事件可重玩 · 历史锚点的结局不会改变
          </p>
        </div>
      </div>
    </main>
  )
}

function EventRow({
  event,
  index,
  done,
  unlocked,
  isCurrent,
  justUnlocked,
  prevName,
  onOpen,
}: {
  event: GameEvent
  index: number
  done: boolean
  unlocked: boolean
  isCurrent: boolean
  justUnlocked: boolean
  prevName: string
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-disabled={!unlocked}
      className={cn(
        'group relative my-1.5 flex w-full items-stretch gap-3 overflow-hidden rounded-sm border p-2.5 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        !unlocked
          ? 'cursor-not-allowed border-dashed border-ink/15 bg-ink/[0.025]'
          : done
            ? 'border-ink/15 bg-paper/70 hover:-translate-y-0.5 hover:border-gold hover:bg-paper hover:shadow-lg hover:shadow-ink/10'
            : 'border-primary/45 bg-paper/90 shadow-[0_2px_18px_-10px_oklch(0.5_0.15_30/0.6)] hover:-translate-y-0.5 hover:border-primary hover:shadow-lg hover:shadow-ink/10',
        justUnlocked && 'animate-in fade-in slide-in-from-bottom-2 ring-2 ring-gold/45',
      )}
    >
      <div className="relative h-[68px] w-20 shrink-0 overflow-hidden rounded-[2px] bg-ink sm:h-[78px] sm:w-28">
        <Image
          src={event.scene.image}
          alt=""
          fill
          sizes="96px"
          style={{ filter: event.scene.filter, objectPosition: event.scene.position }}
          className={cn('scale-110 object-cover', !unlocked && 'grayscale')}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.18_0.012_50/0.72),transparent_62%)]"
        />
        <span className="absolute bottom-1 left-1.5 font-display text-sm text-paper/85">
          {'壹贰叁肆伍陆'[index]}
        </span>
        <span className="absolute top-1 right-1 rounded-[2px] bg-ink/75 px-1 py-px font-display text-[10px] text-gold/90 tabular-nums">
          {yearLabel(event.year)}
        </span>
        {!unlocked && (
          <span className="absolute inset-0 flex items-center justify-center bg-ink/55 backdrop-blur-[1px]">
            <Lock className="size-4 text-paper/60" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <div className="flex items-center gap-2">
          <h2 className={cn('truncate text-[15px] font-semibold', unlocked ? 'text-ink' : 'text-ink/45')}>
            {event.name}
          </h2>
          <span
            className={cn(
              'shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] tracking-widest',
              !unlocked
                ? 'border border-ink/15 text-ink/30'
                : event.type === 'Boss'
                  ? 'bg-primary text-primary-foreground'
                  : event.type === '精英'
                    ? 'border border-gold/70 text-gold'
                    : 'border border-ink/20 text-ink/50',
            )}
          >
            {event.type}
          </span>
          {isCurrent && unlocked && (
            <span className="shrink-0 rounded-[2px] bg-ink px-1.5 py-0.5 text-[10px] tracking-widest text-gold">
              当前
            </span>
          )}
        </div>
        <p className="truncate text-[11px] text-ink/50 tabular-nums">{event.era}</p>
        <p
          className={cn(
            'line-clamp-2 text-[11px] leading-relaxed',
            unlocked ? 'text-ink/65' : 'text-ink/30',
          )}
        >
          {unlocked ? event.description : `完成「${prevName}」后解锁`}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end justify-between py-0.5">
        <DifficultyDots level={event.difficulty} muted={!unlocked} />
        {done ? (
          <span className="flex items-center gap-1 text-[10px] tracking-widest text-gold">
            <Check className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">已收录</span>
          </span>
        ) : unlocked ? (
          <span className="flex items-center gap-1 text-[10px] tracking-widest text-primary">
            <Play className="size-3 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">演绎</span>
            <ArrowRight className="size-3 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        ) : (
          <span className="flex items-center gap-1 text-[10px] tracking-widest text-ink/35">
            <Lock className="size-3 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">锁定</span>
          </span>
        )}
      </div>
    </button>
  )
}

function DifficultyDots({ level, muted }: { level: 1 | 2 | 3; muted?: boolean }) {
  return (
    <span className="flex items-center gap-1" aria-label={`难度 ${level} 级`}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn('size-1.5 rotate-45', i <= level ? (muted ? 'bg-ink/15' : 'bg-primary/80') : 'bg-ink/12')}
        />
      ))}
    </span>
  )
}

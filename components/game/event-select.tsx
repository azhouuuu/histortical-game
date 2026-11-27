'use client'

import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Home,
  Lock,
  Play,
} from 'lucide-react'
import {
  actsOf,
  isEventUnlocked,
  mainlineOf,
  mainlineProgress,
  nextEventIndex,
  orderedEvents,
  resourcesMeta,
  type Character,
  type Dynasty,
  type GameEvent,
  type ResourceState,
} from '@/lib/game-data'
import type { RunStats } from '@/lib/endings'
import { RESOURCE_LABEL } from '@/lib/paths'
import type { ResourceKey } from '@/lib/game-data'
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

const ORDINAL = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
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
  /* 主线：目标、三段、各段走了几格 */
  const mainline = mainlineOf(character.id)
  const progress = mainlineProgress(character, completed)

  /* 轮播位置：默认停在「当前该演的一则」 */
  const currentPos = Math.max(
    0,
    items.findIndex(({ index }) => index === current),
  )
  const [active, setActive] = useState(currentPos)

  useEffect(() => {
    if (current !== null) setActive(Math.max(0, items.findIndex(({ index }) => index === current)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const last = items.length - 1
  const go = useCallback(
    (delta: number) => setActive((a) => Math.min(last, Math.max(0, a + delta))),
    [last],
  )

  const openAt = useCallback(
    (pos: number) => {
      const target = items[pos]
      if (!target) return
      if (isEventUnlocked(target.index, completed)) onOpen(target.index)
      else onLocked(target.event)
    },
    [items, completed, onOpen, onLocked],
  )

  /* 键盘：← → 翻页，Enter 进入 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'Enter') openAt(active)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, openAt, active])

  /* 打牌推的是哪一维，目录页就说哪一维 —— 不再另起一套「政风」说法 */
  const mainMean = (Object.entries(run.means) as [ResourceKey, number][]).reduce(
    (best, cur) => (cur[1] > best[1] ? cur : best),
    ['zheng', 0] as [ResourceKey, number],
  )

  const activeEvent = items[active]?.event
  const activeUnlocked = items[active] ? isEventUnlocked(items[active].index, completed) : false
  const activeDone = items[active] ? completed.includes(items[active].index) : false

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper">
      {/* ── 底景：随当前事件换画 ── */}
      <div aria-hidden="true" className="absolute inset-0">
        {activeEvent && (
          <Image
            key={activeEvent.id}
            src={activeEvent.scene.image}
            alt=""
            fill
            priority
            sizes="100vw"
            style={{
              filter: `${activeEvent.scene.filter} brightness(1.25)`,
              objectPosition: activeEvent.scene.position,
            }}
            className="animate-scene-fade scale-110 object-cover opacity-50 blur-[6px]"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_76%_62%_at_50%_38%,oklch(0.12_0.012_50/0.55)_0%,oklch(0.06_0.008_50/0.96)_78%)]" />
        <div className="absolute inset-0 opacity-[0.06] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.5)_0_1px,transparent_1px_5px)]" />
      </div>

      {/* 画面右侧的巨大年份水印 */}
      {activeEvent && (
        <span
          key={`y-${activeEvent.id}`}
          aria-hidden="true"
          className="animate-scene-fade pointer-events-none absolute top-1/2 right-2 z-0 hidden -translate-y-1/2 font-display text-[7.5rem] leading-none text-paper/[0.045] tabular-nums select-none md:block lg:text-[10rem]"
        >
          {yearLabel(activeEvent.year)}
        </span>
      )}

      {/* ── 顶栏 ── */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-5">
        <button
          type="button"
          onClick={onBack}
          className="group flex items-center gap-1.5 text-[13px] text-paper/55 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          重择人物
        </button>

        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-gold/30" aria-hidden="true" />
          <p className="text-[10px] tracking-[0.45em] text-gold/70">第 三 步 · 择 事</p>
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

      {/* ── 人物条 ── */}
      <section className="relative z-20 mx-auto mt-3 flex w-full max-w-[1240px] items-center gap-3 px-4 sm:mt-4 sm:px-8">
        <span className="relative size-11 shrink-0 overflow-hidden border border-gold/40 sm:size-12">
          {character.portrait ? (
            <Image src={character.portrait} alt="" fill sizes="48px" className="object-cover object-[50%_10%]" />
          ) : (
            <span className="flex size-full items-center justify-center bg-ink/80 font-display text-xl text-gold/70">
              {character.seal}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h1 className="font-display text-xl leading-none text-paper/92">{character.name}</h1>
            <span className="text-[10px] tracking-[0.18em] text-paper/45">{character.title}</span>
            <span className="rounded-[1px] border border-paper/15 px-1.5 py-px text-[9px] tracking-widest text-paper/40">
              {dynasty.fullName} · {character.className}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="relative h-[2px] w-24 overflow-hidden bg-paper/15">
              <span
                className="absolute inset-y-0 left-0 bg-gold/85 transition-[width] duration-700"
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </span>
            <span className="text-[10px] tracking-[0.18em] text-paper/50 tabular-nums">
              {done} / {total} 则
            </span>
            {accuracy > 0 && (
              <span className="text-[10px] tracking-[0.18em] text-gold/80">合史 {accuracy}%</span>
            )}
          </div>
        </div>

        {/* 国势 */}
        <ul aria-label="国势" className="hidden shrink-0 items-center gap-3 sm:flex">
          {resourcesMeta.map((r) => (
            <li key={r.key} className="flex flex-col items-center gap-0.5">
              <span className="text-[9px] tracking-[0.2em] text-paper/40">{r.label}</span>
              <span className="font-display text-sm leading-none text-paper/85 tabular-nums">
                {resources[r.key]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 出牌倾向 */}
      <p className="relative z-20 mx-auto mt-2 flex w-full max-w-[1240px] items-center gap-2 px-4 text-[10px] tracking-[0.2em] text-paper/35 sm:px-8">
        <span className="h-px w-4 bg-paper/20" aria-hidden="true" />
        {mainMean[1] > 0 ? (
          <>
            已出 {run.cardsPlayed} 牌 · 国力偏「<span className="text-gold/80">{RESOURCE_LABEL[mainMean[0]]}</span>」
          </>
        ) : (
          '依史事先后排列 · 左右翻卷'
        )}
      </p>

      {/* ── 此行所求 ──
          目录不该是一张清单。三段各有各的问题，走完一段亮一段，
          最后那一格（玄武门）才开。这是玩家唯一能看见的「目标」。 */}
      {mainline && (
        <section
          aria-label={`此行所求：${mainline.goal.name}`}
          className="relative z-20 mx-auto mt-2.5 w-full max-w-[1240px] px-4 sm:px-8"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[2px] border border-gold/15 bg-gold/[0.035] px-3 py-2">
            <span className="text-[9px] tracking-[0.3em] text-gold/45">此 行 所 求</span>
            <span className="font-display text-[15px] leading-none tracking-[0.12em] text-gold/88">
              {mainline.goal.name}
            </span>

            <span className="hidden h-4 w-px bg-paper/12 sm:block" aria-hidden="true" />

            <div className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-1">
              {progress?.stages.map((stage) => (
                <span key={stage.key} className="flex items-center gap-1.5">
                  <span className="font-serif text-[13px] leading-none text-paper/72">
                    {stage.name}
                  </span>
                  <span className="flex gap-[2px]" aria-hidden="true">
                    {stage.events.map((id, i) => (
                      <span
                        key={id}
                        className={cn(
                          'size-[5px] rounded-[1px] transition-colors',
                          i < stage.done ? 'bg-gold/85' : 'bg-paper/15',
                        )}
                      />
                    ))}
                  </span>
                  <span className="hidden text-[9px] tracking-[0.08em] text-paper/25 md:inline">
                    {stage.asks}
                  </span>
                </span>
              ))}
            </div>

            <span
              className={cn(
                'shrink-0 text-[9.5px] tracking-[0.16em]',
                progress?.open ? 'text-gold/80' : 'text-paper/32',
              )}
            >
              {progress?.open
                ? '玄武门已开'
                : `再走 ${(progress?.total ?? 0) - (progress?.done ?? 0)} 则`}
            </span>
          </div>
        </section>
      )}

      {/* ── 轮播 ── */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1240px] min-h-0 flex-1 items-stretch px-4 py-3 sm:px-8 2xl:max-w-[1480px]">
        <div className="relative flex w-full min-w-0 items-center justify-center">
          {/* 聚光：把当前这一卷从暗场里托出来 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_42%_58%_at_50%_48%,oklch(0.76_0.09_80/0.085)_0%,transparent_72%)]"
          />
          {items.map(({ event, index }, pos) => {
            const offset = pos - active
            const abs = Math.abs(offset)
            return (
              <EventCard
                key={event.id}
                event={event}
                ordinal={ORDINAL[pos] ?? String(pos + 1)}
                offset={offset}
                done={completed.includes(index)}
                unlocked={isEventUnlocked(index, completed)}
                isCurrent={current === index}
                justUnlocked={highlight === index}
                prevName={index > 0 ? character.events[index - 1].name : ''}
                onClick={() => (abs === 0 ? openAt(pos) : setActive(pos))}
              />
            )
          })}
        </div>

        {/* 左右两侧的翻卷区：整条可点 */}
        <EdgeArrow dir="prev" disabled={active === 0} onClick={() => go(-1)} />
        <EdgeArrow dir="next" disabled={active === last} onClick={() => go(1)} />
      </div>

      {/* ── 卷签条：按三幕分段 ──
          一生的三幕不是三个关卡，是三段人生。
          分段之后，玩家能看见「这一幕只剩一则了」，
          而不是盯着一条永远一样长的进度条。 */}
      <nav
        aria-label="事件卷次"
        className="relative z-20 mx-auto flex w-full max-w-[1240px] items-stretch gap-2 px-4 sm:px-8"
      >
        {actsOf(character).map((group) => {
          const groupDone = group.items.filter(({ index }) => completed.includes(index)).length
          return (
            <div key={group.act} className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex flex-wrap items-baseline gap-x-1.5 text-[9px] tracking-[0.22em]">
                <span className="text-gold/60">{group.title}</span>
                {group.span.fromAge ? (
                  <span className="text-paper/28 tabular-nums">
                    你 {group.span.fromAge}
                    {group.span.toAge && group.span.toAge !== group.span.fromAge
                      ? `–${group.span.toAge}`
                      : ''}{' '}
                    岁
                  </span>
                ) : null}
                <span className="text-paper/20 tabular-nums">
                  {groupDone}/{group.items.length}
                </span>
              </span>
              <div className="flex items-stretch gap-1.5">
                {group.items.map(({ event, index }) => {
                  const pos = items.findIndex((it) => it.index === index)
                  const isActive = pos === active
                  const isDone = completed.includes(index)
                  const unlocked = isEventUnlocked(index, completed)
                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => setActive(pos)}
                      aria-current={isActive ? 'step' : undefined}
                      className={cn(
                        'group relative flex min-w-0 flex-1 items-center gap-2 border-t px-2 pt-2 pb-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                        isActive ? 'border-t-gold/80' : 'border-t-paper/12 hover:border-t-paper/35',
                      )}
                    >
                      <span
                        className={cn(
                          'font-display text-[13px] leading-none transition-colors',
                          isActive ? 'text-gold' : isDone ? 'text-paper/55' : unlocked ? 'text-paper/45' : 'text-paper/25',
                        )}
                      >
                        {ORDINAL[pos] ?? pos + 1}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            'block truncate text-[10px] tracking-[0.14em] transition-colors',
                            isActive ? 'text-paper/85' : 'text-paper/40',
                          )}
                        >
                          {event.name}
                        </span>
                        <span className="hidden text-[9px] whitespace-nowrap text-paper/28 tabular-nums sm:block">
                          {yearLabel(event.year)}
                        </span>
                      </span>
                      {isDone ? (
                        <Check className="hidden size-3 shrink-0 text-gold/70 sm:block" aria-hidden="true" />
                      ) : !unlocked ? (
                        <Lock className="hidden size-2.5 shrink-0 text-paper/25 sm:block" aria-hidden="true" />
                      ) : (
                        isActive && <span className="size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* ── 底栏操作 ── */}
      <div className="relative z-20 mx-auto mt-2 flex w-full max-w-[1240px] items-center justify-between gap-3 px-4 pb-4 sm:px-8 sm:pb-5">
        {/* 手机 / 平板的翻页（大屏用两侧翻卷区） */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <MiniArrow dir="prev" disabled={active === 0} onClick={() => go(-1)} />
          <span className="text-[10px] tracking-[0.2em] text-paper/35 tabular-nums">
            {active + 1} / {items.length}
          </span>
          <MiniArrow dir="next" disabled={active === last} onClick={() => go(1)} />
        </div>

        <p className="hidden text-[10px] tracking-[0.22em] text-paper/35 lg:block">
          点两侧翻卷 · ← → 亦可 · Enter 演绎 · 历史锚点不因重玩而改写
        </p>

        <div className="flex items-center gap-2">
          {done >= total ? (
            <button
              type="button"
              onClick={onEnding}
              className="group flex items-center gap-2 border border-gold/60 bg-gold/12 px-4 py-2 text-[11px] tracking-[0.24em] text-gold transition-colors hover:bg-gold hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <BookOpen className="size-3.5" aria-hidden="true" />
              查看史评结局
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAt(active)}
              className={cn(
                'group flex items-center gap-2 border px-5 py-2 text-[11px] tracking-[0.24em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                activeUnlocked
                  ? 'border-primary bg-primary text-primary-foreground hover:brightness-110'
                  : 'border-paper/15 text-paper/35 hover:border-paper/30',
              )}
            >
              {activeUnlocked ? (
                <>
                  <Play className="size-3.5" aria-hidden="true" />
                  {activeDone ? '重 演 此 则' : '演 绎 此 则'}
                </>
              ) : (
                <>
                  <Lock className="size-3.5" aria-hidden="true" />
                  尚 未 解 锁
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

/* ── 一张事件卡 ── */

function EventCard({
  event,
  ordinal,
  offset,
  done,
  unlocked,
  isCurrent,
  justUnlocked,
  prevName,
  onClick,
}: {
  event: GameEvent
  ordinal: string
  offset: number
  done: boolean
  unlocked: boolean
  isCurrent: boolean
  justUnlocked: boolean
  prevName: string
  onClick: () => void
}) {
  const abs = Math.abs(offset)
  const centered = abs === 0
  const visible = abs <= 2

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${event.name} · ${yearLabel(event.year)}${unlocked ? '' : ' · 未解锁'}`}
      aria-hidden={!visible}
      tabIndex={centered ? 0 : -1}
      style={{
        transform: `translateX(${offset * 104}%) scale(${1 - Math.min(abs, 2) * 0.075})`,
        opacity: visible ? 1 - Math.min(abs, 2) * 0.55 : 0,
        zIndex: 20 - abs,
        pointerEvents: visible && abs <= 1 ? 'auto' : 'none',
      }}
      className={cn(
        'group absolute h-[clamp(300px,50vh,452px)] w-[min(88vw,620px)] overflow-hidden border text-left transition-[transform,opacity,box-shadow] duration-[620ms] ease-[cubic-bezier(.22,.9,.3,1)] will-change-transform',
        centered
          ? 'border-gold/45 shadow-[0_34px_90px_-32px_oklch(0_0_0/1)]'
          : 'border-paper/10 shadow-none',
        justUnlocked && 'ring-2 ring-gold/50',
        !unlocked && 'cursor-not-allowed',
      )}
    >
      {/* 场景图 */}
      <Image
        src={event.scene.image}
        alt=""
        fill
        sizes="(max-width: 640px) 88vw, 620px"
        style={{
          filter: unlocked
            ? `${event.scene.filter} brightness(1.28) saturate(1.05)`
            : `${event.scene.filter} grayscale(0.55) brightness(1.6)`,
          objectPosition: event.scene.position,
        }}
        className="object-cover"
      />

      {/* 压暗：上轻下重，托住标题 */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.07_0.006_50/0.97)_0%,oklch(0.08_0.008_50/0.8)_24%,oklch(0.09_0.01_50/0.12)_56%,oklch(0.09_0.01_50/0.4)_100%)]"
      />
      {/* 悬停时的一线暖光 */}
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-0 transition-opacity duration-500 [background:radial-gradient(ellipse_70%_50%_at_50%_18%,oklch(0.8_0.09_78/0.13),transparent_72%)] group-hover:opacity-100"
      />
      {/* 内框 */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-2 border transition-colors duration-500',
          centered ? 'border-gold/25' : 'border-paper/8',
        )}
      />

      {/* 未居中的两扇统一压暗，避免亮画面的旁卡抢走视线 */}
      {!centered && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 bg-ink/50" />
      )}

      {/* 未解锁：一枚「封」印 */}
      {!unlocked && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 -rotate-6 items-center justify-center border-2 border-[oklch(0.55_0.16_28)]/70 bg-[oklch(0.16_0.02_45)]/20 font-display text-2xl text-[oklch(0.62_0.17_28)]/80 backdrop-blur-[1px]"
        >
          封
        </span>
      )}

      {/* 左上：卷次 + 类型 */}
      <div className="absolute top-4 left-4 flex items-center gap-2.5 sm:top-5 sm:left-5">
        <span className="font-display text-lg leading-none text-gold/85">{ordinal}</span>
        <span className="h-3 w-px bg-paper/25" aria-hidden="true" />
        <span
          className={cn(
            'px-1.5 py-0.5 text-[9px] tracking-[0.2em]',
            !unlocked
              ? 'border border-paper/20 text-paper/35'
              : event.type === 'Boss'
                ? 'bg-primary text-primary-foreground'
                : event.type === '精英'
                  ? 'border border-gold/60 text-gold'
                  : 'border border-paper/25 text-paper/60',
          )}
        >
          {event.type}
        </span>
        {isCurrent && unlocked && !done && (
          <span className="bg-gold px-1.5 py-0.5 text-[9px] tracking-[0.2em] text-ink">当前</span>
        )}
      </div>

      {/* 右上：年份 + 难度 */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5 sm:top-5 sm:right-5">
        <span className="font-display text-sm text-paper/70 tabular-nums">{yearLabel(event.year)}</span>
        <DifficultyDots level={event.difficulty} muted={!unlocked} />
      </div>

      {/* 底部题记 */}
      <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
        <p className="text-[9.5px] tracking-[0.28em] text-gold/70">{event.era}</p>
        <h2 className="mt-1.5 font-display text-[26px] leading-tight text-paper/95 sm:text-[30px]">
          {event.name}
        </h2>
        <p
          className={cn(
            'mt-2 line-clamp-2 text-[11px] leading-relaxed sm:text-xs',
            unlocked ? 'text-paper/60' : 'text-paper/35',
          )}
        >
          {!unlocked ? (
            `承「${prevName}」之后方可展卷`
          ) : event.because ? (
            /* 目录上要回答的不是「这一则讲什么」，是「为什么会有这一则」。
               because 一句话就是因果链上的一节 */
            <>
              <span className="mr-1 text-gold/45">因为</span>
              {event.because}
            </>
          ) : (
            event.description
          )}
        </p>

        <div className="mt-3 flex items-center gap-2 border-t border-paper/12 pt-2.5">
          {done ? (
            <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-gold">
              <Check className="size-3" aria-hidden="true" /> 已收录 · 可重演
            </span>
          ) : unlocked ? (
            <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-paper/70">
              <Play className="size-2.5" aria-hidden="true" />
              展卷入戏
              <ArrowRight
                className="size-3 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-paper/35">
              <Lock className="size-2.5" aria-hidden="true" /> 尚未解锁
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

/* ── 控件 ── */

/* ── 左右翻卷区：整条竖直区域都可点，中间一枚大圆钮 ── */

function EdgeArrow({
  dir,
  disabled,
  onClick,
}: {
  dir: 'prev' | 'next'
  disabled: boolean
  onClick: () => void
}) {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 'prev' ? '上一则' : '下一则'}
      className={cn(
        'group absolute inset-y-0 z-30 hidden w-[100px] items-center justify-center transition-opacity duration-500 lg:flex xl:w-[124px]',
        dir === 'prev' ? 'left-0' : 'right-0',
        disabled ? 'cursor-default opacity-45' : 'cursor-pointer',
      )}
    >
      {/* 悬停时整条透出侧边压墨，提示「这一整条都能点」 */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100',
          dir === 'prev'
            ? 'bg-[linear-gradient(to_right,oklch(0.07_0.008_50/0.82)_0%,oklch(0.08_0.01_50/0.34)_56%,transparent_100%)]'
            : 'bg-[linear-gradient(to_left,oklch(0.07_0.008_50/0.82)_0%,oklch(0.08_0.01_50/0.34)_56%,transparent_100%)]',
        )}
      />
      {/* 卷边：一条竖直细线 */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-[10%] w-px bg-paper/12 transition-colors duration-500 group-hover:bg-gold/45',
          dir === 'prev' ? 'left-[22%]' : 'right-[22%]',
        )}
      />

      {/* 大圆钮 */}
      <span
        aria-hidden="true"
        className={cn(
          'relative flex size-[68px] items-center justify-center rounded-full border transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out lg:size-[86px]',
          disabled
            ? 'border-paper/12 bg-ink/25 text-paper/25'
            : 'border-gold/45 bg-ink/70 text-gold/85 backdrop-blur-[3px] group-hover:scale-[1.07] group-hover:border-gold group-hover:bg-gold group-hover:text-ink group-hover:shadow-[0_0_42px_oklch(0.74_0.09_80/0.45)]',
        )}
      >
        <Icon className="size-9 lg:size-12" strokeWidth={1.2} aria-hidden="true" />
        {/* 悬停时圆钮外的一圈涟漪 */}
        {!disabled && (
          <span
            aria-hidden="true"
            className="absolute -inset-2 rounded-full border border-gold/0 transition-[border-color,transform] duration-500 group-hover:scale-110 group-hover:border-gold/25"
          />
        )}
      </span>

      {/* 竖排小字，点明这一条是翻卷 */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-[calc(50%+62px)] hidden text-[10px] tracking-[0.42em] [writing-mode:vertical-rl] transition-colors duration-300 xl:block',
          disabled ? 'text-paper/25' : 'text-paper/35 group-hover:text-gold/90',
        )}
      >
        {dir === 'prev' ? '上一则' : '下一则'}
      </span>
    </button>
  )
}

function MiniArrow({
  dir,
  disabled,
  onClick,
}: {
  dir: 'prev' | 'next'
  disabled: boolean
  onClick: () => void
}) {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 'prev' ? '上一则' : '下一则'}
      className={cn(
        'flex size-10 items-center justify-center border transition-colors',
        disabled ? 'border-paper/10 text-paper/15' : 'border-gold/40 text-gold/80 active:bg-gold/20',
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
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
          className={cn(
            'size-1.5 rotate-45 transition-colors',
            i <= level ? (muted ? 'bg-paper/20' : 'bg-gold/80') : 'bg-paper/15',
          )}
        />
      ))}
    </span>
  )
}

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { playSound } from '@/lib/audio'
import { cn } from '@/lib/utils'

const ORDINAL = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']

/**
 * 一则结束 → 下一则开演之间的那道接缝。
 *
 * 原来的流程是：结算页点「收录」→ 退回择事页 → 自己找到下一则 → 再点开。
 * 三则本来就短，中间这一趟来回把「一条人物线」切成了三个独立关卡。
 * 这里改成：收录之后直接接这场过场，把「上一则已录、下一则叫什么」说清楚，
 * 然后自己走进下一则的开场对白 —— 玩家的手不用再抬起来找按钮。
 */
export function ChapterBridge({
  total,
  recorded,
  next,
  characterName,
  previousName,
  note,
  crossing,
  sound,
  onDone,
}: {
  /** 这一条线共几则 */
  total: number
  /** 含本则在内，已经录了几则 */
  recorded: number
  /** 下一则；为空表示这条线走完了，接史评 */
  next?: { index: number; name: string } | null
  characterName: string
  previousName: string
  /** 比如新解锁的记忆卡 */
  note?: string
  /** 跨幕：这不是「下一则」，是「十年之后」。过场该把这句话说出来 */
  crossing?: { title: string; years: number; age?: number; fromAge?: number }
  sound: { muted: boolean; volume: number }
  onDone: () => void
}) {
  const [leaving, setLeaving] = useState(false)
  /** 刚挂上的半秒不接招：点「收录」的那一下余波别把过场也点掉 */
  const ready = useRef(false)

  const words = next ? ['史', '笔', '已', '落'] : ['三', '则', '已', '录']
  const tail = next ? '续演' : '史评'
  const subject = next ? next.name : characterName

  useEffect(() => {
    const id = setTimeout(() => {
      ready.current = true
    }, 460)
    return () => clearTimeout(id)
  }, [])

  /* 落笔声起手，印章落下时补一记闷响 */
  useEffect(() => {
    playSound('brush', { muted: sound.muted, volume: sound.volume })
    const id = setTimeout(() => playSound('stamp', { muted: sound.muted, volume: sound.volume }), 760)
    return () => clearTimeout(id)
  }, [sound.muted, sound.volume])

  const close = useCallback(() => {
    if (!ready.current) return
    if (leaving) return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setLeaving(true)
  }, [leaving, sound.muted, sound.volume])

  /* onDone 是父层每次渲染都新建的内联函数，直接写进依赖数组的话，
     父级一重渲染计时器就被清掉重来，460ms 永远走不完 —— 过场就停在原地了。
     收进 ref，计时器只认 leaving。 */
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  /* 淡出完了才交棒，下一则的开场才不会被硬切出来 */
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => doneRef.current(), 460)
    return () => clearTimeout(id)
  }, [leaving])

  /* 过场不是关卡，没人点也自己走完 */
  useEffect(() => {
    const id = setTimeout(close, 2700)
    return () => clearTimeout(id)
  }, [close])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <div
      role="dialog"
      aria-label="章回过渡"
      aria-live="polite"
      onClick={close}
      className={cn(
        'animate-veil-in fixed inset-0 z-[55] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-ink text-paper transition-opacity duration-[450ms] ease-out',
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      {/* 墨色自中缝洇开，和「请做出决策」是同一套底 */}
      <div
        aria-hidden="true"
        className="animate-veil-wash absolute inset-0 bg-[radial-gradient(circle_at_50%_44%,oklch(0.24_0.018_60/0.92)_0%,oklch(0.13_0.011_55/0.72)_40%,oklch(0.08_0.007_50/1)_80%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.5)_0_1px,transparent_1px_6px)]"
      />
      {/* 上下压边 */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(to_bottom,oklch(0.06_0.006_50),transparent)]"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_top,oklch(0.06_0.006_50),transparent)]"
      />
      <span aria-hidden="true" className="absolute inset-4 border border-paper/10 sm:inset-6" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden font-display text-[44vmin] leading-none text-paper/[0.018] select-none"
      >
        {next ? '续' : '终'}
      </span>
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-8 hidden -translate-y-1/2 text-[10px] tracking-[0.5em] text-paper/18 [writing-mode:vertical-rl] lg:block"
      >
        一 则 一 境
      </span>
      <span
        aria-hidden="true"
        className="absolute top-1/2 right-8 hidden -translate-y-1/2 text-[10px] tracking-[0.5em] text-paper/18 [writing-mode:vertical-rl] lg:block"
      >
        录 而 后 续
      </span>

      {/* 顶栏：上一则已录 / 第几则 */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-7 pt-7 sm:px-10 sm:pt-9">
        <p
          className="animate-veil-rise text-[10px] tracking-[0.34em] text-paper/35"
          style={{ animationDelay: '60ms' }}
        >
          {previousName}
          <span aria-hidden="true" className="mx-2 text-paper/20">
            ·
          </span>
          <span className="text-gold/70">已 录</span>
        </p>
        <p
          className="animate-veil-rise text-[10px] tracking-[0.3em] text-paper/30 tabular-nums"
          style={{ animationDelay: '120ms' }}
        >
          {next ? `第 ${ORDINAL[next.index] ?? next.index + 1} 则` : '终 章'}
          <span aria-hidden="true" className="mx-1.5 text-paper/15">
            /
          </span>共 {ORDINAL[total - 1] ?? total} 则
        </p>
      </div>

      {/* 三列竖排，自右向左：史笔已落 / 续演 / 下一则 */}
      <div className="relative z-10 my-auto flex flex-row-reverse items-center justify-center gap-7 px-6 pt-16 sm:gap-12 sm:pt-20">
        <div className="flex flex-col items-center">
          {words.map((word, i) => (
            <span
              key={`${word}-${i}`}
              className={cn(
                /* 只按宽度缩放会在矮窗口（分屏、横屏）里把四字顶出屏幕，
                   这里把高度也算进去：10.5vh × 4 字 ≈ 一半屏高 */
                'animate-veil-word font-display text-[clamp(30px,min(6vw,10.5vh),88px)] leading-[1.16]',
                i === words.length - 1
                  ? 'text-gold drop-shadow-[0_0_26px_oklch(0.74_0.09_80/0.42)]'
                  : 'text-paper/92',
              )}
              style={{ animationDelay: `${140 + i * 80}ms` }}
            >
              {word}
            </span>
          ))}
        </div>

        <span
          aria-hidden="true"
          className="animate-bridge-rule w-[1.5px] self-stretch origin-top bg-[linear-gradient(to_bottom,transparent,oklch(0.74_0.09_80/0.5),oklch(0.5_0.15_30/0.4),transparent)]"
          style={{ animationDelay: '420ms' }}
        />

        <div className="flex flex-col items-center gap-2">
          <span
            className="animate-veil-rise text-[11px] tracking-[0.42em] text-paper/40"
            style={{ animationDelay: '520ms' }}
          >
            {tail}
          </span>
          <span
            aria-hidden="true"
            className="animate-veil-line h-7 w-px bg-[linear-gradient(to_bottom,oklch(0.74_0.09_80/0.45),transparent)]"
            style={{ animationDelay: '560ms' }}
          />
          <div
            className="animate-veil-rise flex flex-col items-center gap-1 font-display text-[clamp(17px,min(2.5vw,3.8vh),34px)] leading-[1.3] tracking-[0.24em] text-paper/88"
            style={{ animationDelay: '600ms' }}
          >
            {subject.split('').map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
          {/* 落款：印章压在这一列的脚下 */}
          <span
            aria-hidden="true"
            className="animate-seal-stamp mt-2 inline-flex size-10 sm:size-12 items-center justify-center rounded-[2px] border-2 border-primary-foreground/55 bg-primary font-display text-lg leading-none text-primary-foreground shadow-[0_10px_24px_-10px_oklch(0_0_0/0.9)] sm:size-11"
            style={{ animationDelay: '800ms' }}
          >
            {next ? '录' : '终'}
          </span>
        </div>
      </div>

      {/* 底部：三则的进度与去路 */}
      <div className="relative z-10 mt-6 flex flex-col items-center gap-3 px-6 pb-6 sm:mt-10 sm:pb-10">
        {/* 跨幕：把「过了多少年」摆到最显眼的位置。
            年号是噪音，岁数才是信号 —— 玩家在这里第一次知道自己几岁了 */}
        {crossing && (
          <div
            className="animate-veil-rise flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1"
            style={{ animationDelay: '760ms' }}
          >
            <span className="text-[10.5px] tracking-[0.34em] text-gold/75">
              {crossing.title}
            </span>
            <span className="font-display text-[clamp(19px,2.3vw,28px)] leading-none tracking-[0.14em] text-paper/88">
              {crossing.years > 0 ? `+${crossing.years} 年` : '同年'}
            </span>
            {crossing.age ? (
              <span className="text-[13px] tracking-[0.18em] text-paper/70 tabular-nums">
                {crossing.fromAge ? `你 ${crossing.fromAge} 岁 → ${crossing.age} 岁` : `你 ${crossing.age} 岁`}
              </span>
            ) : null}
          </div>
        )}
        {/* 接缝上要说两件事：这一战你长了什么、得了哪张牌。
            一行说不完，就分行 —— 挤成一句，玩家只会跳过 */}
        {note && (
          <span className="flex flex-col items-center gap-1.5">
            {note.split('\n').map((line, i) => (
              <span
                key={line}
                className={cn(
                  'animate-veil-rise text-[10px] tracking-[0.26em]',
                  i === 0 ? 'text-gold/62' : 'text-paper/38',
                )}
                style={{ animationDelay: `${1020 + i * 180}ms` }}
              >
                {line}
              </span>
            ))}
          </span>
        )}
        <div className="flex items-center gap-1.5" aria-label={`已录 ${recorded} / ${total}`}>
          {Array.from({ length: total }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'h-[4px] rounded-full transition-colors',
                i < recorded ? 'w-10 bg-gold/70' : i === recorded ? 'w-10 bg-primary/85' : 'w-10 bg-paper/22',
              )}
            />
          ))}
        </div>
        <span
          className="animate-veil-rise flex items-center gap-1 text-[10px] tracking-[0.3em] text-paper/30"
          style={{ animationDelay: '980ms' }}
        >
          {next ? '点击继续' : '点击观史评'}
          <ChevronRight className="size-3" aria-hidden="true" />
        </span>
      </div>
    </div>
  )
}

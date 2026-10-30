'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronRight, ScrollText } from 'lucide-react'
import { playSound } from '@/lib/audio'
import { cn } from '@/lib/utils'
import { Seal } from './seal'
import type { GameEvent } from '@/lib/game-data'

/**
 * 「史书写道」那一页，从结算页里搬出来，单独做一场。
 *
 * 原来它挤在结算页底部的一条窄缝里：一行标题、一句正文、一个「看全部」，
 * 展开之后每行只有十一二像素 —— 那是这本游戏里最该被读的东西，却最看不清。
 *
 * 这里给它整整一屏，并且分成三拍走：
 *   一拍 · 起卷 —— 年号、卷名、这一策落成的一行大字；
 *   二拍 · 记事 —— 史文按句落下，一句一行，慢慢看完；
 *   三拍 · 论曰 —— 「何以如此」另起一段，落一枚胜/失/未的印。
 * 全文随时可翻（右下角「史记全文」），跳过随时可按（右上角）。
 */
export function HistoryInterlude({
  event,
  phase,
  nextEventName,
  sound,
  onDone,
  onCatalog,
}: {
  event: GameEvent
  /** 这一局的结果 —— 印上刻哪个字 */
  phase: 'won' | 'lost' | 'drawn'
  nextEventName?: string
  sound: { muted: boolean; volume: number }
  onDone: () => void
  onCatalog: () => void
}) {
  const [beat, setBeat] = useState(0)
  const [full, setFull] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const last = 2

  const choice = event.history.choice
  const lines = useMemo(() => sentencesOf(event.history.result), [event.history.result])

  /* 起手一声落笔。只响一次，翻页不再盖过读字的安静 */
  useEffect(() => {
    playSound('brush', { muted: sound.muted, volume: sound.volume })
  }, [sound.muted, sound.volume])

  /* 走到论曰，补一记印章落下的闷响 */
  useEffect(() => {
    if (beat !== last) return
    const id = setTimeout(
      () => playSound('stamp', { muted: sound.muted, volume: sound.volume }),
      620,
    )
    return () => clearTimeout(id)
  }, [beat, last, sound.muted, sound.volume])

  const next = useCallback(() => {
    if (leaving) return
    if (beat >= last) return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setBeat((b) => Math.min(last, b + 1))
  }, [beat, last, leaving, sound.muted, sound.volume])

  const close = useCallback(() => {
    if (leaving) return
    setLeaving(true)
    playSound('page', { muted: sound.muted, volume: sound.volume })
  }, [leaving, sound.muted, sound.volume])

  /* 淡出完了才交棒；交完自己从树上摘掉 —— 万一下一层没接住，
     留下的不该是一个不可见的全屏层，而该是一张干净的结算页。
     onDone 是父层内联函数，写进依赖会被父级重渲染不断重置计时器，所以收进 ref。 */
  const [gone, setGone] = useState(false)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => {
      setGone(true)
      doneRef.current()
    }, 440)
    return () => clearTimeout(id)
  }, [leaving])

  /* 键盘：空格/回车/→ 翻页，Esc 关全文或直接跳到论曰 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (full) setFull(false)
        else if (beat < last) setBeat(last)
        else close()
        return
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        if (full) return
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [beat, close, full, last, next])

  /* 交棒之后这一册就收起来，别留一层看不见的膜盖着结算页 */
  if (gone) return null

  return (
    <div
      role="dialog"
      aria-label="史书写道"
      aria-live="polite"
      onClick={beat < last ? next : undefined}
      className={cn(
        /* 矮窗口（笔记本分屏、横屏手机）下三拍放不进一屏：允许纵滚，
           否则第三拍的「续演」会被裁在屏幕外，整层又不响应点击，就成了死局 */
        'animate-veil-in fixed inset-0 z-[58] overflow-y-auto overscroll-contain bg-ink text-paper',
        beat < last && 'cursor-pointer',
        leaving ? 'pointer-events-none opacity-0 transition-opacity duration-[420ms] ease-out' : '',
      )}
    >
      {/* ── 底：他退之后的那一幕，退到很远的地方当背景 ──
          改成 fixed：内容可滚，画不跟着滚，始终铺满一屏 */}
      <div aria-hidden="true" className="fixed inset-0">
        <div className="animate-slow-push absolute inset-0">
          <Image
            src={event.scene.image}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={{
              objectPosition: event.scene.position,
              filter: 'grayscale(0.46) sepia(0.32) brightness(0.64) contrast(1.04)',
              opacity: 0.72,
            }}
          />
        </div>
        {/* 中间压黑给字让位，四边留一点画 —— 像灯下展卷 */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_72%_64%_at_50%_46%,oklch(0.07_0.006_50/0.9)_0%,oklch(0.06_0.006_48/0.74)_54%,oklch(0.04_0.004_46/0.46)_100%)]" />
        {/* 宣纸的竖纹 */}
        <div className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(91deg,oklch(0.92_0.02_80/0.6)_0_1px,transparent_1px_7px)]" />
        <span className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(to_bottom,oklch(0.05_0.005_48),transparent)]" />
        <span className="absolute inset-x-0 bottom-0 h-32 bg-[linear-gradient(to_top,oklch(0.05_0.005_48),transparent)]" />
        <span className="absolute inset-4 border border-paper/10 sm:inset-6" />
      </div>

      {/* 左：年号竖排。像册页的边款 */}
      <p
        aria-hidden="true"
        className="absolute top-1/2 left-7 hidden -translate-y-1/2 text-[10px] tracking-[0.52em] text-paper/22 [writing-mode:vertical-rl] lg:block"
      >
        {event.era}
      </p>

      {/* ── 顶栏 ── */}
      <div className="fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-8">
        <div className="min-w-0">
          <p className="animate-veil-rise text-[9.5px] tracking-[0.34em] text-gold/60">
            {event.name}
            <span aria-hidden="true" className="mx-1.5 text-paper/20">
              ·
            </span>
            {event.era}
          </p>
          <p
            className="animate-veil-rise mt-1 text-[9px] tracking-[0.3em] text-paper/30"
            style={{ animationDelay: '90ms' }}
          >
            第 {beat + 1} 拍 / 共 3 拍
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (beat < last) setBeat(last)
            else close()
          }}
          className="animate-veil-rise flex shrink-0 items-center gap-1 rounded-sm border border-paper/15 px-2.5 py-1 text-[10px] tracking-[0.24em] text-paper/40 transition-colors hover:border-paper/35 hover:text-paper/70"
          style={{ animationDelay: '60ms' }}
        >
          {beat < last ? '跳过' : '略 过'}
          <ChevronRight className="size-3" aria-hidden="true" />
        </button>
      </div>

      {/* ── 正文：三拍共用一列 ── */}
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[48rem] flex-col justify-center px-6 py-20 sm:px-12 sm:py-24">
        {beat === 0 && (
          <div key="beat-0" className="flex flex-col items-center text-center">
            <p
              className="animate-veil-rise text-[10px] tracking-[0.5em] text-gold/65"
              style={{ animationDelay: '60ms' }}
            >
              史 书 写 道
            </p>

            <div
              className="animate-rule-widen mt-4 h-px w-24 bg-[linear-gradient(to_right,transparent,oklch(0.74_0.09_80/0.6),transparent)]"
              style={{ animationDelay: '180ms' }}
            />

            <h2 className="mt-7 font-display text-[clamp(26px,3.6vw,44px)] leading-[1.3] tracking-[0.07em] text-paper/95">
              {Array.from(choice).map((ch, i) => (
                <span
                  key={`${ch}-${i}`}
                  className="animate-ending-word inline-block"
                  style={{ animationDelay: `${280 + i * 52}ms` }}
                >
                  {ch}
                </span>
              ))}
            </h2>

            <p
              className="animate-veil-rise mt-6 max-w-[30em] text-[12px] leading-[2] tracking-[0.1em] text-paper/45"
              style={{ animationDelay: `${420 + Array.from(choice).length * 52}ms` }}
            >
              {event.era}
              <span aria-hidden="true" className="mx-2 text-paper/20">
                ·
              </span>
              {event.name}
            </p>

            <span
              className="animate-veil-rise mt-10 flex items-center gap-1 text-[10.5px] tracking-[0.34em] text-paper/45"
              style={{ animationDelay: '1500ms' }}
            >
              点此翻页
              <ChevronRight className="size-3" aria-hidden="true" />
            </span>
          </div>
        )}

        {beat === 1 && (
          <div key="beat-1" className="flex flex-col">
            <div className="flex items-center gap-3">
              <p className="animate-subtitle-rise text-[10.5px] tracking-[0.46em] text-gold/80">
                史 书 写 道
              </p>
              <span
                aria-hidden="true"
                className="animate-rule-widen h-px flex-1 origin-left bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.45),transparent)]"
                style={{ animationDelay: '120ms' }}
              />
            </div>

            <div className="mt-7 space-y-4">
              {lines.map((line, i) => (
                <p
                  key={`${i}-${line.slice(0, 8)}`}
                  className="animate-veil-rise font-display text-[clamp(17px,1.7vw,21px)] leading-[2.05] tracking-[0.035em] text-paper/90"
                  style={{ animationDelay: `${220 + i * 260}ms` }}
                >
                  {line}
                </p>
              ))}
            </div>

            <span
              className="animate-veil-rise mt-12 flex items-center gap-1 text-[10.5px] tracking-[0.34em] text-paper/45"
              style={{ animationDelay: `${320 + lines.length * 260}ms` }}
            >
              点此继读
              <ChevronRight className="size-3" aria-hidden="true" />
            </span>
          </div>
        )}

        {beat === last && (
          <div key="beat-2" className="flex flex-col">
            <div className="flex items-center gap-3">
              <p className="animate-subtitle-rise text-[10.5px] tracking-[0.46em] text-gold/80">
                何 以 如 此
              </p>
              <span
                aria-hidden="true"
                className="animate-rule-widen h-px flex-1 origin-left bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.4),transparent)]"
                style={{ animationDelay: '120ms' }}
              />
            </div>

            <p
              className="animate-veil-rise mt-6 max-w-[38em] border-l-2 border-gold/35 pl-4 text-[clamp(15.5px,1.45vw,18.5px)] leading-[2.1] tracking-[0.03em] text-paper/80"
              style={{ animationDelay: '240ms' }}
            >
              {event.history.analysis}
            </p>

            {/* 落款：压在论曰右下角，像卷末那一笔 */}
            <div
              className="animate-veil-rise mt-8 flex items-end justify-end gap-3.5 pr-1"
              style={{ animationDelay: '560ms' }}
            >
              <span className="pb-1.5 text-right">
                <span className="block text-[10.5px] tracking-[0.2em] text-paper/45">
                  {event.era}
                </span>
                <span className="mt-1 block font-display text-[13.5px] tracking-[0.2em] text-paper/72">
                  {phase === 'lost' ? '此 页 无 名' : '史 笔 已 落'}
                </span>
                <span className="mt-1 block text-[10.5px] tracking-[0.12em] text-paper/40">
                  {phase === 'lost'
                    ? '史书只记成了的事'
                    : phase === 'drawn'
                      ? '他没退，你也没垮'
                      : '这一则是你的了'}
                </span>
              </span>
              <span className="inline-block -rotate-[5deg]">
                <Seal
                  text={phase === 'won' ? '胜' : phase === 'lost' ? '失' : '未'}
                  className={cn(
                    'size-12 text-xl shadow-[0_0_26px_-6px_oklch(0_0_0/0.9)] sm:size-14',
                    phase === 'won'
                      ? 'border-ink/40 bg-gold text-ink outline-gold/30'
                      : 'outline-primary/25',
                  )}
                />
              </span>
            </div>

            <div
              className="animate-veil-rise mt-7 flex flex-wrap items-center gap-2 border-t border-paper/10 pt-6"
              style={{ animationDelay: '860ms' }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  close()
                }}
                className="group flex h-11 flex-1 items-center justify-center gap-2 rounded-sm border border-gold bg-gold/15 px-5 text-[13px] tracking-[0.2em] text-gold transition-all hover:bg-gold hover:text-ink sm:flex-none sm:px-8"
              >
                {phase === 'lost' ? '收 拾 残 局' : nextEventName ? `续演 · ${nextEventName}` : '观 · 史 评'}
                <ChevronRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  playSound('page', { muted: sound.muted, volume: sound.volume })
                  onCatalog()
                }}
                className="flex h-11 items-center rounded-sm border border-paper/20 px-4 text-[11.5px] tracking-[0.18em] text-paper/50 transition-colors hover:border-paper/40 hover:text-paper/80"
              >
                回目录
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 底栏：三拍的进度，与随时可翻的全文 ── */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 px-6 pb-6 sm:px-10 sm:pb-8">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            playSound('page', { muted: sound.muted, volume: sound.volume })
            setFull(true)
          }}
          className="animate-veil-rise flex items-center gap-1.5 rounded-sm border border-paper/20 px-2.5 py-1 text-[10px] tracking-[0.22em] text-paper/50 transition-colors hover:border-gold/45 hover:text-gold/80"
          style={{ animationDelay: '320ms' }}
        >
          <ScrollText className="size-3" aria-hidden="true" />
          史记全文
        </button>

        <div className="flex items-center gap-1.5" aria-label={`第 ${beat + 1} 拍，共 3 拍`}>
          {Array.from({ length: 3 }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'h-[3px] rounded-full transition-all duration-500',
                i === beat ? 'w-8 bg-gold/80' : i < beat ? 'w-8 bg-gold/30' : 'w-8 bg-paper/15',
              )}
            />
          ))}
        </div>
      </div>

      {full && (
        <FullHistory
          event={event}
          onClose={() => {
            playSound('page', { muted: sound.muted, volume: sound.volume })
            setFull(false)
          }}
        />
      )}
    </div>
  )
}

/** 正文按句断开：句号、问号、叹号、分号各算一句 */
function sentencesOf(text: string) {
  return (text.match(/[^。！？；]+[。！？；]?/g) ?? [text])
    .map((s) => s.trim())
    .filter(Boolean)
}

/**
 * 「史记全文」：整页史实摊开，一口气读完。
 * 过场里是分拍递进的，这里则是完整的一册 —— 想快读、想回看，都从这儿走。
 */
function FullHistory({ event, onClose }: { event: GameEvent; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-label="史记全文"
      onClick={(e) => e.stopPropagation()}
      className="animate-veil-in fixed inset-0 z-[64] overflow-y-auto bg-[oklch(0.06_0.006_48/0.985)]"
    >
      {/* 同一幅定场画退到最后面，只当纸的纹理 */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <Image
          src={event.scene.image}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: event.scene.position, filter: 'grayscale(0.7) brightness(0.3)', opacity: 0.22 }}
        />
        <span className="absolute inset-0 bg-[oklch(0.055_0.005_48/0.9)]" />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[46rem] flex-col px-6 py-8 sm:px-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9.5px] tracking-[0.36em] text-gold/60">史 记 · 全 文</p>
            <p className="mt-1.5 font-display text-[19px] tracking-[0.06em] text-paper/90">
              {event.name}
            </p>
            <p className="mt-1 text-[10px] tracking-[0.24em] text-paper/35">{event.era}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-sm border border-paper/20 px-3 py-1.5 text-[11px] tracking-[0.2em] text-paper/55 transition-colors hover:border-paper/45 hover:text-paper/85"
          >
            收起
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-center py-10">
          <div className="space-y-7 border-t border-paper/12 pt-7">
            <section>
              <p className="text-[10px] tracking-[0.34em] text-gold/65">这 一 策</p>
              <p className="mt-2 font-display text-[clamp(18px,1.9vw,23px)] leading-[1.7] tracking-[0.05em] text-paper/92">
                {event.history.choice}
              </p>
            </section>

            <section>
              <p className="text-[10px] tracking-[0.34em] text-gold/65">史 书 写 道</p>
              <p className="mt-2 text-[clamp(15px,1.4vw,17.5px)] leading-[2.1] text-paper/84">
                {event.history.result}
              </p>
            </section>

            <section>
              <p className="text-[10px] tracking-[0.34em] text-gold/65">何 以 如 此</p>
              <p className="mt-2 border-l border-gold/25 pl-4 text-[clamp(14px,1.3vw,16.5px)] leading-[2.1] text-paper/70">
                {event.history.analysis}
              </p>
            </section>
          </div>
        </div>

        <p className="pt-8 text-[9.5px] tracking-[0.26em] text-paper/25">
          此页随时可回看 —— 牌局之外的这一年，也记在同一册里。
        </p>
      </div>
    </div>
  )
}

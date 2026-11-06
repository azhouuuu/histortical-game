'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { boons } from '@/lib/retainer-boon'
import type { Retainer } from '@/lib/game-data'
import { trialOf, voiceOf } from '@/lib/recruit-trial'
import { SanCaiTrial } from './trials/sancai'
import { ChouTrial } from './trials/chou'
import { SanWenTrial } from './trials/sanwen'
import { DuoShuoTrial } from './trials/duoshuo'

/* ── 求贤的一关 ──
   同一个壳，四副题。壳负责：把他摆在你面前、把规则摊开、把输赢收住。
   题由 lib/recruit-trial 分派 —— 谁考什么，按各人本事来。 */

export function RecruitTrial({
  retainer,
  light,
  sound,
  onQuit,
  onResult,
}: {
  retainer: Retainer
  /** 六维够：他愿意见你，出的是轻题 */
  light: boolean
  sound: { muted: boolean; volume: number }
  onQuit: () => void
  onResult: (won: boolean) => void
}) {
  const trial = trialOf(retainer.id)
  const voice = voiceOf(retainer.id)
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const [sure, setSure] = useState(false)
  const done = useRef(false)

  const finish = useCallback(
    (won: boolean) => {
      if (done.current) return
      done.current = true
      playSound(won ? 'stamp' : 'loss', { muted: sound.muted, volume: sound.volume })
      setVerdict(won)
    },
    [sound.muted, sound.volume],
  )

  /* 二次确认只是防手滑 —— 一旦起身，这一趟就算了 */
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 3200)
    return () => clearTimeout(t)
  }, [sure])

  return (
    <div
      role="dialog"
      aria-label={`求贤 · ${trial.name.replace(/\s/g, '')}`}
      className="fixed inset-0 z-[58] flex items-center justify-center bg-ink px-3 py-4 text-paper sm:px-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_54%_at_50%_12%,oklch(0.24_0.02_60/0.5)_0%,oklch(0.1_0.008_50/0.96)_76%)]"
      />

      {/* 案子：内容有多高就多高，居中摆着 —— 铺满整屏会散成一片空 */}
      <div className="relative flex max-h-full w-full max-w-2xl flex-col border border-paper/10 bg-[oklch(0.115_0.008_52/0.7)] px-4 py-3 shadow-[0_24px_70px_-24px_oklch(0_0_0/0.95)] sm:px-5 sm:py-4 sm:py-4">
        {/* 门内 */}
        <header className="flex shrink-0 items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {retainer.portrait ? (
              <span className="relative block size-11 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-paper/25">
                <Image
                  src={retainer.portrait}
                  alt=""
                  fill
                  sizes="44px"
                  className="object-cover object-top"
                  style={{ filter: 'grayscale(0.2) brightness(0.95)' }}
                />
              </span>
            ) : (
              <span className="grid size-11 shrink-0 place-items-center rounded-[2px] bg-paper/5 font-serif text-[17px] leading-none text-paper/60 ring-1 ring-paper/20">
                {retainer.seal}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[9.5px] tracking-[0.4em] text-paper/30">门 内</p>
              <p className="mt-0.5 font-display text-[18px] leading-tight text-paper">
                {retainer.name}
              </p>
              <p className="text-[10.5px] text-paper/40">{retainer.title}</p>
            </div>
          </div>

          {/* 这一关叫什么、考什么 */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="text-right">
              <p className="font-display text-[13px] tracking-[0.16em] text-gold/85">{trial.name}</p>
              <p className="mt-0.5 text-[9.5px] tracking-[0.2em] text-paper/30">
                考 {trial.tests}
              </p>
            </div>
            <span className="grid size-8 place-items-center rounded-[1px] border border-gold/40 font-serif text-[14px] leading-none text-gold/80">
              {trial.seal}
            </span>
          </div>
        </header>

        {/* 他开口，规则也摊在桌上 —— 不藏 */}
        <div className="mt-2 shrink-0 border-l border-paper/12 pl-3">
          <p className="text-[12px] leading-[1.9] text-paper/60">{voice.open}</p>
          <p className="mt-1 text-[10.5px] leading-[1.8] text-paper/32">
            {trial.rule}
            <span className="ml-1.5 text-gold/45">
              {light ? `他让了一步：${trial.quota.light}。` : `${trial.quota.hard}。`}
            </span>
          </p>
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto">
          {trial.id === 'sancai' && (
            <SanCaiTrial
              retainerId={retainer.id}
              light={light}
              sound={sound}
              onDone={finish}
            />
          )}
          {trial.id === 'chou' && <ChouTrial light={light} sound={sound} onDone={finish} />}
          {trial.id === 'sanwen' && <SanWenTrial light={light} sound={sound} onDone={finish} />}
          {trial.id === 'duoshuo' && (
            <DuoShuoTrial light={light} sound={sound} onDone={finish} />
          )}
        </div>

        {/* 起身 */}
        <footer className="mt-2 flex shrink-0 items-center justify-between gap-3 border-t border-paper/8 pt-2">
          <p className="text-[10px] leading-[1.7] text-paper/25">
            {verdict === null
              ? '这一关过不去，就得等下一个人。'
              : verdict
                ? '他把门推开了一半。'
                : '门仍旧合着。'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (!sure) {
                setSure(true)
                return
              }
              playSound('page', { muted: sound.muted, volume: sound.volume })
              onQuit()
            }}
            className={cn(
              'rounded-sm px-3 py-1.5 text-[11px] transition-colors',
              sure
                ? 'bg-rust/15 text-rust'
                : 'text-paper/30 hover:text-paper/60',
            )}
          >
            {sure ? '真的要走？这一趟就白来了' : '门 外 等 着'}
          </button>
        </footer>
      </div>

      {/* 收场 */}
      {verdict !== null && (
        <div
          role="dialog"
          aria-label="求贤结果"
          className="absolute inset-0 z-10 flex items-center justify-center bg-ink/92 px-6 backdrop-blur-sm"
        >
          <div className="w-full max-w-md border border-paper/15 bg-ink px-7 py-7 text-center">
            <span
              className={cn(
                'mx-auto grid size-12 place-items-center rounded-[2px] border font-serif text-[22px] leading-none',
                verdict
                  ? 'animate-seal-stamp border-gold/70 text-gold'
                  : 'border-rust/60 text-rust/85',
              )}
            >
              {verdict ? '得' : '失'}
            </span>
            <p className="mt-3 text-[10px] tracking-[0.4em] text-paper/35">
              {verdict ? '入 幕' : '未 至'}
            </p>
            <p className="mt-2 font-serif text-[21px] tracking-[0.16em] text-paper">
              {retainer.name}
            </p>
            <p className="mt-3 text-[12px] leading-[2] text-paper/60">
              {verdict ? voice.won : voice.lost}
            </p>

            {verdict && boons[retainer.id] && (
              <p className="mx-auto mt-3 flex max-w-[22em] items-baseline justify-center gap-2 text-[11.5px] leading-[1.7] text-gold/70">
                <span className="shrink-0 rounded-[1px] border border-gold/35 px-1 font-serif text-[10px] leading-[15px] tracking-[0.1em]">
                  {boons[retainer.id].name}
                </span>
                <span className="text-paper/50">{boons[retainer.id].short}</span>
              </p>
            )}

            <button
              type="button"
              onClick={() => onResult(verdict)}
              className="mt-5 w-full rounded-sm border border-gold/45 py-2.5 text-[12px] tracking-[0.2em] text-gold transition-colors hover:bg-gold/10"
            >
              出 门
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BookMarked, Home, RotateCcw } from 'lucide-react'
import {
  initialResources,
  resourcesMeta,
  type Character,
  type Dynasty,
  type ResourceState,
} from '@/lib/game-data'
import { pathBlurb, pathKeys, type EndingVerdict, type PathKey, type RunStats } from '@/lib/endings'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { Seal } from './seal'

type SoundPref = { muted: boolean; volume: number }

const rankTone: Record<
  EndingVerdict['rank'],
  {
    seal: string
    sealDark: string
    accent: string
    accentDark: string
    label: string
    sub: string
    glow: string
  }
> = {
  上: {
    seal: 'bg-primary text-primary-foreground',
    sealDark: 'bg-primary text-primary-foreground',
    accent: 'text-primary',
    accentDark: 'text-gold',
    label: '上 上',
    sub: '上 评',
    glow: 'oklch(0.74 0.09 80 / 0.5)',
  },
  中: {
    seal: 'bg-ink/75 text-paper',
    sealDark: 'bg-paper/88 text-ink',
    accent: 'text-ink/75',
    accentDark: 'text-paper/80',
    label: '中 平',
    sub: '中 评',
    glow: 'oklch(0.93 0.03 80 / 0.32)',
  },
  下: {
    seal: 'bg-rust text-paper',
    sealDark: 'bg-rust text-paper',
    accent: 'text-rust',
    accentDark: 'text-rust',
    label: '下 下',
    sub: '下 评',
    glow: 'oklch(0.7 0.15 32 / 0.42)',
  },
}

/** 四幕：落 → 判 → 岔 → 卷 */
const STAGES = ['落', '判', '岔', '卷'] as const

/**
 * 结局页 —— 一局演完，不是把成绩摊在纸上，而是四幕走完：
 *
 *  落｜暗场定住终局那一幕，结局名一字一字从墨里浮出来，印章砸下、台面一震
 *  判｜回到纸上，判词一句一句写出来，像有人在案前落笔
 *  岔｜一条可以推的朱线：线左是史书，线右是你写的 —— 亲手改写给你看
 *  卷｜账册：国势、施政、本纪，数字滚上来，条目逐条点亮
 *
 * 原来的版本所有东西同时在页面上摊开，玩家只是往下滚；
 * 现在是先演，再记账。
 */
export function EndingScreen({
  character,
  dynasty,
  verdict,
  resources,
  run,
  sound,
  onReplay,
  onBack,
  onMenu,
}: {
  character: Character
  dynasty: Dynasty
  verdict: EndingVerdict
  resources: ResourceState
  run: RunStats
  sound: SoundPref
  onReplay: () => void
  onBack: () => void
  onMenu: () => void
}) {
  const [stage, setStage] = useState(0)
  const tone = rankTone[verdict.rank]

  /* 停在哪一幕，就用哪一幕的画面收尾 */
  const reached = Math.min(Math.max(run.events - 1, 0), character.events.length - 1)
  const finale = character.events[reached] ?? character.events[0]

  const next = useCallback(() => {
    setStage((prev) => {
      if (prev >= 3) return prev
      playSound(prev === 0 ? 'confirm' : 'page', sound)
      return prev + 1
    })
  }, [sound])

  const jump = useCallback(
    (target: number) => {
      setStage((prev) => {
        if (prev === target) return prev
        playSound('page', sound)
        return target
      })
    },
    [sound],
  )

  /* 换幕回到页首；开卷那一幕给一声定场音 */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [stage])

  useEffect(() => {
    const id = setTimeout(() => playSound('gain', sound), 260)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* 键盘：← → 换幕，只在还没进卷宗时生效（卷宗要留着方向键滚页） */
  useEffect(() => {
    if (stage >= 3) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        next()
      }
      if (event.key === 'ArrowLeft' && stage > 0) {
        event.preventDefault()
        jump(stage - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stage, next, jump])

  return (
    <main className="relative min-h-dvh bg-paper text-ink">
      {stage === 0 && (
        <StageFall
          character={character}
          dynasty={dynasty}
          verdict={verdict}
          run={run}
          tone={tone}
          era={finale.era}
          scene={finale.scene}
          sound={sound}
          onNext={next}
          onSkip={() => jump(3)}
        />
      )}

      {stage === 1 && (
        <StageVerdict
          verdict={verdict}
          character={character}
          dynasty={dynasty}
          tone={tone}
          onNext={next}
          onSkip={() => jump(3)}
        />
      )}

      {stage === 2 && (
        <StageFork
          verdict={verdict}
          run={run}
          tone={tone}
          era={finale.era}
          history={finale.history}
          sound={sound}
          onNext={() => jump(3)}
        />
      )}

      {stage === 3 && (
        <StageRecord
          character={character}
          dynasty={dynasty}
          verdict={verdict}
          resources={resources}
          run={run}
          tone={tone}
          onReplay={onReplay}
          onBack={onBack}
          onMenu={onMenu}
        />
      )}

      {/* 幕次指示：可点回看。暗场用纸色，纸上用墨色 */}
      <nav
        aria-label="结局幕次"
        className="fixed inset-x-0 bottom-4 z-50 flex justify-center gap-4 md:inset-x-auto md:right-3 md:top-1/2 md:bottom-auto md:flex-col md:items-end md:gap-3 md:translate-y-[calc(-50%-1rem)]"
      >
        {STAGES.map((label, i) => {
          const active = stage === i
          return (
            <button
              key={label}
              type="button"
              onClick={() => jump(i)}
              className="group flex items-center gap-2"
              aria-current={active ? 'step' : undefined}
              aria-label={`第 ${i + 1} 幕 · ${label}`}
            >
              <span
                className={cn(
                  'hidden font-display text-[11px] tracking-[0.2em] transition-opacity md:inline',
                  stage === 0 ? 'text-paper/70' : 'text-ink/60',
                  active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                )}
              >
                {label}
              </span>
              <span
                className={cn(
                  'block h-[1.5px] rounded-full transition-all duration-500',
                  active ? 'w-7 bg-primary' : 'w-3.5 group-hover:w-5',
                  !active && (stage === 0 ? 'bg-paper/35 group-hover:bg-paper/60' : 'bg-ink/25 group-hover:bg-ink/45'),
                )}
              />
            </button>
          )
        })}
      </nav>
    </main>
  )
}

/* ─────────────────────────── 第一幕 · 落 ─────────────────────────── */

function StageFall({
  character,
  dynasty,
  verdict,
  run,
  tone,
  era,
  scene,
  sound,
  onNext,
  onSkip,
}: {
  character: Character
  dynasty: Dynasty
  verdict: EndingVerdict
  run: RunStats
  tone: (typeof rankTone)[EndingVerdict['rank']]
  era: string
  scene: { image: string; position: string }
  sound: SoundPref
  onNext: () => void
  onSkip: () => void
}) {
  const [stamped, setStamped] = useState(false)

  /* 印章落下的一瞬，发出那一声、台面跟着一震 */
  useEffect(() => {
    const id = setTimeout(() => {
      setStamped(true)
      playSound('stamp', sound)
    }, 1180)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const chars = useMemo(() => Array.from(verdict.title), [verdict.title])

  return (
    <section
      onClick={onNext}
      className="relative flex min-h-dvh cursor-pointer flex-col overflow-hidden bg-ink select-none"
      aria-label="第一幕：落幕"
    >
      {/* 定场画：极缓推镜，不让画面是死的 */}
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src={scene.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="animate-slow-push object-cover"
          style={{
            objectPosition: scene.position,
            filter: 'grayscale(0.46) sepia(0.16) contrast(1.06) brightness(0.82)',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,oklch(0.18_0.012_50/0.04)_0%,oklch(0.14_0.01_50/0.5)_58%,oklch(0.09_0.008_50/0.92)_100%)]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(to_bottom,oklch(0.08_0.008_50/0.92)_0%,transparent_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(to_top,oklch(0.08_0.008_50/0.92)_0%,transparent_100%)]" />
        {/* 结局成色的一层薄色：上评偏金，下评偏冷 */}
        <div
          className="absolute inset-0 opacity-45 mix-blend-screen"
          style={{ background: `radial-gradient(ellipse at 50% 60%, ${tone.glow} 0%, transparent 64%)` }}
        />
      </div>

      <div className={cn('relative z-10 flex min-h-dvh flex-col', stamped && 'animate-stage-shake')}>
        <header className="flex items-start justify-between gap-4 px-5 pt-6 sm:px-10">
          <p className="text-[10.5px] tracking-[0.44em] text-paper/60">{dynasty.fullName}</p>
          <div className="flex items-center gap-4">
            <p className="text-[10.5px] tracking-[0.32em] text-paper/50">
              {character.name}
              <span aria-hidden="true" className="mx-1.5 text-paper/20">
                ·
              </span>
              {character.lifespan}
            </p>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onSkip()
              }}
              className="rounded-[2px] border border-paper/20 px-2 py-1 text-[10px] tracking-[0.22em] text-paper/45 transition hover:border-paper/45 hover:text-paper/80"
            >
              跳过
            </button>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-10 text-center">
          <p
            className="animate-ending-rise text-[11px] tracking-[0.5em] text-gold/85"
            style={{ animationDelay: '160ms' }}
          >
            {era}
          </p>

          {/* 结局名：一字一字浮出，一道金线扫过 */}
          <div className="relative mt-7 w-full">
            <h1 className="flex flex-wrap items-baseline justify-center gap-x-[0.04em] font-display text-[clamp(44px,8.6vw,100px)] leading-[1.06] tracking-[0.06em] text-paper">
              {chars.map((char, i) => (
                <span
                  key={`${char}-${i}`}
                  className="animate-ending-word inline-block"
                  style={{ animationDelay: `${420 + i * 115}ms` }}
                >
                  {char}
                </span>
              ))}
            </h1>
            <span
              aria-hidden="true"
              className="animate-sheen-sweep pointer-events-none absolute inset-y-2 left-0 w-24 bg-[linear-gradient(90deg,transparent,oklch(0.9_0.06_86/0.55),transparent)] blur-[3px]"
              style={{ animationDelay: '1250ms' }}
            />
          </div>

          {/* 一道界行，把落款与定场隔开 */}
          <div
            className="animate-ending-rise mt-6 flex w-full max-w-xs items-center gap-3 sm:max-w-sm"
            style={{ animationDelay: '900ms' }}
          >
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-[linear-gradient(to_right,transparent,oklch(0.74_0.09_80/0.7))]"
            />
            <span aria-hidden="true" className="size-1.5 rotate-45 border border-gold/80" />
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-[linear-gradient(to_left,transparent,oklch(0.74_0.09_80/0.7))]"
            />
          </div>

          {/* 评级 + 账目：像盖在定场画上的落款 */}
          <div
            className="animate-ending-rise mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-3"
            style={{ animationDelay: '1120ms' }}
          >
            <span className="inline-block -rotate-[4deg]">
              <span
                className={cn('inline-block [animation-fill-mode:both]', stamped ? 'animate-seal-stamp' : 'opacity-0')}
              >
                <Seal
                  text={tone.label.slice(0, 1)}
                  className={cn('size-12 text-xl sm:size-14 sm:text-2xl', tone.sealDark)}
                />
              </span>
            </span>
            <span aria-hidden="true" className="h-9 w-px bg-paper/18" />
            <span className="rounded-[2px] border border-paper/32 px-2.5 py-1 text-[10.5px] tracking-[0.32em] text-paper/85">
              {verdict.kind}
            </span>
            <span className={cn('font-display text-[14px] tracking-[0.3em]', tone.accentDark)}>{tone.label}</span>
            <span aria-hidden="true" className="text-paper/28">
              ·
            </span>
            <span className="text-[11.5px] tracking-[0.18em] text-paper/68">
              {run.cardsPlayed} 张牌 · {run.choices} 次决断
            </span>
          </div>

          <p
            className="animate-ending-rise mx-auto mt-7 max-w-[26em] text-center text-[14.5px] leading-[2.3] text-paper/88 sm:text-[15.5px]"
            style={{ animationDelay: '1480ms' }}
          >
            {verdict.line}
          </p>
        </div>

        <footer className="flex flex-col items-center gap-2 pb-8">
          <p className="animate-prompt-breathe flex items-center gap-2 text-[10.5px] tracking-[0.42em] text-paper/72">
            轻 触 继 续
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </p>
        </footer>
      </div>
    </section>
  )
}

/* ─────────────────────────── 第二幕 · 判 ─────────────────────────── */

function StageVerdict({
  verdict,
  character,
  dynasty,
  tone,
  onNext,
  onSkip,
}: {
  verdict: EndingVerdict
  character: Character
  dynasty: Dynasty
  tone: (typeof rankTone)[EndingVerdict['rank']]
  onNext: () => void
  onSkip: () => void
}) {
  /* 判词按标点断句，一句一句写出来 */
  const sentences = useMemo(
    () => verdict.line.match(/[^，。；：]+[，。；：]?/g) ?? [verdict.line],
    [verdict.line],
  )

  return (
    <section
      onClick={onNext}
      className="relative flex min-h-dvh cursor-pointer flex-col overflow-hidden bg-paper text-ink select-none"
      aria-label="第二幕：判词"
    >
      <div aria-hidden="true" className="paper-texture absolute inset-0" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-6%,oklch(0.98_0.02_82)_0%,oklch(0.94_0.03_80)_55%,oklch(0.89_0.035_78)_100%)]"
      />
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 pt-6 sm:px-10">
        <p className="text-[10.5px] tracking-[0.44em] text-ink/45">
          {dynasty.fullName}
          <span aria-hidden="true" className="mx-2 text-ink/25">
            ·
          </span>
          {character.name}传
        </p>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onSkip()
          }}
          className="rounded-[2px] border border-ink/20 px-2 py-1 text-[10px] tracking-[0.22em] text-ink/45 transition hover:border-ink/45 hover:text-ink/80"
        >
          跳过
        </button>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 py-8 sm:px-8">
        {/* 引首 */}
        <div className="animate-ending-rise flex items-center justify-center gap-3" style={{ animationDelay: '140ms' }}>
          <span
            aria-hidden="true"
            className="h-px w-10 bg-[linear-gradient(to_right,transparent,oklch(0.5_0.15_30/0.45))]"
          />
          <span className="font-display text-[15px] tracking-[0.44em] text-primary/90">史 家 曰</span>
          <span
            aria-hidden="true"
            className="h-px w-10 bg-[linear-gradient(to_left,transparent,oklch(0.5_0.15_30/0.45))]"
          />
        </div>
        <p
          className="animate-ending-rise mt-2.5 text-center text-[10.5px] tracking-[0.3em] text-ink/48"
          style={{ animationDelay: '280ms' }}
        >
          定评「{verdict.kind} · {tone.label}」
        </p>

        {/* 判词：竖排，一句一列，自右向左落笔 */}
        <div className="mt-8 flex flex-row-reverse items-start justify-center gap-7 sm:gap-9">
          {sentences.map((sentence, i) => (
            <p
              key={sentence}
              className="animate-ending-rise font-display text-[clamp(24px,3.4vw,40px)] leading-[1.72] tracking-[0.06em] text-ink [text-orientation:upright] [writing-mode:vertical-rl]"
              style={{ animationDelay: `${420 + i * 520}ms` }}
            >
              {sentence.replace(/[，。；：、]/g, '\u3000')}
            </p>
          ))}

          {/* 落款：印压在最末一列的脚边 */}
          <div
            className="animate-ending-rise mb-1 flex shrink-0 flex-col items-center gap-1.5 self-end"
            style={{ animationDelay: `${520 + sentences.length * 520}ms` }}
          >
            <Seal
              text={tone.label.slice(0, 1)}
              className={cn('size-11 rotate-[-4deg] text-lg shadow-[0_12px_26px_-14px_oklch(0_0_0/0.4)]', tone.seal)}
            />
            <span className="text-[9px] tracking-[0.24em] text-ink/40">{tone.sub}</span>
          </div>
        </div>

        {/* 按语 + 判据：压在判词之下，像批在页脚的小字 */}
        <div className="mt-9 grid gap-x-8 gap-y-4 border-t border-ink/15 pt-4 sm:grid-cols-[1.05fr_1fr]">
          <div className="animate-ending-rise" style={{ animationDelay: `${640 + sentences.length * 520}ms` }}>
            <p className="text-[9.5px] tracking-[0.36em] text-ink/38">按</p>
            <p className="mt-1.5 text-[12.5px] leading-[2] text-ink/78">{verdict.note}</p>
          </div>

          <div className="animate-ending-rise" style={{ animationDelay: `${760 + sentences.length * 520}ms` }}>
            <p className="text-[9.5px] tracking-[0.36em] text-ink/38">判 据</p>
            <ul className="mt-1.5 space-y-1">
              {verdict.reasons.map((reason, i) => (
                <li
                  key={reason}
                  className="animate-ink-seep flex items-start gap-2 text-[11.5px] leading-[1.75] text-ink/62"
                  style={{ animationDelay: `${820 + sentences.length * 520 + i * 130}ms` }}
                >
                  <span aria-hidden="true" className="mt-[0.62em] size-1 shrink-0 rounded-full bg-primary/55" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <footer className="relative z-10 flex flex-col items-center gap-2 pb-8">
        <p className="animate-prompt-breathe flex items-center gap-2 text-[10.5px] tracking-[0.42em] text-ink/48">
          轻 触 下 一 幕
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </p>
      </footer>
    </section>
  )
}

/* ─────────────────────────── 第三幕 · 岔 ─────────────────────────── */

function StageFork({
  verdict,
  run,
  tone,
  era,
  history,
  onNext,
}: {
  verdict: EndingVerdict
  run: RunStats
  tone: (typeof rankTone)[EndingVerdict['rank']]
  era: string
  history: { choice: string; result: string }
  sound: SoundPref
  onNext: () => void
}) {
  /* 重放：换 key 让两张纸重新落一次 */
  const [take, setTake] = useState(0)
  /* 鼠标带来的极轻微视差，纸不是贴死的 */
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  return (
    <section
      className="relative flex min-h-dvh flex-col overflow-hidden bg-paper text-ink"
      aria-label="第三幕：岔口"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        setTilt({
          x: (event.clientX - rect.left) / rect.width - 0.5,
          y: (event.clientY - rect.top) / rect.height - 0.5,
        })
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <div aria-hidden="true" className="paper-texture absolute inset-0" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-6%,oklch(0.98_0.02_82)_0%,oklch(0.94_0.03_80)_55%,oklch(0.89_0.035_78)_100%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-10 sm:px-8">
        <div className="animate-ending-rise flex items-center justify-between gap-4" style={{ animationDelay: '80ms' }}>
          <div>
            <p className="flex items-center gap-3 text-[10.5px] tracking-[0.44em] text-primary/85">
              同 一 处 岔 口
              <span
                aria-hidden="true"
                className="h-px w-16 bg-[linear-gradient(to_right,oklch(0.5_0.15_30/0.4),transparent)]"
              />
            </p>
            <h2 className="mt-3 font-display text-[25px] leading-tight tracking-[0.1em] text-ink sm:text-[34px]">
              两张纸，同一件事
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setTake((n) => n + 1)}
            className="hidden shrink-0 items-center gap-1.5 rounded-[2px] border border-ink/22 px-2.5 py-1.5 text-[10.5px] tracking-[0.18em] text-ink/50 transition hover:border-ink/45 hover:text-ink/80 sm:flex"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            再落一次
          </button>
        </div>

        {/* 两张纸：左史书在下，右你的压在上，边角交叠 */}
        <div key={take} className="relative mt-7 md:h-[252px]">
          {/* 左 · 史书 */}
          <div
            className="animate-sheet-left relative md:absolute md:inset-y-0 md:left-0 md:w-[62%]"
            style={{ animationDelay: '120ms' }}
          >
            <article
              className="relative flex h-full flex-col rounded-[2px] border border-ink/20 bg-[oklch(0.885_0.016_74)] px-5 py-5 shadow-[0_18px_40px_-34px_oklch(0.3_0.03_60)] sm:px-6 md:pr-[24%]"
              style={{
                transform: `translate3d(${tilt.x * -4}px, ${tilt.y * -3}px, 0) rotate(-0.7deg)`,
                transition: 'transform 320ms ease-out',
              }}
            >
              <div className="flex items-baseline gap-2">
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.38em] text-ink/45">
                  <BookMarked className="size-3" aria-hidden="true" />
                  史 书 上 的
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-ink/12" />
                <span className="text-[10px] tracking-[0.12em] text-ink/32">{era}</span>
              </div>
              <p className="mt-3.5 font-display text-[15px] leading-snug tracking-[0.06em] text-ink/68 sm:text-[16.5px]">
                {history.choice}
              </p>
              <p className="mt-2 text-[12px] leading-[1.95] text-ink/62 sm:text-[12.5px]">{history.result}</p>
              <p className="mt-auto border-t border-ink/12 pt-2 text-[10px] tracking-[0.1em] text-ink/42">
                既定的一条线 · 不因谁的选择而改
              </p>
              {/* 灰噪点：让它退到后面 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[2px] bg-[repeating-linear-gradient(180deg,transparent_0_3px,oklch(0.3_0.01_60/0.022)_3px_4px)]"
              />
            </article>
          </div>

          {/* 右 · 你的 */}
          <div
            className="animate-sheet-right relative mt-3 md:absolute md:top-[30%] md:bottom-0 md:right-0 md:mt-0 md:w-[52%]"
            style={{ animationDelay: '300ms' }}
          >
            <article
              className="relative flex h-full flex-col rounded-[2px] border border-gold/60 bg-[linear-gradient(158deg,oklch(0.985_0.018_86)_0%,oklch(0.955_0.028_80)_100%)] px-5 py-5 shadow-[0_28px_56px_-30px_oklch(0.3_0.04_60)] sm:px-6"
              style={{
                transform: `translate3d(${tilt.x * 7}px, ${tilt.y * 5}px, 0) rotate(0.6deg)`,
                transition: 'transform 300ms ease-out',
              }}
            >
              {/* 压边的朱色签条 */}
              <span aria-hidden="true" className="absolute -top-[1px] left-5 h-[2px] w-10 bg-primary/70 sm:left-6" />
              <div className="flex items-baseline gap-2">
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.38em] text-primary/90">
                  <Sparkle />
                  你 写 下 的
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-primary/15" />
                <span className={cn('font-display text-[10.5px] tracking-[0.22em]', tone.accent)}>{tone.label}</span>
              </div>
              <p className="mt-3.5 font-display text-[20px] leading-snug tracking-[0.08em] text-ink sm:text-[24px]">
                {verdict.title}
              </p>
              <p className="mt-2 text-[12.5px] leading-[1.95] text-ink/75 sm:text-[13px]">{verdict.note}</p>
              <p className="mt-auto border-t border-primary/15 pt-2 text-[10px] tracking-[0.1em] text-primary/70">
                由 {run.cardsPlayed} 张牌 · {run.choices} 次决断写成
              </p>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -right-8 size-24 rounded-full bg-[radial-gradient(circle,oklch(0.74_0.09_80/0.22),transparent_70%)]"
              />
            </article>
          </div>
        </div>

        <p
          className="animate-ending-rise mt-5 text-[11.5px] leading-[1.95] text-ink/55 md:mt-6"
          style={{ animationDelay: '560ms' }}
        >
          史实是既定的一条线，你的抉择长出了另一条，两张纸压在同一处。两者不互相取消 ——
          一条写在纸上，一条写在这一次推演里。
        </p>
      </div>

      <footer className="relative z-10 flex flex-col items-center gap-2.5 pb-8">
        <button
          type="button"
          onClick={onNext}
          className="group flex h-10 items-center gap-2 rounded-sm border border-primary/70 px-5 text-[12.5px] tracking-[0.24em] text-primary transition hover:bg-primary hover:text-primary-foreground"
        >
          开 卷 宗
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTake((n) => n + 1)}
          className="text-[10px] tracking-[0.3em] text-ink/35 transition hover:text-ink/60 sm:hidden"
        >
          再落一次
        </button>
      </footer>
    </section>
  )
}

function Sparkle() {
  return <span aria-hidden="true" className="inline-block size-2 rotate-45 bg-primary/70" />
}

/* ─────────────────────────── 第四幕 · 卷 ─────────────────────────── */

function StageRecord({
  character,
  dynasty,
  verdict,
  resources,
  run,
  tone,
  onReplay,
  onBack,
  onMenu,
}: {
  character: Character
  dynasty: Dynasty
  verdict: EndingVerdict
  resources: ResourceState
  run: RunStats
  tone: (typeof rankTone)[EndingVerdict['rank']]
  onReplay: () => void
  onBack: () => void
  onMenu: () => void
}) {
  const [armed, setArmed] = useState(false)
  const maxPath = Math.max(1, ...pathKeys.map((k) => run.paths[k]))

  /* 挂载后再放开条形，让它从开局基准线长出来 */
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), 220)
    return () => clearTimeout(id)
  }, [])

  return (
    <div className="relative min-h-dvh bg-paper text-ink">
      <div aria-hidden="true" className="fixed inset-0 paper-texture" />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,oklch(0.98_0.02_82)_0%,oklch(0.93_0.03_80)_54%,oklch(0.87_0.035_78)_100%)]"
      />

      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-5 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          回时间轴
        </button>
        <p className="text-[11px] tracking-[0.4em] text-ink/45">卷 宗</p>
        <button
          type="button"
          onClick={onMenu}
          className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Home className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">主界面</span>
        </button>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-8">
        {/* 判词头 */}
        <section className="animate-ending-rise">
          <p className="text-[11px] tracking-[0.42em] text-ink/50">
            {dynasty.fullName}
            <span aria-hidden="true" className="mx-2 text-ink/25">
              ·
            </span>
            {character.name}传
            <span aria-hidden="true" className="mx-2 text-ink/25">
              ·
            </span>
            {character.lifespan}
          </p>

          <div className="mt-3 flex items-start gap-4 sm:gap-6">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="rounded-[2px] border border-ink/30 px-2 py-0.5 text-[10px] tracking-[0.3em] text-ink/65">
                  {verdict.kind}
                </span>
                <span className="text-[10px] tracking-[0.28em] text-ink/38">一 局 已 终</span>
              </div>
              <h1 className="mt-3 font-display text-[36px] leading-[1.05] tracking-[0.08em] text-ink sm:text-[56px]">
                {verdict.title}
              </h1>
            </div>

            <div className="mt-1 flex shrink-0 flex-col items-center gap-1.5">
              <span className="inline-block rotate-[-3deg]">
                <Seal text={tone.label.slice(0, 1)} className={cn('size-12 text-xl sm:size-14 sm:text-2xl', tone.seal)} />
              </span>
              <span className="text-[9.5px] tracking-[0.28em] text-ink/45">{tone.sub}</span>
            </div>
          </div>

          <p className="mt-4 max-w-3xl border-l-2 border-primary/55 pl-3.5 text-[13.5px] leading-[2] text-ink/82">
            {verdict.line}
          </p>

          {/* 三项总账：数字滚上来 */}
          <dl className="mt-6 grid max-w-xl grid-cols-3 gap-2.5">
            {[
              { label: '出牌表现', to: Math.round(verdict.perf * 100), suffix: '%', hint: '每局局势达成度' },
              {
                label: '史实契合',
                to: Math.round(verdict.historicalRate * 100),
                suffix: '%',
                hint: `与史相合 ${run.historical}/${run.choices}`,
              },
              { label: '演绎事件', to: run.events, suffix: '', hint: `全传 ${character.events.length} 则` },
            ].map((item, i) => (
              <div
                key={item.label}
                className="rounded-sm border border-ink/18 bg-paper/70 px-2.5 py-3 text-center backdrop-blur-[2px]"
              >
                <dt className="text-[10px] tracking-[0.22em] text-ink/58">{item.label}</dt>
                <dd className="mt-1.5 font-display text-xl leading-none tabular-nums text-ink/88">
                  <Roll to={item.to} suffix={item.suffix} delay={180 + i * 120} />
                </dd>
                <dd className="mt-1.5 text-[9.5px] leading-tight text-ink/52">{item.hint}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 国势 / 施政 */}
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <section className="rounded-sm border border-ink/18 bg-paper/72 p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] tracking-[0.35em] text-ink/50">国 势</p>
              <p className="text-[10px] tracking-[0.12em] text-ink/45">较 开 局</p>
            </div>
            <ul className="mt-3 space-y-2.5">
              {resourcesMeta.map((meta) => {
                const value = resources[meta.key]
                const base = initialResources[meta.key]
                const delta = value - base
                const warn = value < 30
                return (
                  <li key={meta.key}>
                    <div className="flex items-baseline justify-between text-[11px]">
                      <span className={cn('tracking-[0.2em]', warn ? 'text-rust' : 'text-ink/70')}>{meta.label}</span>
                      <span className="flex items-baseline gap-2.5">
                        <span
                          className={cn(
                            'w-6 text-right text-[10px] tabular-nums',
                            delta > 0 ? 'text-primary/85' : delta < 0 ? 'text-rust/80' : 'text-ink/30',
                          )}
                        >
                          {delta > 0 ? `+${delta}` : delta < 0 ? `−${-delta}` : '—'}
                        </span>
                        <span className={cn('font-display tabular-nums', warn ? 'text-rust' : 'text-ink/75')}>{value}</span>
                      </span>
                    </div>
                    <div className="relative mt-1 h-[5px] overflow-hidden rounded-full bg-ink/12">
                      <div
                        className={cn('h-full rounded-full', warn ? 'bg-rust' : 'bg-ink/45')}
                        style={{
                          width: `${armed ? Math.max(2, value) : base}%`,
                          transition: 'width 1.15s cubic-bezier(0.16, 0.9, 0.3, 1)',
                        }}
                      />
                      {/* 开局基准线 */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 w-px bg-ink/40"
                        style={{ left: `${base}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-[10px] tracking-[0.1em] text-ink/32">细线为开局基准 · 条形为终局</p>
          </section>

          <section className="rounded-sm border border-ink/18 bg-paper/72 p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] tracking-[0.35em] text-ink/50">施 政</p>
              <p className="text-[10px] text-ink/45">{verdict.pathLabel}</p>
            </div>
            <ul className="mt-3 space-y-2">
              {pathKeys.map((key: PathKey) => {
                const count = run.paths[key]
                const isMain = verdict.mainPath ? key === verdict.mainPath : count > 0 && count === maxPath
                return (
                  <li key={key} className="flex items-center gap-2">
                    <span
                      className={cn('w-8 shrink-0 text-[11px] tracking-[0.1em]', isMain ? 'text-primary' : 'text-ink/60')}
                    >
                      {key}
                    </span>
                    <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-ink/12">
                      <span
                        className={cn('block h-full rounded-full', isMain ? 'bg-primary/80' : 'bg-ink/25')}
                        style={{
                          width: `${armed ? (count / maxPath) * 100 : 0}%`,
                          transition: 'width 1.05s cubic-bezier(0.16, 0.9, 0.3, 1)',
                        }}
                      />
                    </span>
                    <span
                      className={cn(
                        'w-4 shrink-0 text-right text-[10px] tabular-nums',
                        isMain ? 'text-primary' : 'text-ink/45',
                      )}
                    >
                      {count}
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-[10.5px] leading-[1.7] text-ink/50">
              {verdict.mainPath
                ? pathBlurb[verdict.mainPath]
                : verdict.pathLabel === '未及施政'
                  ? '一牌未出，史家无从落笔。'
                  : '诸路并进而无主，国势随事摇摆。'}
            </p>
          </section>
        </div>

        {/* 本纪 */}
        {run.chronicle.length > 0 && (
          <section className="mt-4 rounded-sm border border-ink/18 bg-paper/72 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] tracking-[0.35em] text-ink/50">本 纪</p>
              <p className="text-[10px] tracking-[0.15em] text-ink/45">{run.chronicle.length} 回合 · 由你的出牌写成</p>
            </div>

            <ol className="relative mt-4 space-y-3.5 pl-5">
              <span
                aria-hidden="true"
                className="absolute inset-y-1 left-[7px] w-px bg-[linear-gradient(to_bottom,oklch(0.5_0.15_30/0.35),oklch(0.5_0.15_30/0.12))]"
              />
              {run.chronicle.map((beat, i) => {
                const prev = run.chronicle[i - 1]
                const newEvent = beat.eventName && beat.eventName !== prev?.eventName
                return (
                  <li
                    key={`${beat.eventName ?? ''}-${beat.turn}-${i}`}
                    className="animate-ending-rise relative"
                    style={{ animationDelay: `${Math.min(i, 14) * 75}ms` }}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-[6px] -left-[18px] size-2 rounded-full ring-2 ring-paper',
                        beat.tone > 0 ? 'bg-primary' : beat.tone < 0 ? 'bg-rust/80' : 'bg-ink/35',
                      )}
                    />
                    {newEvent && (
                      <p className="mb-1.5 flex items-center gap-2 font-display text-[13px] tracking-[0.16em] text-ink/85">
                        <span aria-hidden="true" className="h-3 w-[3px] bg-primary/55" />
                        {beat.eventName}
                      </p>
                    )}
                    <p className="text-[11px] text-ink/60">
                      {beat.heading.replace(/\s/g, '')}
                      <span
                        className={cn(
                          'ml-1.5 tracking-[0.1em]',
                          beat.tone > 0 ? 'text-primary/85' : beat.tone < 0 ? 'text-rust/75' : 'text-ink/45',
                        )}
                      >
                        {beat.tone > 0 ? '·记功' : beat.tone < 0 ? '×记过' : '－无咎'} {beat.trait}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-[1.85] text-ink/80">{beat.text}</p>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {/* 卷终 */}
        <div className="mt-9 flex items-center justify-center gap-3 text-[10.5px] tracking-[0.5em] text-ink/48">
          <span aria-hidden="true" className="h-px w-12 bg-[linear-gradient(to_right,transparent,oklch(0.3_0.02_60/0.45))]" />
          卷 终
          <span aria-hidden="true" className="h-px w-12 bg-[linear-gradient(to_left,transparent,oklch(0.3_0.02_60/0.45))]" />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="flex h-10 items-center gap-2 rounded-sm border border-primary bg-primary px-4 text-[13px] tracking-[0.15em] text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            从头再演
          </button>
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 items-center gap-2 rounded-sm border border-ink/30 px-4 text-[13px] tracking-[0.15em] text-ink/75 transition hover:border-ink/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <BookMarked className="size-4" aria-hidden="true" />
            回看时间轴
          </button>
        </div>
      </div>
    </div>
  )
}

/** 数字滚上来 */
function Roll({ to, suffix = '', delay = 0, duration = 900 }: { to: number; suffix?: string; delay?: number; duration?: number }) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    let raf = 0
    let start = 0
    const timer = setTimeout(() => {
      const step = (time: number) => {
        if (!start) start = time
        const p = Math.min(1, (time - start) / duration)
        setValue(Math.round(to * (1 - (1 - p) ** 3)))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, delay)

    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [to, delay, duration])

  return (
    <>
      {value}
      {suffix}
    </>
  )
}

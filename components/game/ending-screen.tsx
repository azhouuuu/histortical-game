'use client'

import Image from 'next/image'
import { ArrowLeft, BookMarked, Home, RotateCcw, ScrollText, Sparkles } from 'lucide-react'
import {
  initialResources,
  resourcesMeta,
  type Character,
  type Dynasty,
  type ResourceState,
} from '@/lib/game-data'
import { pathBlurb, pathKeys, type EndingVerdict, type PathKey, type RunStats } from '@/lib/endings'
import { cn } from '@/lib/utils'
import { Seal } from './seal'

const rankTone: Record<
  EndingVerdict['rank'],
  { seal: string; accent: string; label: string; sub: string }
> = {
  上: { seal: 'bg-primary text-primary-foreground', accent: 'text-primary', label: '上 上', sub: '上 评' },
  中: { seal: 'bg-ink/75 text-paper', accent: 'text-ink/75', label: '中 平', sub: '中 评' },
  下: { seal: 'bg-rust text-paper', accent: 'text-rust', label: '下 下', sub: '下 评' },
}

/**
 * 结局页 —— 一局演完，落到三种东西上：
 * 一句判词、两条线的对照、以及这一路是怎么走来的。
 *
 * 原来只有「史实」和「史评」两段灰字并排，读起来像文末附录。
 * 现在把判词抬成整屏：终局那一幕压成水墨裱在后面、立绘立在右下，
 * 结局名落笔、印章压角；再往下才是两卷对照与本纪。
 */
export function EndingScreen({
  character,
  dynasty,
  verdict,
  resources,
  run,
  onReplay,
  onBack,
  onMenu,
}: {
  character: Character
  dynasty: Dynasty
  verdict: EndingVerdict
  resources: ResourceState
  run: RunStats
  onReplay: () => void
  onBack: () => void
  onMenu: () => void
}) {
  const tone = rankTone[verdict.rank]
  const maxPath = Math.max(1, ...pathKeys.map((k) => run.paths[k]))

  /* 停在哪一幕，就用哪一幕的画面收尾 */
  const reached = Math.min(Math.max(run.events - 1, 0), character.events.length - 1)
  const finale = character.events[reached] ?? character.events[0]

  return (
    <main className="relative min-h-dvh overflow-hidden bg-paper text-ink">
      <div aria-hidden="true" className="paper-texture absolute inset-0" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,oklch(0.98_0.02_82)_0%,oklch(0.93_0.03_80)_54%,oklch(0.87_0.035_78)_100%)]"
      />

      {/* ── 落幕：黑场先盖住，再散开 ── */}
      <div
        aria-hidden="true"
        className="animate-curtain-lift pointer-events-none fixed inset-0 z-[60] bg-ink"
      />

      {/* ── 判词 ── */}
      <section className="relative isolate overflow-hidden">
        {/* 底画：终局那一幕，以正片叠底压成一幅水墨 */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <Image
            src={finale.scene.image}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-45 mix-blend-multiply"
            style={{
              objectPosition: finale.scene.position,
              filter: 'grayscale(0.75) sepia(0.28) contrast(1.06) brightness(1.02)',
            }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.96_0.02_82/0.18)_0%,oklch(0.95_0.025_82/0.62)_42%,oklch(0.94_0.03_80/0.9)_76%,oklch(0.93_0.03_80)_100%)]" />
        </div>

        {/* 画像：像史书里夹着的一幅小像，给它一个框 */}
        {character.portrait && (
          <figure
            className="animate-ending-rise absolute top-1/2 right-6 hidden w-[248px] -translate-y-1/2 xl:right-10 xl:block xl:w-[292px]"
            style={{ animationDelay: '700ms' }}
          >
            <div className="relative border border-ink/30 bg-paper p-1.5 shadow-[0_26px_60px_-34px_oklch(0.3_0.04_60)]">
              <div className="relative aspect-[3/4.3] overflow-hidden bg-[oklch(0.9_0.03_80)]">
                <Image
                  src={character.portrait}
                  alt={`${character.name}画像`}
                  fill
                  sizes="292px"
                  className="object-cover object-top"
                  style={{ filter: 'saturate(0.98) contrast(1.02)' }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_55%,oklch(0.32_0.04_60/0.28)_100%)]"
                />
                <span aria-hidden="true" className="pointer-events-none absolute inset-1 border border-paper/25" />
              </div>
            </div>
            <figcaption className="mt-2 flex items-baseline justify-between gap-2 px-0.5 text-[10px] tracking-[0.24em] text-ink/45">
              <span className="font-display text-[12px] tracking-[0.3em] text-ink/65">{character.name}</span>
              <span>{character.title}</span>
            </figcaption>
          </figure>
        )}

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-5 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            回时间轴
          </button>
          <p className="text-[11px] tracking-[0.4em] text-ink/45">史 评</p>
          <button
            type="button"
            onClick={onMenu}
            className="group flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <Home className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">主界面</span>
          </button>
        </header>

        <div className="relative z-10 mx-auto flex min-h-[80vh] w-full max-w-6xl flex-col justify-center px-4 pt-6 pb-12 sm:px-8 sm:pb-16">
          <div className="max-w-3xl">
            <div className="animate-ending-rise" style={{ animationDelay: '180ms' }}>
              <div className="flex items-start justify-between gap-4">
                <p className="pt-1 text-[11px] tracking-[0.42em] text-ink/50">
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
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <span className="rounded-[2px] border border-ink/30 px-2 py-0.5 text-[10px] tracking-[0.3em] text-ink/65">
                  {verdict.kind}
                </span>
                <span className="text-[10px] tracking-[0.28em] text-ink/38">一 局 已 终</span>
              </div>

              <div className="mt-3 flex items-start gap-4 sm:gap-5">
                <h1 className="min-w-0 font-display text-[40px] leading-[1.04] tracking-[0.08em] text-ink sm:text-[66px]">
                  {verdict.title}
                </h1>

                {/* 界行：把印章与结局名牵在一处 */}
                <span
                  aria-hidden="true"
                  className="mt-6 hidden h-px flex-1 bg-[linear-gradient(to_right,oklch(0.3_0.02_60/0.24),oklch(0.3_0.02_60/0.04))] sm:block"
                />

                {/* 评级印章：像馆臣批完在篇首盖的那一下 */}
                <div className="flex shrink-0 flex-col items-center gap-1.5">
                  <span
                    className="animate-seal-stamp inline-block rotate-[-3deg] [animation-fill-mode:both]"
                    style={{ animationDelay: '780ms' }}
                  >
                    <Seal
                      text={tone.label.slice(0, 1)}
                      className={cn(
                        'size-11 text-xl shadow-[0_14px_30px_-14px_oklch(0_0_0/0.5)] sm:size-12 sm:text-[22px]',
                        tone.seal,
                      )}
                    />
                  </span>
                  <span className="text-[9.5px] tracking-[0.28em] text-ink/45">{tone.sub}</span>
                </div>
              </div>

              <p className="mt-5 border-l-2 border-primary/55 pl-3.5 text-[14px] leading-[2] text-ink/78 sm:text-[15px]">
                {verdict.line}
              </p>
            </div>

            {/* 三项总账 */}
            <dl
              className="animate-ending-rise mt-8 grid max-w-xl grid-cols-3 gap-2.5"
              style={{ animationDelay: '460ms' }}
            >
              {[
                { label: '出牌表现', value: `${Math.round(verdict.perf * 100)}%`, hint: '每局局势达成度' },
                { label: '史实契合', value: `${Math.round(verdict.historicalRate * 100)}%`, hint: `与史相合 ${run.historical}/${run.choices}` },
                { label: '演绎事件', value: `${run.events}`, hint: `全传 ${character.events.length} 则` },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-sm border border-ink/18 bg-paper/70 px-2.5 py-3 text-center backdrop-blur-[2px]"
                >
                  <dt className="text-[9.5px] tracking-[0.22em] text-ink/50">{item.label}</dt>
                  <dd className="mt-1.5 font-display text-xl leading-none tabular-nums text-ink/88">{item.value}</dd>
                  <dd className="mt-1.5 text-[9px] leading-tight text-ink/42">{item.hint}</dd>
                </div>
              ))}
            </dl>

            <p
              className="animate-ending-rise mt-10 flex items-center gap-2 text-[10px] tracking-[0.32em] text-ink/40"
              style={{ animationDelay: '660ms' }}
            >
              <ScrollText className="size-3.5" aria-hidden="true" />
              展卷 · 看这一局是如何写成的
            </p>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-14 sm:px-8">
        {/* ── 两条线：史书上的一条 / 你写的一条 ── */}
        <section aria-label="史实与你的结局">
          <div className="mb-3.5 flex items-center gap-3">
            <span className="text-[10px] tracking-[0.4em] text-ink/55">同 一 处 岔 口</span>
            <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(to_right,oklch(0.5_0.15_30/0.35),transparent)]" />
            <span className="text-[10px] tracking-[0.18em] text-ink/35">两 条 线</span>
          </div>

          <div className="relative grid gap-3 sm:grid-cols-2 sm:gap-0">
            {/* 左 · 史书 */}
            <article className="relative overflow-hidden rounded-sm border border-ink/20 bg-ink/[0.05] p-5 sm:rounded-r-none sm:border-r-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.38em] text-ink/55">
                  <BookMarked className="size-3" aria-hidden="true" />
                  史 书 上 的
                </span>
                <span className="text-[10px] tracking-[0.12em] text-ink/35">{finale.era}</span>
              </div>
              <p className="mt-3 font-display text-[14px] leading-snug tracking-[0.06em] text-ink/65">
                {finale.history.choice}
              </p>
              <p className="mt-2 text-[12.5px] leading-[2] text-ink/70">{finale.history.result}</p>
              <p className="mt-3 border-t border-ink/12 pt-2 text-[10.5px] tracking-[0.1em] text-ink/45">
                既定的一条线 · 不因谁的选择而改
              </p>
              {/* 压一层灰，让它退到后面去 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0_3px,oklch(0.3_0.01_60/0.02)_3px_4px)]"
              />
            </article>

            {/* 中缝：分岔 */}
            <span
              aria-hidden="true"
              className="animate-fork-draw absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-[linear-gradient(to_bottom,transparent,oklch(0.5_0.15_30/0.55)_18%,oklch(0.5_0.15_30/0.35)_82%,transparent)] sm:block"
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 z-10 hidden size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-primary/50 bg-paper text-[11px] text-primary shadow-[0_6px_16px_-8px_oklch(0_0_0/0.4)] sm:flex"
            >
              岔
            </span>

            {/* 右 · 你的 */}
            <article className="relative overflow-hidden rounded-sm border border-gold/65 bg-[linear-gradient(160deg,oklch(0.98_0.018_86/0.95),oklch(0.95_0.025_80/0.95))] p-5 shadow-[0_22px_50px_-34px_oklch(0.3_0.03_60)] sm:rounded-l-none">
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.38em] text-primary/90">
                  <Sparkles className="size-3" aria-hidden="true" />
                  你 写 下 的
                </span>
                <span className="text-[10px] tracking-[0.12em] text-ink/38">{tone.label}</span>
              </div>
              <p className="mt-3 font-display text-[17px] leading-snug tracking-[0.1em] text-ink">
                {verdict.title}
              </p>
              <p className="mt-2 text-[12.5px] leading-[2] text-ink/78">{verdict.note}</p>
              <p className="mt-3 border-t border-ink/12 pt-2 text-[10.5px] tracking-[0.1em] text-primary/75">
                由 {run.cardsPlayed} 张牌 · {run.choices} 次决断写成
              </p>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-[radial-gradient(circle,oklch(0.74_0.09_80/0.2),transparent_70%)]"
              />
            </article>
          </div>

          <p className="mt-3 text-[11.5px] leading-[1.9] text-ink/55">
            史实是既定的一条线，你的抉择长出了另一条。两者不互相取消 —— 一条写在纸上，一条写在这一次推演里。
          </p>
        </section>

        {/* ── 史家曰：只列判据，判词已经在上头 ── */}
        <section className="mt-4 rounded-sm border border-ink/18 bg-paper/78 p-4 text-[12.5px] leading-[2] text-ink/78 shadow-[0_18px_40px_-30px_oklch(0.3_0.03_60)] backdrop-blur-[2px] sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[10px] tracking-[0.4em] text-primary/85">史 家 曰</span>
            <span className="text-[10px] tracking-[0.2em] text-ink/45">
              出牌 {run.cardsPlayed} 张 · 决断 {run.choices} 则
            </span>
          </div>
          <p className="mt-1.5 font-display text-[15px] tracking-[0.08em] text-ink/85">
            据上面这几条，定评「{verdict.kind} · {tone.label}」
          </p>
          <ul className="mt-2.5 grid gap-1 border-t border-ink/12 pt-3 text-[11.5px] text-ink/62 sm:grid-cols-2 sm:gap-x-5">
            {verdict.reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <span aria-hidden="true" className="text-primary/55">
                  ·
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── 国势 / 施政 ── */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <section className="rounded-sm border border-ink/18 bg-paper/72 p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] tracking-[0.35em] text-ink/50">国 势</p>
              <p className="text-[10px] text-ink/35">较 开 局</p>
            </div>
            <ul className="mt-3 space-y-2.5">
              {resourcesMeta.map((meta) => {
                const value = resources[meta.key]
                const delta = value - initialResources[meta.key]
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
                        style={{ width: `${Math.max(2, value)}%` }}
                      />
                      {/* 开局基准线 */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 w-px bg-ink/40"
                        style={{ left: `${initialResources[meta.key]}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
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
                    <span className={cn('w-8 shrink-0 text-[11px] tracking-[0.1em]', isMain ? 'text-primary' : 'text-ink/60')}>
                      {key}
                    </span>
                    <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-ink/12">
                      <span
                        className={cn('block h-full rounded-full', isMain ? 'bg-primary/80' : 'bg-ink/25')}
                        style={{ width: `${(count / maxPath) * 100}%` }}
                      />
                    </span>
                    <span className={cn('w-4 shrink-0 text-right text-[10px] tabular-nums', isMain ? 'text-primary' : 'text-ink/45')}>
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

        {/* ── 本纪：一条竖线串起来的回合 ── */}
        {run.chronicle.length > 0 && (
          <section className="mt-4 rounded-sm border border-ink/18 bg-paper/72 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] tracking-[0.35em] text-ink/50">本 纪</p>
              <p className="text-[10px] tracking-[0.15em] text-ink/35">
                {run.chronicle.length} 回合 · 由你的出牌写成
              </p>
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
                  <li key={`${beat.eventName ?? ''}-${beat.turn}-${i}`} className="relative">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-[6px] -left-[18px] size-2 rounded-full ring-2 ring-paper',
                        beat.tone > 0 ? 'bg-primary' : beat.tone < 0 ? 'bg-rust/80' : 'bg-ink/35',
                      )}
                    />
                    {newEvent && (
                      <p className="mb-1.5 flex items-center gap-2 font-display text-[13px] tracking-[0.16em] text-ink/75">
                        <span aria-hidden="true" className="h-3 w-[3px] bg-primary/55" />
                        {beat.eventName}
                      </p>
                    )}
                    <p className="text-[11px] text-ink/50">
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
                    <p className="mt-0.5 text-[11.5px] leading-[1.85] text-ink/70">{beat.text}</p>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {/* ── 卷终 ── */}
        <div className="mt-9 flex items-center justify-center gap-3 text-[10.5px] tracking-[0.5em] text-ink/48">
          <span aria-hidden="true" className="h-px w-12 bg-[linear-gradient(to_right,transparent,oklch(0.3_0.02_60/0.45))]" />
          卷 终
          <span aria-hidden="true" className="h-px w-12 bg-[linear-gradient(to_left,transparent,oklch(0.3_0.02_60/0.45))]" />
        </div>

        {/* ── 按钮 ── */}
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
    </main>
  )
}

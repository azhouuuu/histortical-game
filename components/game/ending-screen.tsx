'use client'

import { ArrowLeft, BookOpen, Home, RotateCcw } from 'lucide-react'
import {
  resourcesMeta,
  type Character,
  type Dynasty,
  type ResourceState,
} from '@/lib/game-data'
import { pathBlurb, pathKeys, type EndingVerdict, type PathKey, type RunStats } from '@/lib/endings'
import { cn } from '@/lib/utils'
import { Seal } from './seal'

const rankTone: Record<EndingVerdict['rank'], { seal: string; accent: string; label: string }> = {
  上: { seal: 'bg-primary text-primary-foreground', accent: 'text-primary', label: '上 上' },
  中: { seal: 'bg-ink/75 text-paper', accent: 'text-ink/75', label: '中 平' },
  下: { seal: 'bg-rust text-paper', accent: 'text-rust', label: '下 下' },
}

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

  return (
    <main className="relative min-h-dvh overflow-hidden bg-paper text-ink">
      <div aria-hidden="true" className="paper-texture absolute inset-0" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,oklch(0.98_0.02_82)_0%,oklch(0.92_0.03_80)_52%,oklch(0.84_0.04_76)_100%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-5 sm:px-8 sm:py-8">
        <header className="flex items-center justify-between gap-3">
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

        {/* 结局名 */}
        <section className="animate-in fade-in slide-in-from-bottom-4 mt-8 text-center duration-700">
          <p className="text-[11px] tracking-[0.5em] text-ink/40">
            {dynasty.fullName} · {character.name} ·{character.lifespan}
          </p>
          <div className="mt-3 flex items-center justify-center gap-3">
            <span className={cn('rounded-[2px] border px-2 py-0.5 text-[10px] tracking-[0.3em]', 'border-ink/25 text-ink/55')}>
              {verdict.kind}
            </span>
            <h1 className="font-display text-[38px] leading-none tracking-[0.12em] text-ink sm:text-[52px]">
              {verdict.title}
            </h1>
            <Seal text={tone.label.slice(0, 1)} className="size-9 text-base sm:size-10" />
          </div>
          <p className="mt-4 text-[13px] leading-[1.9] text-ink/65">
            {verdict.line}
          </p>
        </section>

        {/* 史评 */}
        <section className="animate-in fade-in mt-6 rounded-sm border border-ink/12 bg-paper/70 p-4 text-[12.5px] leading-[2] text-ink/75 shadow-[0_18px_40px_-30px_oklch(0.3_0.03_60)] backdrop-blur-[1px] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] tracking-[0.4em] text-primary/80">史 家 曰</span>
            <span className="text-[10px] tracking-[0.2em] text-ink/35">
              出牌 {run.cardsPlayed} 张 · 决断 {run.choices} 则
            </span>
          </div>
          <p className="mt-2">{verdict.note}</p>
          <ul className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-[11.5px] text-ink/55">
            {verdict.reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <span className="text-primary/50">·</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 两组数字 */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {/* 国势四维 */}
          <section className="rounded-sm border border-ink/12 bg-paper/60 p-4">
            <p className="text-[10px] tracking-[0.35em] text-ink/45">国 势</p>
            <ul className="mt-3 space-y-2.5">
              {resourcesMeta.map((meta) => {
                const value = resources[meta.key]
                const warn = value < 30
                return (
                  <li key={meta.key}>
                    <div className="flex items-baseline justify-between text-[11px]">
                      <span className={cn('tracking-[0.2em]', warn ? 'text-rust' : 'text-ink/65')}>{meta.label}</span>
                      <span className={cn('font-display tabular-nums', warn ? 'text-rust' : 'text-ink/70')}>{value}</span>
                    </div>
                    <div className="mt-1 h-[5px] overflow-hidden rounded-full bg-ink/10">
                      <div
                        className={cn('h-full rounded-full', warn ? 'bg-rust' : 'bg-ink/50')}
                        style={{ width: `${Math.max(2, value)}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* 施政五路 */}
          <section className="rounded-sm border border-ink/12 bg-paper/60 p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] tracking-[0.35em] text-ink/45">施 政</p>
              <p className="text-[10px] text-ink/40">
                {verdict.pathLabel}
              </p>
            </div>
            <ul className="mt-3 space-y-2">
              {pathKeys.map((key: PathKey) => {
                const count = run.paths[key]
                // 没有主导路线时，高亮计数最多的那一路
                const isMain = verdict.mainPath ? key === verdict.mainPath : count > 0 && count === maxPath
                return (
                  <li key={key} className="flex items-center gap-2">
                    <span className={cn('w-8 shrink-0 text-[11px] tracking-[0.1em]', isMain ? 'text-primary' : 'text-ink/55')}>
                      {key}
                    </span>
                    <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-ink/10">
                      <span
                        className={cn('block h-full rounded-full', isMain ? 'bg-primary/80' : 'bg-ink/25')}
                        style={{ width: `${(count / maxPath) * 100}%` }}
                      />
                    </span>
                    <span className={cn('w-4 shrink-0 text-right text-[10px] tabular-nums', isMain ? 'text-primary' : 'text-ink/40')}>
                      {count}
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-[10.5px] leading-[1.7] text-ink/45">
              {verdict.mainPath
                ? pathBlurb[verdict.mainPath]
                : verdict.pathLabel === '未及施政'
                  ? '一牌未出，史家无从落笔。'
                  : '诸路并进而无主，国势随事摇摆。'}
            </p>
          </section>
        </div>

        {/* 本纪：把每一回合的回响串起来 —— 结局不是一个分数，是一条走过来的路 */}
        {run.chronicle.length > 0 && (
          <section className="mt-4 rounded-sm border border-ink/12 bg-paper/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] tracking-[0.35em] text-ink/45">本 纪</p>
              <p className="text-[10px] tracking-[0.15em] text-ink/30">
                {run.chronicle.length} 回合 · 由你的出牌写成
              </p>
            </div>
            <ol className="mt-3 space-y-3">
              {run.chronicle.map((beat, i) => {
                const prev = run.chronicle[i - 1]
                const newEvent = beat.eventName && beat.eventName !== prev?.eventName
                return (
                  <li key={`${beat.eventName ?? ''}-${beat.turn}-${i}`}>
                    {newEvent && (
                      <p className="mb-1.5 border-l-2 border-primary/40 pl-2 font-display text-[12.5px] tracking-[0.14em] text-ink/70">
                        {beat.eventName}
                      </p>
                    )}
                    <div className="flex gap-2.5">
                      <span
                        className={cn(
                          'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[2px] border text-[10px] tabular-nums',
                          beat.tone > 0
                            ? 'border-primary/45 bg-primary/[0.06] text-primary'
                            : beat.tone < 0
                              ? 'border-ink/35 bg-ink/[0.05] text-ink/60'
                              : 'border-ink/20 bg-ink/[0.02] text-ink/40',
                        )}
                        title={beat.trait}
                      >
                        {beat.turn}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] text-ink/45">
                          {beat.heading.replace(/\s/g, '')}
                          <span
                            className={cn(
                              'ml-1.5 tracking-[0.1em]',
                              beat.tone > 0
                                ? 'text-primary/80'
                                : beat.tone < 0
                                  ? 'text-rust/70'
                                  : 'text-ink/40',
                            )}
                          >
                            {beat.tone > 0 ? '·记功' : beat.tone < 0 ? '×记过' : '－无咎'} {beat.trait}
                          </span>
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-[1.75] text-ink/60">
                          {beat.text}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {/* 史实对照 */}
        <section className="mt-4 rounded-sm border border-gold/50 bg-paper/60 p-4 text-[12px] leading-[1.9] text-ink/70">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] tracking-[0.4em] text-gold">史 实</span>
            <span className="text-[10px] tracking-[0.2em] text-ink/35">
              {character.events[character.events.length - 1]?.era ?? character.era}
            </span>
          </div>
          <p className="mt-2">{character.events[character.events.length - 1]?.history.result}</p>
          <p className="mt-2 border-t border-ink/10 pt-2 text-[11px] text-ink/45">
            史书上留下的是上面这一段。你演出的「{verdict.title}」并不取代它 —— 史实是既定的一条线，你的抉择长出了另一条。
          </p>
        </section>

        {/* 三项指标 */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {[
            { label: '出牌表现', value: `${Math.round(verdict.perf * 100)}%`, hint: '每局局势达成度' },
            { label: '史实契合', value: `${Math.round(verdict.historicalRate * 100)}%`, hint: `与史相合 ${run.historical}/${run.choices}` },
            { label: '演绎事件', value: `${run.events}`, hint: `共 ${character.events.length} 则` },
          ].map((item) => (
            <div key={item.label} className="rounded-sm border border-ink/10 bg-paper/50 px-3 py-2.5 text-center">
              <p className="text-[9.5px] tracking-[0.25em] text-ink/40">{item.label}</p>
              <p className="mt-1 font-display text-lg leading-none tabular-nums text-ink/80">{item.value}</p>
              <p className="mt-1 text-[9px] text-ink/35">{item.hint}</p>
            </div>
          ))}
        </div>

        {/* 按钮 */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 pb-4">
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
            className="flex h-10 items-center gap-2 rounded-sm border border-ink/25 px-4 text-[13px] tracking-[0.15em] text-ink/70 transition hover:border-ink/45 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <BookOpen className="size-4" aria-hidden="true" />
            回看时间轴
          </button>
        </div>
      </div>
    </main>
  )
}

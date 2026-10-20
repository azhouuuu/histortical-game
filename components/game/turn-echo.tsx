import { ChevronRight, Feather } from 'lucide-react'
import type { Beat } from '@/lib/narrative'
import { cn } from '@/lib/utils'

/* 回合回响 —— 三张牌打完之后，这一页告诉玩家：你的决定在朝野引起了什么。
   它不是数值结算（那是结算卡的事），而是把数字翻译成「人」的反应。 */
export function TurnEcho({
  beat,
  goal,
  momentum,
  isLast,
  onContinue,
}: {
  beat: Beat
  goal: number
  momentum: number
  isLast: boolean
  onContinue: () => void
}) {
  const tone = beat.tone
  /* 印章四字按传统读法排：右列自上而下，再左列自上而下 */
  const chars = [...beat.trait]
  const seal = chars.length === 4 ? [chars[2], chars[0], chars[3], chars[1]] : chars

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/88 px-4 py-6 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-label={`第 ${beat.turn} 回合回响`}
        className="animate-echo-unfold paper-texture relative w-full max-w-[41rem] overflow-hidden border-2 border-gold/45 px-5 py-5 text-ink shadow-[0_30px_80px_-20px_oklch(0_0_0/0.8)] sm:px-10 sm:py-8"
      >
        {/* 装裱内线 */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-[5px] border border-ink/12" />

        <div className="relative">
          {/* 卷首 */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <p className="text-[10px] tracking-[0.42em] text-primary/70">
                第{'一二三'[beat.turn - 1] ?? '一'}回合 · 回 响
              </p>
              {beat.strong && (
                <span className="rounded-[2px] border border-primary/35 px-1.5 py-[1px] text-[9px] tracking-[0.18em] text-primary/65">
                  集力{beat.domain}
                </span>
              )}
            </div>
            <p className="text-[10px] tracking-[0.2em] text-ink/40 tabular-nums">
              局势 {momentum}/{goal}
            </p>
          </div>

          <h3 className="mt-2 text-center font-display text-[26px] leading-none tracking-[0.36em] text-ink/90 sm:text-[30px]">
            {beat.heading}
          </h3>

          {/* 双细线，像古籍的界行 */}
          <div aria-hidden="true" className="mx-auto mt-3 mb-3.5 flex w-full items-center gap-2">
            <span className="h-px flex-1 bg-ink/15" />
            <span className="size-[3px] rotate-45 bg-primary/50" />
            <span className="h-px flex-1 bg-ink/15" />
          </div>

          <p className="text-[13px] leading-[2.05] text-ink/80 [text-indent:2em] sm:text-[14.5px] sm:leading-[2.15]">
            {beat.text}
          </p>

          {/* 印记与所用手牌 */}
          <div className="mt-4 flex items-start gap-3.5 border-t border-ink/12 pt-3.5">
            <span
              className={cn(
                'animate-echo-ink grid size-[60px] shrink-0 sm:size-[66px] grid-cols-2 content-center justify-items-center rounded-[3px] border-2',
                tone > 0
                  ? 'border-primary/80 bg-primary/[0.07] text-primary'
                  : tone < 0
                    ? 'border-ink/55 bg-ink/[0.06] text-ink/75'
                    : 'border-ink/30 bg-ink/[0.03] text-ink/45',
              )}
              title="本回合留下的印记"
            >
              {seal.map((ch, i) => (
                <span key={`${ch}-${i}`} className="font-display text-[16px] leading-[1.1] sm:text-[18px]">
                  {ch}
                </span>
              ))}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-1.5 text-[11.5px] leading-[1.7] text-ink/70">
                <span
                  className={cn(
                    'shrink-0 text-[10px] tracking-[0.12em]',
                    tone > 0 ? 'text-primary/70' : tone < 0 ? 'text-ink/45' : 'text-ink/35',
                  )}
                >
                  {tone > 0 ? '本回合记功' : tone < 0 ? '本回合记过' : '无大功亦无大过'}
                </span>
              </p>
              <p className="mt-0.5 text-[11.5px] leading-[1.7] text-ink/65">{beat.traitLine}</p>
              {beat.cards.length > 0 && (
                <p className="mt-1 text-[10.5px] leading-[1.6] text-ink/40">
                  <span className="text-ink/30">所用 </span>
                  {beat.cards.join(' · ')}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            className="group mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-[2px] border border-ink/70 bg-ink text-[12.5px] tracking-[0.28em] text-paper transition hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Feather className="size-3.5 opacity-70" aria-hidden="true" />
            {isLast ? '定 局' : '继 续'}
            <ChevronRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>
  )
}

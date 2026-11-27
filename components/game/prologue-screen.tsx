'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'
import { mainlineOf, type Character } from '@/lib/game-data'

/* ── 开场：从终点往回走 ──
   玩家进游戏第一眼看到的，不该是「选朝代、选人、事件目录」。
   该是那一夜 —— 他已经赢了，坐在龙椅上，然后时间开始往回走。

   三屏，各一个画面：
     血   —— 玄武门，你赢了
     冕   —— 贞观元年，你是天子
     倒流 —— 钟声倒着响，你回到十九岁

   为什么要这么开场：不给终点，玩家不知道自己为什么打那九仗。
   先把终点摆出来，因果才有地方落。 */

type Beat = {
  image: string
  position: string
  filter: string
  seal: string
  eyebrow: string
  title: string
  lines: string[]
  tone: 'rust' | 'gold' | 'plain'
}

const BEATS: Beat[] = [
  {
    image: '/images/event-xuanwu.png',
    position: 'center 44%',
    filter: 'saturate(0.55) brightness(0.62) contrast(1.2)',
    seal: '变',
    eyebrow: '武德九年 六月初四 · 玄武门',
    title: '门 开 的 时 候',
    lines: [
      '天还没亮。你站在门内侧，手里是弓。',
      '建成比你早到一步 —— 他没能再走第二步。',
      '尉迟敬德提着他和元吉的头，去见了父皇。',
      '三日后，你是太子。两月后，你是天子。',
    ],
    tone: 'rust',
  },
  {
    image: '/images/game-bg.png',
    position: 'center 46%',
    filter: 'saturate(0.9) brightness(0.7) contrast(1.08)',
    seal: '贞',
    eyebrow: '贞观元年 正月 · 太极殿',
    title: '冕 旒 十 二',
    lines: [
      '冕旒垂在眼前，十二串玉，你数了三遍才数清。',
      '殿上的人跪下去，山呼的声音比你想的要齐。',
      '他们说这是盛世的开头。',
      '你只记得那一夜，血是温的。',
    ],
    tone: 'gold',
  },
  {
    image: '/images/menu-bg.png',
    position: 'center 58%',
    filter: 'saturate(0.28) brightness(0.46) contrast(1.16)',
    seal: '晋',
    eyebrow: '大业十三年 五月 · 晋阳',
    title: '钟 声 倒 着 响',
    lines: [
      '殿宇退去。日头从西边升起来，长安的灯一盏一盏灭回去。',
      '血从砖缝里收回刀上。',
      '你十九岁，站在太原留守府的院子里。',
      '那一夜的事你记得，路却不记得 —— 得重走一遍。',
    ],
    tone: 'plain',
  },
]

export function PrologueScreen({
  character,
  sound,
  onDone,
}: {
  character: Character
  sound: { muted: boolean; volume: number }
  onDone: () => void
}) {
  const [at, setAt] = useState(0)
  const [shown, setShown] = useState(0)
  const beat = BEATS[at]
  const last = at === BEATS.length - 1
  const mainline = mainlineOf(character.id)

  /* 逐句落下来 —— 一口气全铺开就成了说明书 */
  useEffect(() => {
    setShown(0)
    const timers = beat.lines.map((_, i) => setTimeout(() => setShown(i + 1), 520 + i * 640))
    return () => timers.forEach(clearTimeout)
  }, [at, beat.lines])

  const next = () => {
    playSound('page', { muted: sound.muted, volume: sound.volume })
    if (!last) {
      setAt((n) => n + 1)
      return
    }
    onDone()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <main className="fixed inset-0 z-[70] overflow-hidden bg-ink text-paper">
      {BEATS.map((b, i) => (
        <div
          key={b.eyebrow}
          aria-hidden="true"
          className={cn(
            'absolute inset-0 transition-opacity duration-[1200ms]',
            i === at ? 'opacity-100' : 'opacity-0',
          )}
        >
          <Image
            src={b.image}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: b.position, filter: b.filter }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.1_0.008_50/0.86)_0%,oklch(0.1_0.008_50/0.42)_38%,oklch(0.08_0.006_50/0.95)_100%)]" />
        </div>
      ))}

      {/* 慢慢压下来的黑边，像镜头收窄 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_64%_58%_at_50%_46%,transparent_0%,oklch(0.06_0.004_50/0.82)_100%)]"
      />

      <div className="relative flex h-full flex-col items-center justify-center px-6">
        <div key={at} className="w-full max-w-[34rem] animate-[fade-up_700ms_ease-out_both]">
          {/* 印 */}
          <span
            className={cn(
              'mx-auto grid size-11 place-items-center rounded-[2px] border font-serif text-[19px] leading-none',
              beat.tone === 'rust'
                ? 'border-rust/55 text-rust/85'
                : beat.tone === 'gold'
                  ? 'border-gold/55 text-gold/85'
                  : 'border-paper/30 text-paper/60',
            )}
          >
            {beat.seal}
          </span>

          <p className="mt-5 text-center text-[10.5px] tracking-[0.42em] text-paper/38">
            {beat.eyebrow}
          </p>
          <h1 className="mt-3 text-center font-display text-[clamp(24px,3.6vh,34px)] tracking-[0.28em] text-paper/92">
            {beat.title}
          </h1>

          <div className="mt-8 space-y-[clamp(8px,1.4vh,13px)]">
            {beat.lines.map((line, i) => (
              <p
                key={line}
                className={cn(
                  'text-center font-serif text-[clamp(14.5px,2vh,17px)] leading-[1.95] transition-all duration-700',
                  i < shown ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
                  i === beat.lines.length - 1
                    ? beat.tone === 'rust'
                      ? 'text-rust/88'
                      : beat.tone === 'gold'
                        ? 'text-gold/88'
                        : 'text-paper/88'
                    : 'text-paper/76',
                )}
              >
                {line}
              </p>
            ))}
          </div>

          {/* 最后一屏：把要办的事说清 */}
          {last && shown >= beat.lines.length - 1 && mainline && (
            <div className="mt-9 animate-[fade-up_900ms_ease-out_both] border-t border-paper/10 pt-6">
              <p className="text-center text-[10px] tracking-[0.44em] text-gold/55">此 行 所 求</p>
              <p className="mt-2 text-center font-display text-[clamp(20px,2.8vh,26px)] tracking-[0.24em] text-gold/90">
                {mainline.goal.name}
              </p>
              <p className="mx-auto mt-3 max-w-[26em] text-center text-[12px] leading-[1.9] text-paper/45">
                {mainline.premise}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={next}
            disabled={shown < beat.lines.length}
            className={cn(
              'mx-auto mt-9 block rounded-sm border px-9 py-2.5 font-serif text-[13px] tracking-[0.4em] transition-all',
              shown < beat.lines.length
                ? 'cursor-default border-paper/8 text-paper/15'
                : 'border-gold/40 text-gold/85 hover:bg-gold/10',
            )}
          >
            {last ? '重 走 一 遍' : '继 续'}
          </button>
        </div>
      </div>

      {/* 三屏的刻度 */}
      <div className="absolute inset-x-0 bottom-7 flex items-center justify-center gap-2">
        {BEATS.map((b, i) => (
          <span
            key={b.eyebrow}
            className={cn(
              'h-[2px] transition-all duration-500',
              i === at ? 'w-8 bg-gold/70' : i < at ? 'w-4 bg-paper/30' : 'w-4 bg-paper/12',
            )}
          />
        ))}
      </div>
    </main>
  )
}

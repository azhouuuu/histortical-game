'use client'

import { useId } from 'react'
import type { CardDomain, CardRarity } from '@/lib/cards'

/* ── 卡面插图 ──
   卡面原本只有纸色 + 一个领域大字，摊开一整叠看着很单调。
   这里给每张牌画一幅横幅水墨小景，占卡面上部三分之一：
   按「领域」定构图（关山烽燧 / 孤帆远影 / 宫阙重檐 / 阡陌水田 / 竹石书卷），
   按「卡牌 id」派生随机数以错开山形与落点，
   同一张牌每次画出来都一样，不同的牌不会重样。
   画幅下沿留一道渐隐，让墨色化进下面的纸里，不做硬边。 */

/** 由卡牌 id 派生的确定性随机数 */
function makeRng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 一道山脊：起伏不等，收口在画面两侧外 */
function ridge(r: () => number, baseY: number, amp: number, count: number) {
  const pts: [number, number][] = []
  for (let i = 0; i <= count; i++) {
    pts.push([-16 + (i * 232) / count, baseY - amp * (0.3 + r() * 0.7)])
  }
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1]
    const [x, y] = pts[i]
    d += ` Q ${((px + x) / 2).toFixed(1)} ${(Math.min(py, y) - amp * 0.12).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return `${d} L 216 100 L -16 100 Z`
}

/** 一丛竹叶：围绕一点生出四五片 */
function bambooLeaves(x: number, y: number, r: () => number, scale = 1) {
  return Array.from({ length: 4 }, (_, i) => {
    const dir = i % 2 === 0 ? 1 : -1
    const dx = (14 + r() * 18) * dir * scale
    const dy = -(8 + r() * 16) * scale
    return `M ${x} ${y} Q ${x + dx * 0.55} ${y + dy - 5 * scale} ${x + dx} ${y + dy} Q ${x + dx * 0.5} ${y + dy + 4 * scale} ${x} ${y} Z`
  }).join(' ')
}

export function CardArt({
  domain,
  seed,
  rarity = 'common',
  simple,
}: {
  domain: CardDomain
  seed: string
  rarity?: CardRarity
  simple?: boolean
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ink = 'oklch(0.3 0.042 52)'
  const r = makeRng(seed)
  const a = r()
  const b = r()
  const c = r()

  // 三层山：领域决定山有多高多尖，每张牌再各自错开基线
  const tall = domain === '军事' ? 1.34 : domain === '外交' || domain === '经济' ? 0.58 : 0.95
  const lift = (a - 0.5) * 8
  const far = ridge(r, 42 + lift, (13 + a * 8) * tall, 3)
  const mid = ridge(r, 54 + lift * 0.7, (12 + b * 7) * tall, 3)
  const near = ridge(r, 66 + lift * 0.4, (10 + a * 6) * tall, 4)

  // 前景落点：横向错开，避免整叠牌图案叠在一起
  const fx = 34 + a * 118
  const by = 83 + (b - 0.5) * 5
  // 三成的牌天上挂一轮日头 / 月轮
  const orb = c > 0.58 ? { x: 28 + c * 128, y: 11 + b * 10, r: 4.5 + c * 3 } : null

  return (
    <svg
      viewBox="0 0 200 78"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
      role="presentation"
    >
      <defs>
        {/* 水墨毛边：把直边揉开一点，像洇在纸上 */}
        {!simple && (
          <filter id={`${uid}-bleed`} x="-14%" y="-14%" width="128%" height="128%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.06 0.09"
              numOctaves="3"
              seed={Math.round(a * 90)}
              result="n"
            />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        )}
        <filter id={`${uid}-haze`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={simple ? 1 : 1.8} />
        </filter>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.975 0.016 84)" />
          <stop offset="62%" stopColor="oklch(0.95 0.026 80)" />
          <stop offset="100%" stopColor="oklch(0.905 0.032 78)" />
        </linearGradient>
        {/* 稀有度：rare 偏鎏金，epic 偏朱砂，普通牌只留一点暖 */}
        <radialGradient id={`${uid}-tone`} cx={rarity === 'epic' ? '82%' : '18%'} cy="30%" r="74%">
          <stop
            offset="0%"
            stopColor={rarity === 'epic' ? 'oklch(0.6 0.16 34)' : 'oklch(0.76 0.1 78)'}
            stopOpacity={rarity === 'common' ? 0.05 : rarity === 'rare' ? 0.2 : 0.24}
          />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>
        {/* 山层渐变：山尖实、山脚虚，叠三层也不会糊成灰带 */}
        <linearGradient id={`${uid}-m1`} gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="62">
          <stop offset="0%" stopColor={ink} stopOpacity="0.3" />
          <stop offset="70%" stopColor={ink} stopOpacity="0.1" />
          <stop offset="100%" stopColor={ink} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={`${uid}-m2`} gradientUnits="userSpaceOnUse" x1="0" y1="42" x2="0" y2="68">
          <stop offset="0%" stopColor={ink} stopOpacity="0.4" />
          <stop offset="70%" stopColor={ink} stopOpacity="0.14" />
          <stop offset="100%" stopColor={ink} stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`${uid}-m3`} gradientUnits="userSpaceOnUse" x1="0" y1="54" x2="0" y2="80">
          <stop offset="0%" stopColor={ink} stopOpacity="0.52" />
          <stop offset="65%" stopColor={ink} stopOpacity="0.2" />
          <stop offset="100%" stopColor={ink} stopOpacity="0.08" />
        </linearGradient>
      </defs>

      <rect width="200" height="78" fill={`url(#${uid}-sky)`} />

      {/* 日头 / 月轮：淡淡的圆，落在天空留白处 */}
      {orb && (
        <g>
          <circle cx={orb.x} cy={orb.y} r={orb.r} fill="oklch(0.74 0.12 62)" opacity="0.28" />
          <circle cx={orb.x} cy={orb.y} r={orb.r} fill="none" stroke={ink} strokeWidth="0.5" opacity="0.18" />
        </g>
      )}

      {/* 远山 · 中山 · 近山，一层比一层实 */}
      <g filter={`url(#${uid}-haze)`}>
        <path d={far} fill={`url(#${uid}-m1)`} stroke={ink} strokeOpacity="0.16" strokeWidth="0.5" />
      </g>
      <path d={mid} fill={`url(#${uid}-m2)`} stroke={ink} strokeOpacity="0.22" strokeWidth="0.6" filter={simple ? undefined : `url(#${uid}-bleed)`} />
      <path d={near} fill={`url(#${uid}-m3)`} stroke={ink} strokeOpacity="0.28" strokeWidth="0.7" filter={simple ? undefined : `url(#${uid}-bleed)`} />

      {/* 山脚雾带，把远近隔开 */}
      <ellipse cx={80 + a * 60} cy={58 + b * 4} rx="126" ry="2.6" fill="oklch(0.99 0.01 84)" opacity="0.3" />

      {/* ── 领域前景：以脚底 (fx, by) 为锚，整体缩到画幅比例 ── */}
      <g transform={`translate(${fx} ${by}) scale(${simple ? 1.05 : 0.75}) translate(${-fx} ${-by})`}>
        {domain === '军事' && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            {/* 烽燧：梯形台身 + 垛口 + 一炷烽烟 */}
            <path
              d={`M ${fx - 17} ${by + 26} L ${fx - 10} ${by - 34} L ${fx + 10} ${by - 34} L ${fx + 17} ${by + 26} Z`}
              fill={ink}
              opacity="0.54"
              stroke="none"
            />
            <path
              d={`M ${fx - 12} ${by - 34} l 0 -9 l 5 0 l 0 5 l 5 0 l 0 -5 l 5 0 l 0 5 l 5 0 l 0 -5 l 4 0 l 0 9`}
              fill={ink}
              opacity="0.65"
              stroke="none"
            />
            <path d={`M ${fx - 6} ${by - 6} l 12 0 M ${fx - 8} ${by + 8} l 16 0`} strokeWidth="1.4" opacity="0.65" />
            <path
              d={`M ${fx + 3} ${by - 44} q 6 -14 -2 -24 q -8 -12 2 -22`}
              strokeWidth="1.4"
              opacity="0.57"
              strokeDasharray="3 4"
            />
            {/* 旗：一根斜杆 + 三角旗面 */}
            <path
              d={`M ${fx + 26} ${by + 22} L ${fx + 30} ${by - 40} M ${fx + 30} ${by - 40} l 24 8 l -24 10 Z`}
              fill={ink}
              opacity="0.50"
              strokeWidth="1.4"
            />
            {/* 一个戍卒的剪影 */}
            <path
              d={`M ${fx - 46} ${by + 22} v -13 M ${fx - 46} ${by + 14} l -6 8 M ${fx - 46} ${by + 14} l 6 8 M ${fx - 46} ${by + 9} a 3 3 0 1 0 0.1 0`}
              strokeWidth="1.8"
              opacity="0.77"
            />
          </g>
        )}

        {domain === '外交' && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            {/* 孤帆：桅、两叶帆、船身 */}
            <path d={`M ${fx} ${by + 22} L ${fx} ${by - 46}`} strokeWidth="1.8" opacity="0.78" />
            <path
              d={`M ${fx + 2} ${by - 48} L ${fx + 19} ${by - 4} L ${fx + 2} ${by - 4} Z`}
              fill={ink}
              opacity="0.46"
              strokeWidth="1.2"
            />
            <path
              d={`M ${fx - 2} ${by - 38} L ${fx - 15} ${by - 4} L ${fx - 2} ${by - 4} Z`}
              fill={ink}
              opacity="0.34"
              strokeWidth="1.2"
            />
            <path
              d={`M ${fx - 36} ${by + 2} q 36 10 72 0 q -7 12 -36 12 q -29 0 -36 -12 Z`}
              fill={ink}
              opacity="0.50"
              strokeWidth="1.2"
            />
            {/* 水面几道波纹 */}
            <path
              d={`M ${fx - 54} ${by + 26} q 12 -4 24 0 t 24 0 M ${fx + 12} ${by + 34} q 12 -4 24 0 t 24 0`}
              strokeWidth="1.3"
              opacity="0.50"
            />
            {/* 三五只归雁 */}
            <path
              d={`M ${fx - 52} ${by - 62} q 5 -6 10 0 q 5 -6 10 0 M ${fx - 26} ${by - 78} q 4 -5 8 0 q 4 -5 8 0 M ${fx - 66} ${by - 44} q 3 -4 7 0 q 3 -4 7 0`}
              strokeWidth="1.4"
              opacity="0.78"
            />
            {/* 岸边芦苇 */}
            <path
              d={`M ${fx + 44} ${by + 30} q -3 -18 -10 -26 M ${fx + 50} ${by + 30} q 2 -16 8 -24 M ${fx + 56} ${by + 30} q -1 -12 -5 -18`}
              strokeWidth="1.3"
              opacity="0.65"
            />
          </g>
        )}

        {domain === '政治' && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            {/* 台基与台阶 */}
            <path
              d={`M ${fx - 42} ${by + 30} L ${fx + 42} ${by + 30} M ${fx - 37} ${by + 22} L ${fx + 37} ${by + 22}`}
              strokeWidth="1.4"
              opacity="0.69"
            />
            <path
              d={`M ${fx - 14} ${by + 30} L ${fx - 10} ${by + 8} L ${fx + 10} ${by + 8} L ${fx + 14} ${by + 30}`}
              strokeWidth="1.1"
              opacity="0.54"
            />
            {/* 重檐：下檐宽、上檐窄，檐角上翘 */}
            <path
              d={`M ${fx - 38} ${by + 6} q 10 -10 17 -10 l 42 0 q 7 0 17 10 q -12 -2 -22 -2 l -32 0 q -10 0 -22 2 Z`}
              fill={ink}
              opacity="0.57"
            />
            <path d={`M ${fx - 30} ${by - 15} l 60 0 l 0 -9 l -60 0 Z`} fill={ink} opacity="0.46" />
            <path
              d={`M ${fx - 31} ${by - 24} q 11 -12 18 -12 l 26 0 q 7 0 18 12 q -12 -3 -22 -3 l -18 0 q -10 0 -22 3 Z`}
              fill={ink}
              opacity="0.61"
            />
            {/* 正脊与鸱吻 */}
            <path
              d={`M ${fx - 18} ${by - 41} l 36 0 M ${fx - 20} ${by - 41} q -2 -7 -8 -8 M ${fx + 20} ${by - 41} q 2 -7 8 -8`}
              strokeWidth="1.5"
              opacity="0.73"
            />
            {/* 廊柱与宫灯 */}
            <path
              d={`M ${fx - 22} ${by + 4} l 0 18 M ${fx - 7} ${by + 4} l 0 18 M ${fx + 7} ${by + 4} l 0 18 M ${fx + 22} ${by + 4} l 0 18`}
              strokeWidth="1.3"
              opacity="0.50"
            />
            <circle cx={fx - 29} cy={by + 2} r="3" fill="oklch(0.7 0.14 60)" opacity="0.78" stroke="none" />
            <circle cx={fx + 29} cy={by + 2} r="3" fill="oklch(0.7 0.14 60)" opacity="0.78" stroke="none" />
          </g>
        )}

        {domain === '经济' && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            {/* 仓身：略带收分的方仓 */}
            <path d={`M ${fx - 21} ${by + 28} L ${fx - 23} ${by - 12} L ${fx + 23} ${by - 12} L ${fx + 21} ${by + 28} Z`} fill={ink} opacity="0.3" />
            {/* 斗笠顶 */}
            <path d={`M ${fx - 31} ${by - 12} L ${fx} ${by - 42} L ${fx + 31} ${by - 12} Z`} fill={ink} opacity="0.36" />
            <path d={`M ${fx - 34} ${by - 12} l 68 0`} strokeWidth="2" opacity="0.5" />
            {/* 仓门与横箍 */}
            <path d={`M ${fx - 7} ${by + 28} L ${fx - 7} ${by + 2} L ${fx + 7} ${by + 2} L ${fx + 7} ${by + 28}`} strokeWidth="1.6" opacity="0.46" />
            <path d={`M ${fx - 22} ${by + 4} l 44 0 M ${fx - 22} ${by + 16} l 44 0`} strokeWidth="1.4" opacity="0.34" />
            {/* 旁边一束稻穗 */}
            <path d={`M ${fx + 44} ${by + 30} q 3 -20 -2 -32`} strokeWidth="1.6" opacity="0.5" />
            <path
              d={`M ${fx + 42} ${by - 2} q 8 5 10 14 M ${fx + 42} ${by - 2} q 3 8 2 15 M ${fx + 42} ${by - 2} q -6 6 -8 14`}
              strokeWidth="1.5"
              opacity="0.46"
            />
          </g>
        )}

        {domain === '文化' && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            {/* 两竿竹，竿上带节 */}
            <path d={`M ${fx + 26} ${by + 34} q -3 -46 2 -74`} strokeWidth="3" opacity="0.69" />
            <path
              d={`M ${fx + 26} ${by + 10} l 3 0 M ${fx + 25} ${by - 12} l 3 0 M ${fx + 26} ${by - 34} l 3 0`}
              strokeWidth="2.2"
              opacity="0.78"
            />
            <path d={`M ${fx + 44} ${by + 34} q 4 -34 0 -50`} strokeWidth="2.2" opacity="0.50" />
            <path d={bambooLeaves(fx + 28, by - 40, r, 1)} fill={ink} opacity="0.69" stroke="none" />
            <path d={bambooLeaves(fx + 44, by - 10, r, 0.8)} fill={ink} opacity="0.57" stroke="none" />
            {/* 一块湖石 */}
            <path
              d={`M ${fx - 30} ${by + 34} q -4 -14 4 -20 q 6 -8 14 -4 q 8 -2 10 8 q 4 8 -2 16 Z`}
              fill={ink}
              opacity="0.50"
            />
            {/* 摊开的书卷 */}
            <path d={`M ${fx - 62} ${by + 26} q 14 -8 26 0 q 12 -8 26 0`} strokeWidth="1.5" opacity="0.77" />
            <path d={`M ${fx - 36} ${by + 26} l 0 8 M ${fx - 52} ${by + 34} l 30 0`} strokeWidth="1.1" opacity="0.54" />
          </g>
        )}
      </g>

      {/* 几粒飞白，让画面不那么空 */}
      <g fill={ink} opacity="0.24">
        <circle cx={20 + a * 30} cy={18 + b * 14} r="0.9" />
        <circle cx={150 + b * 26} cy={13 + a * 12} r="0.7" />
        <circle cx={92 + a * 40} cy={26 + b * 8} r="0.6" />
      </g>

      <rect width="200" height="78" fill={`url(#${uid}-tone)`} />
    </svg>
  )
}

/** 卡背的插图：一卷未展开的史料，云纹压着暗底 */
export function CardBackArt() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id={`${uid}-cb`} cx="50%" cy="38%" r="70%">
            <stop offset="0%" stopColor="oklch(0.4 0.06 42)" />
            <stop offset="70%" stopColor="oklch(0.24 0.03 40)" />
            <stop offset="100%" stopColor="oklch(0.17 0.02 40)" />
          </radialGradient>
        </defs>
        <rect width="200" height="280" fill={`url(#${uid}-cb)`} />
        {/* 云纹：两道起伏的弧，像织锦上的暗花 */}
        <g stroke="oklch(0.76 0.09 78)" fill="none" opacity="0.14">
          <path d="M -10 52 q 24 -18 48 0 q 24 18 48 0 q 24 -18 48 0 q 24 18 48 0" strokeWidth="1.2" />
          <path d="M -10 228 q 24 -18 48 0 q 24 18 48 0 q 24 -18 48 0 q 24 18 48 0" strokeWidth="1.2" />
        </g>
        {/* 两道山影 */}
        <path
          d="M -10 196 q 34 -22 66 -6 q 30 15 60 -8 q 30 -22 94 6 L 210 280 L -10 280 Z"
          fill="oklch(0.14 0.02 40)"
          opacity="0.5"
        />
        <path
          d="M -10 226 q 40 -16 74 2 q 34 18 66 -4 q 28 -18 80 6 L 210 280 L -10 280 Z"
          fill="oklch(0.11 0.02 40)"
          opacity="0.6"
        />
      </svg>
    </span>
  )
}

'use client'

import { useId } from 'react'
import type { CardDomain, CardRarity } from '@/lib/cards'

/* ── 卡面插图 ──
   一叠牌摊开，如果每张都是同一座山加一个领域大字，看着就是同几张纸。
   这里按「领域」定主景（烽燧 / 孤帆 / 宫阙 / 仓廪 / 竹石），
   再按卡牌 id 派生随机数：
   · 错开三层山的高低与基线
   · 从两三种「副件」里挑一个补进画面（骑阵、水田、案牍、砚台、旌节…）
   · 决定天头留白处有没有日轮、题款落在哪一侧
   同一张牌每次画出来都一样，一叠牌摊开却张张不同。
   画幅下沿化进纸里，不做硬边。 */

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

/**
 * 一座山。以前的画法只是几条起伏的横线，摊在卡上像一道灰带，没有山的样子。
 * 折线画出来的山又像剪纸，边缘全是硬角。
 * 这里按「主峰 — 山肩 — 山脚」取点，再用二次贝塞尔把点连成弧，
 * 于是峰顶是圆的、山肩是塌的、山脚是摊开的 —— 墨落在纸上本来就该是这样。
 */
function curveThrough(points: [number, number][]) {
  if (points.length < 2) return ''
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i]
    const [nx, ny] = points[i + 1]
    d += ` Q ${px.toFixed(1)} ${py.toFixed(1)} ${((px + nx) / 2).toFixed(1)} ${((py + ny) / 2).toFixed(1)}`
  }
  const last = points[points.length - 1]
  d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`
  return d
}

function peakPath(
  cx: number,
  top: number,
  base: number,
  halfW: number,
  r: () => number,
  skew = 0,
) {
  const steps = 5
  const left: [number, number][] = []
  const right: [number, number][] = []
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    const y = top + (base - top) * Math.pow(t, 1.25)
    const spread = 0.07 + 0.93 * Math.pow(t, 0.8)
    left.push([cx - halfW * spread + (r() - 0.5) * halfW * 0.18, y])
    right.push([cx + halfW * spread * (0.86 + r() * 0.26) + (r() - 0.5) * halfW * 0.18, y])
  }
  const apex: [number, number] = [cx + skew, top]

  const leftSide: [number, number][] = [
    [left[steps - 1][0], base + 3],
    ...[...left].reverse(),
    apex,
  ]
  const rightSide: [number, number][] = [apex, ...right, [right[steps - 1][0], base + 3]]

  return `${curveThrough(leftSide)} ${curveThrough(rightSide).replace(/^M ([\d.-]+) ([\d.-]+)/, 'L $1 $2')} Z`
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

/** 皴笔：近山上几道短而斜的擦笔，墨色比山体略重 */
function cunBi(r: () => number, from: number, to: number) {
  const strokes: string[] = []
  for (let i = 0; i < 10; i += 1) {
    const x = from + (to - from) * (i / 9) + (r() - 0.5) * 8
    const y = 74 + r() * 24
    const len = 5 + r() * 10
    strokes.push(`M ${x.toFixed(1)} ${y.toFixed(1)} q ${(r() - 0.5) * 3} ${(len * 0.55).toFixed(1)} ${(1.6 + r() * 1.8).toFixed(1)} ${len.toFixed(1)}`)
  }
  return strokes.join(' ')
}

/** 题款：每张牌角上一行竖排小字，像画上的款识 */
const inscriptions: Record<CardDomain, string[]> = {
  武力: ['关山', '烽燧', '塞下', '临阵'],
  统率: ['辕门', '旌旗', '营垒', '点兵'],
  智力: ['书卷', '笔砚', '弈局', '识鉴'],
  政治: ['宫阙', '朝仪', '台省', '制诰'],
  魅力: ['远帆', '江海', '使节', '怀远'],
  意志: ['孤松', '寒江', '雪夜', '铁石'],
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
  const ink = 'oklch(0.275 0.048 50)'
  const r = makeRng(seed)
  const a = r()
  const b = r()
  const c = r()
  const d = r()

  /* 构图：一主一辅。
     主峰顶天，峰顶落在画面上四分之一处；辅峰低一头，压在另一侧，
     远山横陈在最深处。山占画面下半六七成，天留三成给题款与日轮。
     军事牌的山最高最险，经济、外交压成平缓的丘陵。 */
  const tall = domain === '武力' ? 1 : domain === '魅力' || domain === '统率' ? 0.56 : 0.82
  const mainLeft = d > 0.46
  const mainCx = mainLeft ? 62 + a * 26 : 138 - a * 26
  const mainTop = 112 - (112 - 58) * tall * (0.8 + b * 0.22)
  const mainHalf = 74 + c * 34
  const subCx = mainLeft ? 138 - b * 14 : 62 + b * 14
  const subTop = Math.min(104, mainTop + 34 + a * 12)
  const subHalf = 34 + c * 14

  const farD = peakPath(96 + (b - 0.5) * 40, 66 + (a - 0.5) * 8, 118, 140, r, (c - 0.5) * 30)
  const subD = peakPath(subCx, subTop, 118, subHalf, r, (a - 0.5) * 12)
  const mainD = peakPath(mainCx, mainTop, 122, mainHalf, r, (b - 0.5) * 10)

  // 前景落点：避开主峰，落在对面山脚
  const fx = mainLeft ? 132 + a * 34 : 34 + a * 34
  const by = 100 + (b - 0.5) * 4
  // 三成的牌天上挂一轮日头 / 月轮，落在留白那侧
  const orb =
    c > 0.55
      ? { x: mainLeft ? 138 + c * 40 : 22 + c * 40, y: 20 + b * 12, r: 5 + c * 3.4 }
      : null
  const title = inscriptions[domain][Math.floor(d * 4) % 4]
  /* 每个领域两套构图，按 id 派生。同域十多张牌摊开才不会像同一张复制出来的。 */
  const variant = makeRng(`${seed}:v`)() > (domain === '政治' ? 0.34 : 0.5) ? 1 : 0
  const titleLeft = !mainLeft

  return (
    <svg
      viewBox="0 0 200 112"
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
              baseFrequency="0.035 0.055"
              numOctaves="3"
              seed={Math.round(a * 90)}
              result="n"
            />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        )}
        {/* 纸纹：细密颗粒，压在整幅画上，让图版看起来是画在纸上而不是屏幕上 */}
        <filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" seed={Math.round(b * 70)} />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.42" />
          </feComponentTransfer>
        </filter>
        <filter id={`${uid}-ink`} x="-12%" y="-12%" width="124%" height="124%">
          <feMorphology operator="dilate" radius="0.5" in="SourceGraphic" result="d" />
          <feGaussianBlur stdDeviation="0.28" />
        </filter>
        <filter id={`${uid}-haze`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={simple ? 1 : 1.9} />
        </filter>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.945 0.022 82)" />
          <stop offset="34%" stopColor="oklch(0.962 0.02 84)" />
          <stop offset="72%" stopColor="oklch(0.955 0.024 82)" />
          <stop offset="100%" stopColor="oklch(0.9 0.034 76)" />
        </linearGradient>
        {/* 天头压暗：上部角标（心力 / 局势 / 稀有度）要读得清 */}
        <linearGradient id={`${uid}-cap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.34 0.03 60)" stopOpacity="0.17" />
          <stop offset="45%" stopColor="oklch(0.34 0.03 60)" stopOpacity="0.03" />
          <stop offset="100%" stopColor="oklch(0.34 0.03 60)" stopOpacity="0" />
        </linearGradient>
        {/* 稀有度：rare 偏鎏金，epic 偏朱砂，普通牌只留一点暖 */}
        <radialGradient id={`${uid}-tone`} cx={rarity === 'epic' ? '84%' : '16%'} cy="26%" r="78%">
          <stop
            offset="0%"
            stopColor={rarity === 'epic' ? 'oklch(0.58 0.16 32)' : 'oklch(0.76 0.1 78)'}
            stopOpacity={rarity === 'common' ? 0.06 : rarity === 'rare' ? 0.24 : 0.3}
          />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>
        {/* 山层渐变：山尖实、山脚虚，叠三层也不会糊成灰带 */}
        <linearGradient id={`${uid}-m1`} gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="118">
          <stop offset="0%" stopColor={ink} stopOpacity="0.2" />
          <stop offset="62%" stopColor={ink} stopOpacity="0.07" />
          <stop offset="100%" stopColor={ink} stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={`${uid}-m2`} gradientUnits="userSpaceOnUse" x1="0" y1="38" x2="0" y2="118">
          <stop offset="0%" stopColor={ink} stopOpacity="0.34" />
          <stop offset="58%" stopColor={ink} stopOpacity="0.15" />
          <stop offset="100%" stopColor={ink} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={`${uid}-m3`} gradientUnits="userSpaceOnUse" x1="0" y1="16" x2="0" y2="118">
          <stop offset="0%" stopColor={ink} stopOpacity="0.5" />
          <stop offset="42%" stopColor={ink} stopOpacity="0.3" />
          <stop offset="76%" stopColor={ink} stopOpacity="0.11" />
          <stop offset="100%" stopColor={ink} stopOpacity="0.03" />
        </linearGradient>
      </defs>

      <rect width="200" height="112" fill={`url(#${uid}-sky)`} />

      {/* 日头 / 月轮：淡淡的圆，落在天空留白处 */}
      {orb && (
        <g>
          <circle cx={orb.x} cy={orb.y} r={orb.r} fill="oklch(0.72 0.14 58)" opacity="0.42" />
          <circle cx={orb.x} cy={orb.y} r={orb.r} fill="none" stroke="oklch(0.6 0.14 46)" strokeWidth="0.6" opacity="0.28" />
        </g>
      )}

      {/* 远山 · 辅峰 · 主峰，一层比一层实 */}
      <g filter={`url(#${uid}-haze)`}>
        <path d={farD} fill={`url(#${uid}-m1)`} stroke={ink} strokeOpacity="0.1" strokeWidth="0.5" opacity="0.55" />
      </g>
      <path
        d={subD}
        fill={`url(#${uid}-m2)`}
        stroke={ink}
        strokeOpacity="0.16"
        strokeWidth="0.6"
        opacity="0.34"
        filter={simple ? undefined : `url(#${uid}-bleed)`}
      />
      <path
        d={mainD}
        fill={`url(#${uid}-m3)`}
        stroke={ink}
        strokeOpacity="0.2"
        strokeWidth="0.8"
        opacity="0.62"
        filter={simple ? undefined : `url(#${uid}-bleed)`}
      />
      {/* 皴笔：主峰山腰与山脚各几道擦笔，山才有石头的质感 */}
      <path
        d={cunBi(r, mainCx - mainHalf * 0.5, mainCx + mainHalf * 0.5)}
        stroke={ink}
        strokeOpacity="0.22"
        strokeWidth="0.55"
        fill="none"
        strokeLinecap="round"
      />

      {/* 浅绛：山脚薄薄一层赭石，不喧宾，只把冷灰压暖 */}
      <ellipse cx={mainCx} cy={104} rx={mainHalf * 1.1} ry="16" fill="oklch(0.7 0.09 58)" opacity="0.13" />
      <ellipse cx={mainCx - mainHalf * 0.3} cy={96} rx={mainHalf * 0.5} ry="9" fill="oklch(0.66 0.11 46)" opacity="0.1" />

      {/* 山腰一道云，把主峰与山脚隔开，画面才有纵深 */}
      <ellipse cx={mainCx + (a - 0.5) * 26} cy={mainTop + (118 - mainTop) * 0.42} rx={mainHalf * 0.62} ry="2.8" fill="oklch(0.995 0.008 86)" opacity="0.72" />
      <ellipse cx={mainCx - mainHalf * 0.34} cy={mainTop + (118 - mainTop) * 0.62} rx={mainHalf * 0.44} ry="2.2" fill="oklch(0.995 0.008 86)" opacity="0.5" />
      <ellipse cx={subCx} cy={subTop + 22} rx={subHalf * 0.7} ry="1.8" fill="oklch(0.995 0.008 86)" opacity="0.42" />

      {/* 地平：一道极淡的墨线，给人脚下一个落处 */}
      <path
        d={`M ${fx - 70} ${by + 26} q 30 -3 62 0 q 30 3 58 -1`}
        stroke={ink}
        strokeOpacity="0.16"
        strokeWidth="1"
        fill="none"
      />

      {/* ── 领域前景：以脚底 (fx, by) 为锚，整体缩到画幅比例 ── */}
      <g
        transform={`translate(100 ${simple ? 84 : 82}) scale(${simple ? 0.95 : 0.9}) translate(${-fx} ${-by})`}
        fillOpacity={0.34}
        strokeOpacity={1}
        filter={simple ? undefined : `url(#${uid}-ink)`}
      >
        {domain === '武力' && variant === 1 && (
          <g stroke={ink} fill="none" strokeLinecap="round">
            {/* 营帐：一座穹庐，帐门掀开，帐外斜插两杆矛 */}
            <path d={`M ${fx - 40} ${by + 24} q 0 -34 40 -34 q 40 0 40 34 Z`} fill={ink} opacity="0.2" strokeWidth="1.7" />
            <path d={`M ${fx - 12} ${by + 24} l 0 -11 q 12 -13 24 0 l 0 11`} strokeWidth="1.5" opacity="0.72" />
            <path d={`M ${fx} ${by - 10} l 0 -15`} strokeWidth="1.1" opacity="0.55" />
            <path d={`M ${fx + 2} ${by - 25} l 15 5 l -15 6 Z`} fill={ink} opacity="0.45" />
            <path d={`M ${fx - 52} ${by + 24} l 5 -30 M ${fx + 52} ${by + 24} l -5 -30`} strokeWidth="1.5" opacity="0.55" />
            <path d={`M ${fx - 64} ${by + 24} l 128 0`} strokeWidth="1.1" opacity="0.32" strokeDasharray="7 5" />
          </g>
        )}

        {domain === '武力' && variant === 0 && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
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
            <path
              d={`M ${fx + 26} ${by + 22} L ${fx + 30} ${by - 40} M ${fx + 30} ${by - 40} l 24 8 l -24 10 Z`}
              fill={ink}
              opacity="0.5"
              strokeWidth="1.4"
            />
            <path
              d={`M ${fx - 46} ${by + 22} v -13 M ${fx - 46} ${by + 14} l -6 8 M ${fx - 46} ${by + 14} l 6 8 M ${fx - 46} ${by + 9} a 3 3 0 1 0 0.1 0`}
              strokeWidth="1.8"
              opacity="0.77"
            />
            {/* 副件：两三骑远去的剪影 —— 一半的军事牌有，另一半只有烽燧 */}
            {d > 0.45 && (
              <g strokeWidth="1.5" opacity="0.55">
                <path
                  d={`M ${fx - 74} ${by + 20} q 4 -8 9 -2 q 3 5 -2 8 M ${fx - 64} ${by + 22} q 5 -9 10 -3 M ${fx - 12} ${by + 34} q 5 -7 10 -1`}
                />
              </g>
            )}
          </g>
        )}

        {domain === '魅力' && variant === 1 && (
          <g stroke={ink} fill="none" strokeLinecap="round">
            {/* 驼队西出：一头骆驼、一个牵驼人、远处一座关 */}
            <path d={`M ${fx + 28} ${by + 8} l 0 -15 l 20 0 l 0 15 M ${fx + 30} ${by + 8} l 0 -6 l 16 0 l 0 6`} strokeWidth="1.1" opacity="0.32" />
            <path
              d={`M ${fx - 26} ${by + 20} q 4 -11 14 -11 q 6 0 8 6 q 2 -6 8 -6 q 10 0 12 11`}
              strokeWidth="1.7"
              opacity="0.72"
            />
            <path d={`M ${fx - 26} ${by + 20} l 0 8 M ${fx - 18} ${by + 20} l 0 8 M ${fx + 4} ${by + 20} l 0 8 M ${fx + 14} ${by + 20} l 0 8`} strokeWidth="1.5" opacity="0.62" />
            <path d={`M ${fx + 16} ${by + 9} q 7 -7 10 -13 q 2 -5 -3 -6`} strokeWidth="1.5" opacity="0.62" />
            <path
              d={`M ${fx - 44} ${by + 28} v -14 M ${fx - 44} ${by + 20} l -5 7 M ${fx - 44} ${by + 20} l 5 7 M ${fx - 44} ${by + 14} a 2.6 2.6 0 1 0 0.1 0`}
              strokeWidth="1.5"
              opacity="0.58"
            />
            <path d={`M ${fx - 58} ${by + 28} l 116 0`} strokeWidth="1" opacity="0.3" />
          </g>
        )}

        {domain === '魅力' && variant === 0 && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            <path d={`M ${fx} ${by + 22} L ${fx} ${by - 46}`} strokeWidth="1.8" opacity="0.78" />
            <path d={`M ${fx + 2} ${by - 48} L ${fx + 19} ${by - 4} L ${fx + 2} ${by - 4} Z`} fill={ink} opacity="0.46" strokeWidth="1.2" />
            <path d={`M ${fx - 2} ${by - 38} L ${fx - 15} ${by - 4} L ${fx - 2} ${by - 4} Z`} fill={ink} opacity="0.34" strokeWidth="1.2" />
            <path
              d={`M ${fx - 36} ${by + 2} q 36 10 72 0 q -7 12 -36 12 q -29 0 -36 -12 Z`}
              fill={ink}
              opacity="0.5"
              strokeWidth="1.2"
            />
            <path
              d={`M ${fx - 54} ${by + 26} q 12 -4 24 0 t 24 0 M ${fx + 12} ${by + 34} q 12 -4 24 0 t 24 0`}
              strokeWidth="1.3"
              opacity="0.5"
            />
            <path
              d={`M ${fx - 52} ${by - 62} q 5 -6 10 0 q 5 -6 10 0 M ${fx - 26} ${by - 78} q 4 -5 8 0 q 4 -5 8 0 M ${fx - 66} ${by - 44} q 3 -4 7 0 q 3 -4 7 0`}
              strokeWidth="1.4"
              opacity="0.78"
            />
            <path
              d={`M ${fx + 44} ${by + 30} q -3 -18 -10 -26 M ${fx + 50} ${by + 30} q 2 -16 8 -24 M ${fx + 56} ${by + 30} q -1 -12 -5 -18`}
              strokeWidth="1.3"
              opacity="0.65"
            />
            {/* 副件：岸上立一柄旌节 —— 使臣的信物 */}
            {d > 0.5 && (
              <g opacity="0.6" strokeWidth="1.5">
                <path d={`M ${fx - 52} ${by + 30} l 2 -34`} />
                <path d={`M ${fx - 50} ${by + 2} q 7 2 9 6 l -9 3`} fill={ink} stroke="none" opacity="0.7" />
                <path d={`M ${fx - 58} ${by + 30} q 5 -3 10 0`} />
              </g>
            )}
          </g>
        )}

        {domain === '政治' && variant === 1 && (
          <g stroke={ink} fill="none" strokeLinecap="round">
            {/* 案牍：一条书案，案上一卷简、一方印、一支烛 */}
            <path d={`M ${fx - 44} ${by + 18} l 88 0`} strokeWidth="2.2" opacity="0.62" />
            <path d={`M ${fx - 34} ${by + 18} l -3 15 M ${fx + 34} ${by + 18} l 3 15`} strokeWidth="1.4" opacity="0.4" />
            <path d={`M ${fx - 34} ${by + 8} l 30 0 l 0 -10 l -30 0 Z`} fill={ink} opacity="0.14" strokeWidth="1.3" />
            <path d={`M ${fx - 34} ${by + 2} l 30 0 M ${fx - 34} ${by + 5} l 30 0`} strokeWidth="0.9" opacity="0.45" />
            <path d={`M ${fx + 6} ${by + 6} l 18 0 l 0 12 l -18 0 Z`} fill={ink} opacity="0.26" strokeWidth="1.5" />
            <path d={`M ${fx + 10} ${by + 9} l 10 0 M ${fx + 10} ${by + 12} l 10 0 M ${fx + 10} ${by + 15} l 6 0`} strokeWidth="0.9" opacity="0.55" />
            <path d={`M ${fx + 40} ${by + 18} l 0 -14`} strokeWidth="1.3" opacity="0.5" />
            <path d={`M ${fx + 40} ${by + 4} q 3 -6 -1 -10 q -4 -4 1 -8`} strokeWidth="1.2" opacity="0.5" />
          </g>
        )}

        {domain === '政治' && variant === 0 && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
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
            <path
              d={`M ${fx - 18} ${by - 41} l 36 0 M ${fx - 20} ${by - 41} q -2 -7 -8 -8 M ${fx + 20} ${by - 41} q 2 -7 8 -8`}
              strokeWidth="1.5"
              opacity="0.73"
            />
            <path
              d={`M ${fx - 22} ${by + 4} l 0 18 M ${fx - 7} ${by + 4} l 0 18 M ${fx + 7} ${by + 4} l 0 18 M ${fx + 22} ${by + 4} l 0 18`}
              strokeWidth="1.3"
              opacity="0.5"
            />
            <circle cx={fx - 29} cy={by + 2} r="3" fill="oklch(0.7 0.14 60)" opacity="0.78" stroke="none" />
            <circle cx={fx + 29} cy={by + 2} r="3" fill="oklch(0.7 0.14 60)" opacity="0.78" stroke="none" />
            {/* 副件：阶前两名持笏的朝臣 */}
            {d > 0.48 && (
              <g opacity="0.46" strokeWidth="1.6">
                <path d={`M ${fx - 52} ${by + 30} l 0 -12 l -4 -3 M ${fx - 52} ${by + 22} l 4 2 M ${fx - 52} ${by + 15} a 2.6 2.6 0 1 0 0.1 0`} />
                <path d={`M ${fx + 52} ${by + 30} l 0 -12 l 4 -3 M ${fx + 52} ${by + 22} l -4 2 M ${fx + 52} ${by + 15} a 2.6 2.6 0 1 0 0.1 0`} />
              </g>
            )}
          </g>
        )}

        {domain === '统率' && variant === 1 && (
          <g stroke={ink} fill="none" strokeLinecap="round">
            {/* 水田阡陌：几道田埂由近及远收窄，地头一束稻 */}
            <path d={`M ${fx - 62} ${by + 30} q 16 -8 32 0 q 16 8 32 0 q 16 -8 32 0`} strokeWidth="1.2" opacity="0.42" />
            <path d={`M ${fx - 54} ${by + 21} q 14 -6 28 0 q 14 6 28 0`} strokeWidth="1.1" opacity="0.34" />
            <path
              d={`M ${fx - 58} ${by + 30} l 10 -13 M ${fx - 30} ${by + 30} l 6 -13 M ${fx + 2} ${by + 30} l -2 -13 M ${fx + 34} ${by + 30} l -8 -13`}
              strokeWidth="1"
              opacity="0.28"
            />
            <path d={`M ${fx + 44} ${by + 30} q 2 -20 -1 -30`} strokeWidth="1.7" opacity="0.6" />
            <path
              d={`M ${fx + 43} ${by + 6} q 7 4 9 12 M ${fx + 43} ${by + 6} q 2 7 1 13 M ${fx + 43} ${by + 6} q -6 5 -8 12`}
              strokeWidth="1.3"
              opacity="0.48"
            />
            <path d={`M ${fx - 42} ${by + 6} q 3 -13 9 -13 q 6 0 8 13`} strokeWidth="1.2" opacity="0.26" />
          </g>
        )}

        {domain === '统率' && variant === 0 && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            <path d={`M ${fx - 21} ${by + 28} L ${fx - 23} ${by - 12} L ${fx + 23} ${by - 12} L ${fx + 21} ${by + 28} Z`} fill={ink} opacity="0.3" />
            <path d={`M ${fx - 36} ${by - 11} L ${fx - 17} ${by - 34} L ${fx + 17} ${by - 34} L ${fx + 36} ${by - 11} Z`} fill={ink} opacity="0.3" />
            <path d={`M ${fx - 19} ${by - 34} l 38 0`} strokeWidth="1.8" opacity="0.5" />
            <path d={`M ${fx - 34} ${by - 12} l 68 0`} strokeWidth="2" opacity="0.5" />
            <path d={`M ${fx - 7} ${by + 28} L ${fx - 7} ${by + 2} L ${fx + 7} ${by + 2} L ${fx + 7} ${by + 28}`} strokeWidth="1.6" opacity="0.46" />
            <path d={`M ${fx - 22} ${by + 4} l 44 0 M ${fx - 22} ${by + 16} l 44 0`} strokeWidth="1.4" opacity="0.34" />
            <path d={`M ${fx + 44} ${by + 30} q 3 -20 -2 -32`} strokeWidth="1.6" opacity="0.5" />
            <path
              d={`M ${fx + 42} ${by - 2} q 8 5 10 14 M ${fx + 42} ${by - 2} q 3 8 2 15 M ${fx + 42} ${by - 2} q -6 6 -8 14`}
              strokeWidth="1.5"
              opacity="0.46"
            />
            {/* 副件：仓前一畦水田 —— 横竖几笔，是阡陌 */}
            {d > 0.5 && (
              <g opacity="0.4" strokeWidth="1.1">
                <path d={`M ${fx - 78} ${by + 34} q 14 -5 28 0 q 14 5 28 0`} />
                <path d={`M ${fx - 70} ${by + 40} l 0 -7 M ${fx - 58} ${by + 41} l 0 -8 M ${fx - 46} ${by + 40} l 0 -7 M ${fx - 34} ${by + 38} l 0 -6`} />
              </g>
            )}
          </g>
        )}

        {domain === '智力' && variant === 1 && (
          <g stroke={ink} fill="none" strokeLinecap="round">
            {/* 书案：一卷摊开的书、一方砚、一支搁着的笔 */}
            <path d={`M ${fx - 48} ${by + 16} q 16 -13 32 0 q 16 -13 32 0`} strokeWidth="1.9" opacity="0.68" />
            <path d={`M ${fx - 48} ${by + 13} l 0 -6 M ${fx + 16} ${by + 13} l 0 -6`} strokeWidth="2.4" opacity="0.6" />
            <path
              d={`M ${fx - 40} ${by + 15} l 0 -5 M ${fx - 30} ${by + 11} l 0 -4 M ${fx - 20} ${by + 11} l 0 -4 M ${fx - 10} ${by + 14} l 0 -5`}
              strokeWidth="0.9"
              opacity="0.4"
            />
            <path d={`M ${fx + 8} ${by + 28} l 26 0 l 0 -7 l -26 0 Z`} fill={ink} opacity="0.2" strokeWidth="1.4" />
            <path d={`M ${fx + 13} ${by + 24} q 8 -3 16 0`} strokeWidth="1" opacity="0.45" />
            <path d={`M ${fx + 42} ${by + 28} l 0 -11 M ${fx + 42} ${by + 17} l -4 -5 M ${fx + 42} ${by + 17} l 4 -5`} strokeWidth="1.5" opacity="0.6" />
          </g>
        )}

        {domain === '智力' && variant === 0 && (
          <g stroke={ink} fill="none" strokeLinecap="round" filter={simple ? undefined : `url(#${uid}-bleed)`}>
            <path d={`M ${fx + 26} ${by + 34} q -3 -46 2 -74`} strokeWidth="3" opacity="0.69" />
            <path
              d={`M ${fx + 26} ${by + 10} l 3 0 M ${fx + 25} ${by - 12} l 3 0 M ${fx + 26} ${by - 34} l 3 0`}
              strokeWidth="2.2"
              opacity="0.78"
            />
            <path d={`M ${fx + 44} ${by + 34} q 4 -34 0 -50`} strokeWidth="2.2" opacity="0.5" />
            <path d={bambooLeaves(fx + 28, by - 40, r, 1)} fill={ink} opacity="0.69" stroke="none" />
            <path d={bambooLeaves(fx + 44, by - 10, r, 0.8)} fill={ink} opacity="0.57" stroke="none" />
            <path d={`M ${fx - 30} ${by + 34} q -4 -14 4 -20 q 6 -8 14 -4 q 8 -2 10 8 q 4 8 -2 16 Z`} fill={ink} opacity="0.5" />
            <path d={`M ${fx - 62} ${by + 26} q 14 -8 26 0 q 12 -8 26 0`} strokeWidth="1.5" opacity="0.77" />
            <path d={`M ${fx - 36} ${by + 26} l 0 8 M ${fx - 52} ${by + 34} l 30 0`} strokeWidth="1.1" opacity="0.54" />
            {/* 副件：一方砚台压着半张纸 */}
            {d > 0.45 && (
              <g opacity="0.5" strokeWidth="1.2">
                <path d={`M ${fx - 76} ${by + 34} l 16 0 l 0 -5 l -16 0 Z`} fill={ink} stroke="none" />
                <path d={`M ${fx - 72} ${by + 28} l 0 -12 l 9 0`} />
              </g>
            )}
          </g>
        )}
      </g>

      {/* 题款：角上一行竖排小字，画才有主 */}
      <text
        x={titleLeft ? 18 : 184}
        y={titleLeft ? 46 : 50}
        fill={ink}
        opacity="0.46"
        fontSize="8"
        letterSpacing="1.4"
        textAnchor={titleLeft ? 'start' : 'end'}
        style={{ writingMode: 'vertical-rl' }}
        fontFamily="var(--font-display), serif"
      >
        {title}
      </text>

      {/* 珍 / 绝 牌角上盖一方小印，替掉那句多余的说明 */}
      {rarity !== 'common' && (
        <g opacity={rarity === 'epic' ? 0.72 : 0.55}>
          <rect
            x={titleLeft ? 174 : 14}
            y={94}
            width="12"
            height="12"
            rx="0.6"
            fill={rarity === 'epic' ? 'oklch(0.52 0.15 32)' : 'oklch(0.6 0.09 70)'}
          />
          <text
            x={titleLeft ? 180 : 20}
            y={102.6}
            fontSize="8"
            fill="oklch(0.97 0.01 84)"
            textAnchor="middle"
            fontFamily="var(--font-display), serif"
          >
            {rarity === 'epic' ? '绝' : '珍'}
          </text>
        </g>
      )}

      {/* 几粒飞白，让画面不那么空 */}
      <g fill={ink} opacity="0.24">
        <circle cx={20 + a * 30} cy={26 + b * 14} r="0.9" />
        <circle cx={150 + b * 26} cy={20 + a * 12} r="0.7" />
        <circle cx={92 + a * 40} cy={38 + b * 8} r="0.6" />
      </g>

      {/* 纸纹：最后压一层颗粒，把画和纸缝在一起 */}
      <rect width="200" height="112" filter={`url(#${uid}-grain)`} opacity={simple ? 0.08 : 0.13} />
      <rect width="200" height="112" fill={`url(#${uid}-cap)`} />
      <rect width="200" height="112" fill={`url(#${uid}-tone)`} />
    </svg>
  )
}
/** 卡背：一卷未展开的史料。云纹压暗底，四角有回纹 */
export function CardBackArt() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id={`${uid}-cb`} cx="50%" cy="34%" r="76%">
            <stop offset="0%" stopColor="oklch(0.42 0.06 44)" />
            <stop offset="58%" stopColor="oklch(0.25 0.032 42)" />
            <stop offset="100%" stopColor="oklch(0.16 0.02 40)" />
          </radialGradient>
          <linearGradient id={`${uid}-cl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.76 0.09 78)" stopOpacity="0" />
            <stop offset="45%" stopColor="oklch(0.76 0.09 78)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="oklch(0.76 0.09 78)" stopOpacity="0" />
          </linearGradient>
          <filter id={`${uid}-cg`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="3" seed="7" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.5" />
            </feComponentTransfer>
          </filter>
        </defs>

        <rect width="200" height="280" fill={`url(#${uid}-cb)`} />

        {/* 云纹：两道起伏的弧，像织锦上的暗花 */}
        <g stroke="oklch(0.76 0.09 78)" fill="none" opacity="0.13">
          <path d="M -10 46 q 24 -16 48 0 q 24 16 48 0 q 24 -16 48 0 q 24 16 48 0" strokeWidth="1.1" />
          <path d="M -10 58 q 24 -16 48 0 q 24 16 48 0 q 24 -16 48 0 q 24 16 48 0" strokeWidth="0.7" />
          <path d="M -10 226 q 24 -16 48 0 q 24 16 48 0 q 24 -16 48 0 q 24 16 48 0" strokeWidth="1.1" />
        </g>

        {/* 山影两层 */}
        <path
          d="M -10 198 q 34 -22 66 -6 q 30 15 60 -8 q 30 -22 94 6 L 210 280 L -10 280 Z"
          fill="oklch(0.13 0.02 40)"
          opacity="0.55"
        />
        <path
          d="M -10 230 q 40 -16 74 2 q 34 18 66 -4 q 28 -18 80 6 L 210 280 L -10 280 Z"
          fill="oklch(0.1 0.02 40)"
          opacity="0.7"
        />

        {/* 四角回纹 */}
        <g stroke="oklch(0.76 0.09 78)" fill="none" opacity="0.26" strokeWidth="1.1">
          <path d="M 16 34 l 0 -12 l 14 0 M 16 26 l 0 -4 l 6 0" />
          <path d="M 184 34 l 0 -12 l -14 0 M 184 26 l 0 -4 l -6 0" />
          <path d="M 16 246 l 0 12 l 14 0" />
          <path d="M 184 246 l 0 12 l -14 0" />
        </g>

        {/* 中缝一道金线，像卷轴的轴 */}
        <rect x="99.4" y="30" width="1.2" height="220" fill={`url(#${uid}-cl)`} />

        <rect width="200" height="280" filter={`url(#${uid}-cg)`} opacity="0.12" />
      </svg>
    </span>
  )
}

'use client'

import { useId } from 'react'

/** 心魔型对手没有画像：一团墨，一个名号 */
export function InkFace({
  name,
  showName = true,
  dense = false,
}: {
  name: string
  showName?: boolean
  /** 画框小的时候收字号 —— 六个字竖排放不下就折成两列，看着像乱码 */
  dense?: boolean
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <div className="relative grid size-full place-items-center overflow-hidden">
      <svg viewBox="0 0 200 220" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-blot`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="oklch(0.1 0.02 40)" stopOpacity="0.95" />
            <stop offset="62%" stopColor="oklch(0.16 0.03 42)" stopOpacity="0.7" />
            <stop offset="100%" stopColor="oklch(0.18 0.03 42)" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-rough`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.04" numOctaves="4" seed="11" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <ellipse cx="104" cy="108" rx="86" ry="96" fill={`url(#${uid}-blot)`} filter={`url(#${uid}-rough)`} />
        <ellipse cx="70" cy="66" rx="14" ry="20" fill="oklch(0.22 0.02 42)" opacity="0.5" />
        <ellipse cx="136" cy="150" rx="18" ry="12" fill="oklch(0.22 0.02 42)" opacity="0.4" />
      </svg>
      {showName && (
        <span
          className={`animate-ink-bloom relative font-display leading-none tracking-[0.1em] whitespace-nowrap text-paper/75 [writing-mode:vertical-rl] [text-shadow:0_0_30px_oklch(0.1_0_0/0.9)] ${
            dense ? 'text-[26px]' : 'text-[56px]'
          }`}
        >
          {name}
        </span>
      )}
    </div>
  )
}

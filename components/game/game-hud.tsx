'use client'

import Image from 'next/image'
import { ArrowLeft, ChevronRight, HelpCircle, Layers, Save, Settings } from 'lucide-react'
import { resourcesMeta, type Character, type ResourceState } from '@/lib/game-data'

type GameHudProps = {
  character: Character
  eventIndex: number
  total: number
  resources: ResourceState
  onBack: () => void
  onSave: () => void
  onSettings: () => void
  onCodex?: () => void
  /** 玩法说明 —— 牌桌右上角那个问号 */
  onHelp?: () => void
  /** 人物志：六维、身外之物、名臣都收在那里，牌桌不再摊着 */
  onSheet?: () => void
  /** 牌桌上四维改由护甲条承载，顶栏不再重复一遍 */
  hideResources?: boolean
}

export function GameHud({
  character,
  eventIndex,
  total,
  resources,
  onBack,
  onSave,
  onSettings,
  onCodex,
  onHelp,
  onSheet,
  hideResources,
}: GameHudProps) {
  const card = (
    <>
      <span className="relative size-9 shrink-0 overflow-hidden rounded-sm ring-1 ring-gold/60">
        {character.portrait ? (
          <Image src={character.portrait} alt="" fill sizes="36px" className="object-cover object-top" />
        ) : (
          <span className="flex size-full items-center justify-center bg-ink font-display text-lg text-paper/70">
            {character.seal}
          </span>
        )}
      </span>
      <div className="min-w-0 text-left">
        <p className="truncate font-display text-lg leading-tight text-paper">{character.name}</p>
        <p className="truncate text-[11px] tracking-widest text-paper/50">
          {character.className} · 第 {eventIndex + 1} / {total} 则
        </p>
      </div>
    </>
  )

  return (
    <header className="relative z-20 bg-[linear-gradient(to_bottom,oklch(0.12_0.01_50/0.86)_0%,oklch(0.12_0.01_50/0.55)_55%,transparent_100%)] pb-6">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 pt-3 sm:gap-4 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="group flex h-9 shrink-0 items-center gap-1.5 rounded-sm border border-gold/30 bg-ink/40 px-2.5 text-sm text-paper/80 backdrop-blur-sm transition-colors hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          <span className="hidden tracking-widest sm:inline">返回</span>
        </button>

        {onSheet ? (
          <button
            type="button"
            onClick={onSheet}
            aria-label={`人物志 · ${character.name}`}
            className="group flex min-w-0 items-center gap-2.5 rounded-sm px-1 py-0.5 text-left transition-colors hover:bg-paper/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {card}
            <span className="hidden shrink-0 items-center gap-0.5 text-[10px] tracking-[0.16em] text-paper/30 transition-colors group-hover:text-gold/70 sm:flex">
              人物志
              <ChevronRight className="size-3" aria-hidden="true" />
            </span>
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-2.5">{card}</div>
        )}

        {!hideResources && (
          <ul aria-label="六维才具" className="mx-auto hidden items-center gap-1 lg:flex">
            {resourcesMeta.map((r) => (
              <ResourceChip key={r.key} label={r.label} value={resources[r.key]} />
            ))}
          </ul>
        )}

        <nav aria-label="游戏功能" className="ml-auto flex items-center gap-1.5">
          {onHelp && (
            <HudButton label="玩法" onClick={onHelp}>
              <HelpCircle className="size-4" aria-hidden="true" />
            </HudButton>
          )}
          {onCodex && (
            <HudButton label="牌库" onClick={onCodex}>
              <Layers className="size-4" aria-hidden="true" />
            </HudButton>
          )}
          <HudButton label="存档" onClick={onSave}>
            <Save className="size-4" aria-hidden="true" />
          </HudButton>
          <HudButton label="设置" onClick={onSettings}>
            <Settings className="size-4" aria-hidden="true" />
          </HudButton>
        </nav>
      </div>

      {!hideResources && (
        <ul
          aria-label="六维才具（移动端）"
          className="mx-auto mt-2 flex max-w-6xl items-center justify-between px-4 lg:hidden"
        >
          {resourcesMeta.map((r) => (
            <ResourceChip key={r.key} label={r.label} value={resources[r.key]} compact />
          ))}
        </ul>
      )}
    </header>
  )
}

function ResourceChip({
  label,
  value,
  compact,
}: {
  label: string
  value: number
  compact?: boolean
}) {
  return (
    <li className="flex items-center gap-2 px-2.5">
      <span className={compact ? 'text-[10px] tracking-[0.15em] text-gold/80' : 'text-[11px] tracking-[0.2em] text-gold/80'}>
        {label}
      </span>
      {!compact && (
        <span className="relative hidden h-1 w-12 overflow-hidden rounded-full bg-paper/15 sm:block">
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-gold/90 transition-[width] duration-700 ease-out"
            style={{ width: `${value}%` }}
          />
        </span>
      )}
      <span
        key={value}
        className="animate-in fade-in slide-in-from-bottom-1 text-sm text-paper tabular-nums duration-300"
      >
        {value}
      </span>
    </li>
  )
}

function HudButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-9 items-center gap-1.5 rounded-sm border border-gold/30 bg-ink/40 px-2.5 text-sm text-paper/80 backdrop-blur-sm transition-colors hover:border-gold hover:bg-gold/15 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      {children}
      <span className="hidden tracking-widest sm:inline">{label}</span>
    </button>
  )
}

'use client'

import { useMemo, useState } from 'react'
import { BookOpen, Lock, ScrollText, Sparkles, X } from 'lucide-react'
import { CardFace } from './card-face'
import {
  BASIC_CARD_IDS,
  cardInfoText,
  gradeTone,
  kindName,
  playCards,
  rarityLabel,
  rarityTone,
  type MemoryCard,
  type PlayCard,
} from '@/lib/cards'
import { findCharacter } from '@/lib/game-data'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/audio'

type Tab = 'cards' | 'memories'

/** 一句话说清这一手落多少 —— 只报数，不复述规矩（规矩上面已经写过了） */
function payloadOf(card: PlayCard) {
  if ((card.damage ?? 0) > 0) return `伤害 ${card.damage}`
  if ((card.heal ?? 0) > 0) return `${card.kind === 'dodge' ? '化解一击 · 回气' : '回气'} +${card.heal}`
  return card.kind === 'dodge' ? '化解一击' : '改写规矩'
}

export function CardCodex({
  open,
  collection,
  memories,
  hints,
  sound,
  onClose,
  onVerse,
}: {
  open: boolean
  collection: string[]
  memories: MemoryCard[]
  /** 未收录的牌：还差什么 */
  hints?: Record<string, string>
  sound: { muted: boolean; volume: number }
  onClose: () => void
  /** 背诗：点开一张诗牌，接上下一句 */
  onVerse?: (cardId: string) => void
}) {
  const [tab, setTab] = useState<Tab>('cards')
  const [active, setActive] = useState<PlayCard | null>(null)
  const owned = useMemo(
    () => new Set([...collection, ...BASIC_CARD_IDS]),
    [collection],
  )
  const ownedCount = playCards.filter((c) => owned.has(c.id)).length

  if (!open) return null

  /* 通用牌分朝立卷 —— 制度牌不能跨代混看，否则图鉴里会显得汉唐宋不分 */
  const dynastyTitles: { id: string; label: string }[] = [
    { id: 'han', label: '汉制 · 通用' },
    { id: 'tang', label: '唐制 · 通用' },
    { id: 'song', label: '宋制 · 通用' },
    { id: 'all', label: '通代' },
  ]

  const groups: { label: string; items: PlayCard[] }[] = [
    {
      label: '特殊牌 · 改写规矩的那几张',
      items: playCards.filter((c) => c.kind === 'special'),
    },
    ...dynastyTitles
      .map((d) => ({
        label: d.label,
        items: playCards.filter(
          (c) => !c.characterId && c.kind !== 'special' && (c.dynasty ?? 'all') === d.id,
        ),
      }))
      .filter((g) => g.items.length > 0),
    ...Array.from(new Set(playCards.filter((c) => c.characterId).map((c) => c.characterId!))).map((id) => ({
      label: characterNameOf(id),
      items: playCards.filter((c) => c.characterId === id),
    })),
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="牌库"
      className="fixed inset-0 z-50 flex bg-ink/85 backdrop-blur-sm sm:p-5"
    >
      <div className="relative mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden border border-gold/40 bg-[oklch(0.16_0.012_50)] shadow-2xl sm:rounded-sm">
        <header className="flex shrink-0 items-center gap-3 border-b border-gold/20 px-4 py-3">
          <span className="flex size-8 items-center justify-center rounded-sm border border-gold/50 text-gold">
            <BookOpen className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl leading-none tracking-[0.2em] text-paper">牌 库</h2>
            <p className="mt-1 text-[10px] tracking-widest text-paper/45">
              基础牌与特殊牌 {ownedCount} / {playCards.length} · 记忆卡 {memories.length}
            </p>
          </div>

          <div role="tablist" aria-label="牌库分类" className="ml-auto flex items-center gap-1 rounded-sm border border-paper/15 p-0.5">
            <TabButton
              active={tab === 'cards'}
              onClick={() => {
                setTab('cards')
                setActive(null)
              }}
            >
              卡牌
            </TabButton>
            <TabButton
              active={tab === 'memories'}
              onClick={() => {
                setTab('memories')
                setActive(null)
              }}
            >
              记忆卡
            </TabButton>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭牌库"
            className="flex size-8 items-center justify-center rounded-sm border border-paper/20 text-paper/60 transition-colors hover:border-gold hover:text-gold"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
          {tab === 'cards' ? (
            <div className="space-y-5">
              {groups.map((group) => (
                <section key={group.label}>
                  <h3 className="flex items-center gap-2 text-[10px] tracking-[0.35em] text-gold/80">
                    <span className="h-px w-4 bg-gold/40" aria-hidden="true" />
                    {group.label}
                    <span className="text-paper/30">
                      {group.items.filter((c) => owned.has(c.id)).length}/{group.items.length}
                    </span>
                  </h3>
                  <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5 lg:grid-cols-6">
                    {group.items.map((card) => {
                      const unlocked = owned.has(card.id)
                      const hint = hints?.[card.id] ?? ''
                      /* 诗牌换一条路：不靠打，靠背 */
                      const singable = !unlocked && !!onVerse && hint.includes('背诗')
                      return (
                        <li key={card.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (unlocked) {
                                playSound('tap', sound)
                                setActive(card)
                                return
                              }
                              if (singable) {
                                playSound('tap', sound)
                                onVerse?.(card.id)
                                return
                              }
                              playSound('loss', sound)
                            }}
                            className={cn(
                              'group relative block aspect-[3/3.45] w-full overflow-hidden rounded-[3px] text-left transition-transform duration-200',
                              unlocked || singable ? 'hover:-translate-y-1' : 'cursor-default',
                            )}
                            aria-label={
                              unlocked ? card.name : singable ? `${card.name}，背诗解锁` : '未收录'
                            }
                          >
                            <CardFace card={card} size="grid" dimmed={!unlocked} />
                            {!unlocked && (
                              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ink/78 px-1 text-center text-paper/75 backdrop-blur-[2px]">
                                <Lock className="size-4 shrink-0" aria-hidden="true" />
                                <span className="text-[9px] tracking-[0.16em] text-gold/75">
                                  {singable ? '背诗解锁' : '未收录'}
                                </span>
                                <span className="line-clamp-3 text-[8.5px] leading-[1.4] text-paper/45">
                                  {hint}
                                </span>
                              </span>
                            )}
                            {unlocked && (
                              <span className="pointer-events-none absolute inset-0 rounded-[3px] ring-0 ring-gold/0 transition-all group-hover:ring-2 group-hover:ring-gold/50" />
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <MemoryGrid memories={memories} />
          )}
        </div>

        {active && (
          <div className="absolute inset-x-0 bottom-0 z-10 border-t border-gold/40 bg-[oklch(0.19_0.015_55)] p-3 shadow-[0_-18px_40px_-20px_rgba(0,0,0,0.9)] sm:p-4">
            <div className="flex items-start gap-3">
              <div className="w-[86px] shrink-0 sm:w-[104px]">
                <div className="aspect-[3/3.45]">
                  <CardFace card={active} size="grid" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-display text-xl leading-none text-paper">{active.name}</h3>
                  <span className={cn('rounded-[2px] border px-1.5 py-0.5 text-[9.5px]', rarityTone[active.rarity], active.rarity === 'epic' ? 'text-rust' : 'text-gold')}>
                    {rarityLabel[active.rarity]}
                  </span>
                  <span className="rounded-[2px] border border-paper/25 px-1.5 py-0.5 text-[9.5px] tracking-widest text-paper/75">
                    {kindName[active.kind]}
                    {active.domain ? ` · ${active.domain}` : ''}
                  </span>
                  <span className="text-[10px] text-paper/40">{active.era}</span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-paper/75">{cardInfoText(active)}</p>
                <p className="mt-1.5 flex gap-1.5 text-[11px] leading-relaxed text-gold/85">
                  <ScrollText className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>{active.lore}</span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-paper/45">
                  <span className="text-[oklch(0.78_0.09_240)]">心力 {active.cost}</span>
                  <span aria-hidden="true">·</span>
                  <span>{payloadOf(active)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{active.era}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="收起卡牌详情"
                className="flex size-7 shrink-0 items-center justify-center rounded-sm border border-paper/20 text-paper/50 hover:border-gold hover:text-gold"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'rounded-[2px] px-2.5 py-1 text-[11px] tracking-widest transition-colors',
        active ? 'bg-gold text-ink' : 'text-paper/60 hover:text-gold',
      )}
    >
      {children}
    </button>
  )
}

function MemoryGrid({ memories }: { memories: MemoryCard[] }) {
  if (memories.length === 0) {
    return (
      <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
        <Sparkles className="size-7 text-gold/50" aria-hidden="true" />
        <p className="text-sm text-paper/60">还没有记忆卡</p>
        <p className="max-w-xs text-[11px] leading-relaxed text-paper/35">
          每完成一则事件，系统会把「你的选择」与「真实历史」并排做成一张记忆卡，收进这里。
        </p>
      </div>
    )
  }

  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {memories.map((memory) => (
        <li key={memory.id} className="paper-texture relative overflow-hidden rounded-sm border-2 border-gold/60 p-3.5 text-ink shadow-[0_10px_24px_-16px_rgba(0,0,0,0.8)]">
          <span aria-hidden="true" className="absolute inset-[3px] rounded-[2px] border border-ink/10" />
          <div className="relative flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] tracking-[0.2em] text-ink/55">
                {memory.dynastyName} · {memory.era}
              </p>
              <h3 className="mt-0.5 font-display text-xl leading-tight">{memory.eventName}</h3>
              <p className="text-[10.5px] text-ink/60">
                {memory.characterName} · {memory.isHistorical ? '与史相合' : '与史相异'}
              </p>
            </div>
            <span className={cn('shrink-0 rounded-[2px] border px-1.5 py-0.5 text-[10px] tracking-widest', gradeTone[memory.grade])}>
              {memory.grade}
            </span>
          </div>

          <div className="relative mt-2 grid gap-1.5 text-[11.5px] leading-relaxed">
            <p className="rounded-[2px] border border-ink/12 bg-ink/5 px-2 py-1">
              <span className="text-ink/70">我的选择 · </span>
              {memory.choiceTitle}
            </p>
            <p className="rounded-[2px] border border-primary/25 bg-primary/5 px-2 py-1">
              <span className="text-primary">真实历史 · </span>
              {memory.historyChoice}
            </p>
          </div>

          <div className="relative mt-2 flex items-center gap-2">
            <span className="text-[10px] tracking-widest text-ink/70">掌握度</span>
            <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
              <span
                className={cn(
                  'absolute inset-y-0 left-0 rounded-full',
                  memory.mastery >= 80 ? 'bg-gold' : memory.mastery >= 50 ? 'bg-primary/70' : 'bg-rust/70',
                )}
                style={{ width: `${memory.mastery}%` }}
              />
            </span>
            <span className="font-display text-xs tabular-nums text-ink/70">{memory.mastery}%</span>
          </div>
          <p className="relative mt-1.5 text-[10px] text-ink/60">下次复习：{memory.nextReview}</p>
        </li>
      ))}
    </ul>
  )
}

function characterNameOf(id: string) {
  const character = findCharacter(id)
  return character ? `${character.name} · ${character.dynastyId === 'han' ? '汉' : character.dynastyId === 'tang' ? '唐' : '宋'}` : id
}

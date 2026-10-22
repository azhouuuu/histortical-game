'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { MainMenu } from './main-menu'
import { DynastySelect } from './dynasty-select'
import { CharacterSelect } from './character-select'
import { EventSelect } from './event-select'
import { EventIntro } from './event-intro'
import { DecisionVeil } from './decision-veil'
import { GameScreen, type EventResult } from './game-screen'
import { EndingScreen } from './ending-screen'
import { CardCodex } from './card-codex'
import { SettingsDialog } from './settings-dialog'
import { SaveDialog } from './save-dialog'
import {
  charactersOfDynasty,
  defaultSettings,
  dynasties,
  findCharacter,
  findDynasty,
  initialResources,
  initialSaves,
  resourcesMeta,
  type Character,
  type Dynasty,
  type GameEvent,
  type GameSettings,
  type ResourceState,
  type Effects,
  type SaveSlot,
} from '@/lib/game-data'
import { playSound } from '@/lib/audio'
import {
  cardsOfCharacter,
  deckFor,
  starterCardIds,
  type MemoryCard,
} from '@/lib/cards'
import { addEventToRun, emptyRun, judgeEnding, type RunStats } from '@/lib/endings'
import { goalOf } from '@/lib/gate'

type View = 'menu' | 'dynasties' | 'characters' | 'events' | 'game' | 'ending'

const SAVES_KEY = 'lishi-rensheng:saves'
const SETTINGS_KEY = 'lishi-rensheng:settings'
const COLLECTION_KEY = 'lishi-rensheng:cards'
const MEMORY_KEY = 'lishi-rensheng:memories'

function formatDate(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function masteryOf(grade: EventResult['grade'], isHistorical: boolean) {
  if (grade === '上策') return isHistorical ? 95 : 72
  if (grade === '中策') return isHistorical ? 84 : 58
  return isHistorical ? 70 : 42
}

function formatNow() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function GameApp() {
  const [view, setView] = useState<View>('menu')
  const [dynastyId, setDynastyId] = useState('tang')
  const [character, setCharacter] = useState<Character | null>(null)
  const [eventIndex, setEventIndex] = useState(0)
  /** 非空时先播这一则的开场过场，播完再进牌局 */
  const [introFor, setIntroFor] = useState<number | null>(null)
  /** 对白收束之后、「请做出决策」那一层黑幕 */
  const [veil, setVeil] = useState(false)
  const [highlight, setHighlight] = useState<number | null>(null)
  const [resources, setResources] = useState<ResourceState>(initialResources)
  /** 一条人物线上的累计账：出牌表现、施政倾向、史实契合 */
  const [run, setRun] = useState<RunStats>(emptyRun)
  const [completed, setCompleted] = useState<Record<string, number[]>>({})
  const [picks, setPicks] = useState<Record<string, boolean[]>>({})
  const [settings, setSettings] = useState<GameSettings>(defaultSettings)
  const [saves, setSaves] = useState<SaveSlot[]>(initialSaves)
  const [collection, setCollection] = useState<string[]>(starterCardIds)
  const [memories, setMemories] = useState<MemoryCard[]>([])
  const [codexOpen, setCodexOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [saveMode, setSaveMode] = useState<'save' | 'load' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [hydrated, setHydrated] = useState(false)

  /* 存档与设置落到本地，刷新后不丢 */
  useEffect(() => {
    try {
      const rawSaves = localStorage.getItem(SAVES_KEY)
      if (rawSaves) setSaves(JSON.parse(rawSaves) as SaveSlot[])
      const rawSettings = localStorage.getItem(SETTINGS_KEY)
      if (rawSettings) setSettings({ ...defaultSettings, ...(JSON.parse(rawSettings) as GameSettings) })
      const rawCards = localStorage.getItem(COLLECTION_KEY)
      if (rawCards) setCollection(Array.from(new Set([...starterCardIds, ...(JSON.parse(rawCards) as string[])])))
      const rawMemories = localStorage.getItem(MEMORY_KEY)
      if (rawMemories) setMemories(JSON.parse(rawMemories) as MemoryCard[])
    } catch {
      /* 本地存储不可用时保持内存态 */
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(SAVES_KEY, JSON.stringify(saves))
    } catch {
      /* ignore */
    }
  }, [saves, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      /* ignore */
    }
  }, [settings, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(collection))
    } catch {
      /* ignore */
    }
  }, [collection, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memories))
    } catch {
      /* ignore */
    }
  }, [memories, hydrated])

  const sound = { muted: settings.muted, volume: settings.sfxVolume }
  const dynasty: Dynasty = findDynasty(dynastyId) ?? dynasties[1]

  const showToast = (message: string) => {
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2400)
  }

  const accuracyOf = (characterId: string) => {
    const list = picks[characterId] ?? []
    if (list.length === 0) return 0
    return Math.round((list.filter(Boolean).length / list.length) * 100)
  }

  /* 每个朝代的史迹进度：已收录事件 / 全部事件 */
  const dynastyProgress = (id: string) => {
    const roster = charactersOfDynasty(id)
    return roster.reduce(
      (acc, c) => ({
        done: acc.done + (completed[c.id]?.length ?? 0),
        total: acc.total + c.events.length,
      }),
      { done: 0, total: 0 },
    )
  }

  /* ── 择朝 → 择人 → 择事 ── */

  const pickDynasty = (next: Dynasty) => {
    playSound('page', sound)
    setDynastyId(next.id)
    setView('characters')
  }

  const startRun = (next: Character) => {
    playSound('confirm', sound)
    setCharacter(next)
    setDynastyId(next.dynastyId)
    setEventIndex(0)
    setHighlight(null)
    setResources(initialResources)
    setRun(emptyRun())
    setCompleted((prev) => ({ ...prev, [next.id]: prev[next.id] ?? [] }))
    setPicks((prev) => ({ ...prev, [next.id]: prev[next.id] ?? [] }))
    setView('events')
  }

  const openEvent = (index: number) => {
    playSound('page', sound)
    setHighlight(null)
    setEventIndex(index)
    setVeil(false)
    setIntroFor(index)
  }

  const handleLockedEvent = (event: GameEvent) => {
    if (!character) return
    const idx = character.events.findIndex((e) => e.id === event.id)
    const prev = idx > 0 ? character.events[idx - 1].name : ''
    playSound('loss', sound)
    showToast(prev ? `需先完成「${prev}」` : '该事件尚未解锁')
  }

  /* ── 抉择结算 ── */

  const applyEffects = (effects: Effects) => {
    setResources((prev) => {
      const next = { ...prev }
      for (const { key } of resourcesMeta) {
        const delta = effects[key]
        if (delta) next[key] = Math.max(0, Math.min(100, prev[key] + delta))
      }
      return next
    })
  }

  const recordChoice = (isHistorical: boolean) => {
    if (!character) return
    setPicks((prev) => ({ ...prev, [character.id]: [...(prev[character.id] ?? []), isHistorical] }))
  }

  const finishEvent = (result: EventResult) => {
    if (!character) return
    const current = character.events[eventIndex]
    const firstClear = !(completed[character.id] ?? []).includes(eventIndex)

    /* 这一局的账记进人物线：出牌表现、政风、是否合史。
       重玩已收录的事件不再重复计入，免得刷分。 */
    if (firstClear) {
      setRun((prev) =>
        addEventToRun(prev, {
          momentum: result.momentum,
          goal: result.goal,
          domains: result.played.map((c) => c.domain),
          isHistorical: result.choice.isHistorical,
          echoes: result.echoes,
        }),
      )
    }

    setCompleted((prev) => {
      const list = prev[character.id] ?? []
      return list.includes(eventIndex) ? prev : { ...prev, [character.id]: [...list, eventIndex] }
    })

    /* 记忆卡：事件 + 我的选择 + 真实历史 + 掌握度 */
    const mastery = masteryOf(result.grade, result.choice.isHistorical)
    const memory: MemoryCard = {
      id: `${character.id}-${current.id}`,
      eventId: current.id,
      eventName: current.name,
      era: current.era,
      year: current.year,
      characterId: character.id,
      characterName: character.name,
      dynastyName: findDynasty(character.dynastyId)?.fullName ?? '',
      choiceTitle: result.choice.title,
      isHistorical: result.choice.isHistorical,
      historyChoice: current.history.choice,
      historyResult: current.history.result,
      analysis: current.history.analysis,
      grade: result.grade,
      mastery,
      createdAt: formatDate(),
      nextReview: formatDate(mastery >= 80 ? 7 : 3),
    }
    setMemories((prev) => [memory, ...prev.filter((m) => m.id !== memory.id)])

    /* 出牌与评价解锁新的可收录卡牌 */
    const pool = cardsOfCharacter(character.id).filter(
      (c) => c.characterId && !starterCardIds.includes(c.id),
    )
    const unlocked = new Set(collection)
    const gained = pool.filter((c) => !unlocked.has(c.id)).slice(0, 1)
    if (gained.length) setCollection((prev) => [...prev, ...gained.map((c) => c.id)])

    const next = character.events[eventIndex + 1]
    playSound('page', sound)
    const gainedText = gained.length ? ` · 新卡「${gained.map((c) => c.name).join('」「')}」` : ''
    if (next) {
      setHighlight(eventIndex + 1)
      showToast(`记忆卡已收录${gainedText}；解锁「${next.name}」`)
      setView('events')
    } else {
      setHighlight(null)
      showToast(`一条人物线走完${gainedText} · 史评已成`)
      setView('ending')
    }
  }

  const deck = useMemo(
    () => (character ? deckFor(character.id, collection, character.dynastyId) : []),
    [character, collection],
  )

  /* ── 存档 ── */

  const handleSlot = (index: number) => {
    if (saveMode === 'save') {
      if (!character) return
      const current = character.events[eventIndex]
      setSaves((prev) =>
        prev.map((slot, i) =>
          i === index
            ? {
                id: index,
                chapter: `${findDynasty(character.dynastyId)?.fullName ?? ''} · ${character.name}`,
                event: current.name,
                era: current.era,
                playtime: '1 时 12 分',
                savedAt: formatNow(),
                accuracy: accuracyOf(character.id),
                snapshot: {
                  characterId: character.id,
                  eventIndex,
                  resources,
                  completed: completed[character.id] ?? [],
                  picks: picks[character.id] ?? [],
                },
              }
            : slot,
        ),
      )
      setSaveMode(null)
      playSound('confirm', sound)
      showToast('进度已保存')
      return
    }

    const snapshot = saves[index]?.snapshot
    setSaveMode(null)
    playSound('confirm', sound)
    if (!snapshot) {
      showToast('该存档无进度数据，请重新择人入局')
      setView('dynasties')
      return
    }
    const target = findCharacter(snapshot.characterId)
    if (!target) {
      setView('dynasties')
      return
    }
    setCharacter(target)
    setDynastyId(target.dynastyId)
    setHighlight(null)
    setEventIndex(Math.min(snapshot.eventIndex, target.events.length - 1))
    setResources(snapshot.resources)
    setCompleted((prev) => ({ ...prev, [target.id]: snapshot.completed }))
    setPicks((prev) => ({ ...prev, [target.id]: snapshot.picks }))
    setView('events')
    showToast(`已读取：${target.events[snapshot.eventIndex]?.name ?? ''}`)
  }

  return (
    <>
      {view === 'menu' && (
        <MainMenu
          onStart={() => {
            playSound('page', sound)
            setView('dynasties')
          }}
          onLoad={() => setSaveMode('load')}
          onCodex={() => setCodexOpen(true)}
          onSettings={() => setSettingsOpen(true)}
        />
      )}

      {view === 'dynasties' && (
        <DynastySelect
          progress={dynastyProgress}
          onSelect={pickDynasty}
          onLocked={(d) => {
            playSound('loss', sound)
            showToast(`${d.fullName}篇章正在撰写，敬请期待`)
          }}
          onBack={() => {
            playSound('page', sound)
            setView('menu')
          }}
        />
      )}

      {view === 'characters' && (
        <CharacterSelect
          dynasty={dynasty}
          completed={completed}
          onSelect={startRun}
          onDynastyChange={(d) => {
            playSound('page', sound)
            setDynastyId(d.id)
          }}
          onLockedDynasty={(d) => {
            playSound('loss', sound)
            showToast(`${d.fullName}篇章正在撰写，敬请期待`)
          }}
          onBack={() => {
            playSound('page', sound)
            setView('dynasties')
          }}
          onMenu={() => {
            playSound('page', sound)
            setView('menu')
          }}
        />
      )}

      {view === 'events' && character && (
        <EventSelect
          character={character}
          dynasty={dynasty}
          completed={completed[character.id] ?? []}
          highlight={highlight}
          onOpen={openEvent}
          onLocked={handleLockedEvent}
          onBack={() => {
            playSound('page', sound)
            setView('characters')
          }}
          onMenu={() => {
            playSound('page', sound)
            setView('menu')
          }}
          accuracy={accuracyOf(character.id)}
          resources={resources}
          run={run}
          onEnding={() => {
            playSound('page', sound)
            setView('ending')
          }}
        />
      )}

      {introFor !== null && character && (
        <EventIntro
          key={`${character.id}-${introFor}`}
          character={character}
          event={character.events[introFor] ?? character.events[0]}
          eventIndex={introFor}
          total={character.events.length}
          sound={sound}
          onDone={() => {
            setIntroFor(null)
            setView('game')
            /* 牌局先垫在黑幕底下，幕散时直接看到案上的牌 */
            setVeil(true)
          }}
        />
      )}

      {veil && character && (
        <DecisionVeil
          event={character.events[eventIndex] ?? character.events[0]}
          goal={goalOf((character.events[eventIndex] ?? character.events[0]).difficulty)}
          eventIndex={eventIndex}
          sound={sound}
          onDone={() => setVeil(false)}
        />
      )}

      {view === 'game' && character && (
        <GameScreen
          key={`${character.id}-${eventIndex}`}
          character={character}
          eventIndex={eventIndex}
          event={character.events[eventIndex] ?? character.events[0]}
          nextEventName={character.events[eventIndex + 1]?.name}
          resources={resources}
          deck={deck}
          brightness={settings.brightness}
          showHints={settings.historyHints}
          sound={sound}
          onApply={applyEffects}
          onRecord={recordChoice}
          onContinue={finishEvent}
          onBack={() => {
            playSound('page', sound)
            setView('events')
          }}
          onSave={() => setSaveMode('save')}
          onSettings={() => setSettingsOpen(true)}
          onCodex={() => setCodexOpen(true)}
        />
      )}

      {view === 'ending' && character && (
        <EndingScreen
          character={character}
          dynasty={dynasty}
          verdict={judgeEnding(character.id, run, resources)}
          resources={resources}
          run={run}
          sound={sound}
          onReplay={() => {
            playSound('confirm', sound)
            setResources(initialResources)
            setRun(emptyRun())
            setCompleted((prev) => ({ ...prev, [character.id]: [] }))
            setPicks((prev) => ({ ...prev, [character.id]: [] }))
            setEventIndex(0)
            setHighlight(0)
            setView('events')
          }}
          onBack={() => {
            playSound('page', sound)
            setView('events')
          }}
          onMenu={() => {
            playSound('page', sound)
            setView('menu')
          }}
        />
      )}

      <CardCodex
        open={codexOpen}
        collection={collection}
        memories={memories}
        sound={sound}
        onClose={() => setCodexOpen(false)}
      />

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onChange={setSettings}
        inGame={view !== 'menu'}
        onExitToMenu={() => {
          setSettingsOpen(false)
          setView('menu')
          showToast('已返回主界面')
        }}
      />

      <SaveDialog
        open={saveMode !== null}
        onOpenChange={(open) => !open && setSaveMode(null)}
        mode={saveMode ?? 'load'}
        saves={saves}
        onSelect={handleSlot}
      />

      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4 sm:bottom-8"
      >
        {toast && (
          <span className="paper-texture animate-in fade-in slide-in-from-top-2 rounded-sm border border-gold/60 px-5 py-2 text-sm tracking-widest text-ink shadow-xl">
            {toast}
          </span>
        )}
      </div>
    </>
  )
}

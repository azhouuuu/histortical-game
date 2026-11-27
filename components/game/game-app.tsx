'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { MainMenu } from './main-menu'
import { DynastySelect } from './dynasty-select'
import { CharacterSelect } from './character-select'
import { EventSelect } from './event-select'
import { EventIntro } from './event-intro'
import { DecisionVeil } from './decision-veil'
import { ChapterBridge } from './chapter-bridge'
import { RecruitScreen } from './recruit-screen'
import { SingleCombat } from './single-combat'
import { PrologueScreen } from './prologue-screen'
import { GameScreen, type EventResult } from './game-screen'
import { DefeatScreen } from './defeat-screen'
import { EndingScreen } from './ending-screen'
import { CardCodex } from './card-codex'
import { VerseDialog } from './verse-dialog'
import { CharacterSheet } from './character-sheet'
import { SettingsDialog } from './settings-dialog'
import { SaveDialog } from './save-dialog'
import {
  actOf,
  actOrdinal,
  actTally,
  advanceFaculties,
  charactersOfDynasty,
  crossesAct,
  defaultSettings,
  findCharacter,
  findDynasty,
  facultyKeys,
  initialResources,
  initialSaves,
  primaryDynasty,
  resourcesMeta,
  retainers as retainerPool,
  retainersOf,
  type Act,
  type Character,
  type Dynasty,
  type EstateKey,
  type EstateState,
  type GameEvent,
  type GameSettings,
  type Retainer,
  type ResourceKey,
  type ResourceState,
  type Effects,
  type SaveSlot,
  type TangPeriod,
  mainlineOf,
} from '@/lib/game-data'
import { playSound } from '@/lib/audio'
import {
  cardById,
  deckFor,
  playCards,
  type MemoryCard,
} from '@/lib/cards'
import { earnedCards, unlockHint, type UnlockState } from '@/lib/unlock'
import { addEventToRun, emptyRun, judgeEnding, type RunStats } from '@/lib/endings'
import { fallbackOpponent, opponentOf } from '@/lib/opponents'
import { goalOf } from '@/lib/gate'

type View = 'menu' | 'dynasties' | 'characters' | 'events' | 'prologue' | 'game' | 'ending' | 'defeat'

/** 败局：这一则没过去，流程在这里停住 */
type DefeatInfo = {
  eventIndex: number
  hp: number
  maxHp: number
  /** 你剩下的气力：归零即失手 */
  vigor: number
  maxVigor: number
  /** 本局被磨穿的护甲维，按先后顺序 */
  broken: ResourceKey[]
  answered: number
  taken: number
  loss: number
  cards: number
}

const SAVES_KEY = 'lishi-rensheng:saves'
const SETTINGS_KEY = 'lishi-rensheng:settings'
const COLLECTION_KEY = 'lishi-rensheng:cards'
const MEMORY_KEY = 'lishi-rensheng:memories'
/** 第一局教学只做一次 —— 做完就不再打扰 */
const TUTORIAL_KEY = 'lishi-rensheng:tutorial'
/** 背下来的诗 —— 李白那几张牌的钥匙 */
const VERSE_KEY = 'lishi-rensheng:verses'

function formatDate(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function masteryOf(won: boolean) {
  return won ? 92 : 58
}

function formatNow() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function GameApp() {
  const [view, setView] = useState<View>('menu')
  /** 阵前单挑：正在打的是第几则。挂在过场之后、开桌之前 */
  const [skirmishAt, setSkirmishAt] = useState<number | null>(null)
  /** 每则单挑的结果都记账：不能用一个 edge 跨则串味，重挑同一则也不该重打 */
  const [skirmishDone, setSkirmishDone] = useState<Record<string, boolean>>({})
  const [edges, setEdges] = useState<Record<number, number>>({})
  const [dynastyId, setDynastyId] = useState('tang')
  /* 唐分四期：择期 → 择人。只做一朝，就得把「期」摆到台面上 */
  const [period, setPeriod] = useState<TangPeriod>('初唐')
  const [character, setCharacter] = useState<Character | null>(null)
  const [eventIndex, setEventIndex] = useState(0)
  /** 非空时先播这一则的开场过场，播完再进牌局 */
  const [introFor, setIntroFor] = useState<number | null>(null)
  /** 对白收束之后、「请做出决策」那一层黑幕 */
  const [veil, setVeil] = useState(false)
  /** 黑幕开始散的时候才让牌桌露出来 —— 硬切会让敌方画像与手牌一齐涌上来，像卡了一下。
      初值为真：进一则时牌局与开场过场同时挂载，牌桌垫在过场底下透出来是有意的，
      真值/假值只由「请做出决策」那一幕来调。 */
  const [boardReady, setBoardReady] = useState(true)
  /** 一则收录之后、下一则开演之前的接缝 */
  const [bridge, setBridge] = useState<{
    recorded: number
    /** 刚收录的是哪一则 —— 跨幕判定要用 */
    from: number
    previousName: string
    note?: string
    next: { index: number; name: string } | null
  } | null>(null)

  const eventNow = character?.events[eventIndex] ?? null

  const [highlight, setHighlight] = useState<number | null>(null)
  const [resources, setResources] = useState<ResourceState>(initialResources)
  /** 身外之物：帝王有国库与民心，诗人有诗名。没有这一类身份的人就没有这一栏 */
  const [estate, setEstate] = useState<EstateState>({})
  /** 进入当前这一则时的国力 —— 重挑此则要还回去，否则一开局就欠着账 */
  const [entryResources, setEntryResources] = useState<ResourceState>(initialResources)
  /** 重挑同一则时用它换 key，让牌桌重新发牌 */
  const [retryNonce, setRetryNonce] = useState(0)
  const [defeat, setDefeat] = useState<DefeatInfo | null>(null)
  /** 一条人物线上的累计账：出牌表现、施政倾向、史实契合 */
  const [run, setRun] = useState<RunStats>(emptyRun)
  const [completed, setCompleted] = useState<Record<string, number[]>>({})
  const [picks, setPicks] = useState<Record<string, boolean[]>>({})
  const [settings, setSettings] = useState<GameSettings>(defaultSettings)
  const [saves, setSaves] = useState<SaveSlot[]>(initialSaves)
  /* 开局一手空牌 —— 五张基础牌不靠收录，其余要靠打出来 */
  const [collection, setCollection] = useState<string[]>([])
  /** 已背下的诗：对应李白那几张牌 */
  const [verses, setVerses] = useState<string[]>([])
  const [memories, setMemories] = useState<MemoryCard[]>([])
  const [codexOpen, setCodexOpen] = useState(false)
  /** 正在背的那首 —— 对应一张李白的牌 */
  const [verseFor, setVerseFor] = useState<string | null>(null)
  /** 人物志：六维与身外之物从牌桌上撤下来，收到这里 */
  const [sheetOpen, setSheetOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [saveMode, setSaveMode] = useState<'save' | 'load' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [hydrated, setHydrated] = useState(false)
  /** 第一局：走教学模式（三张手牌、每回合一条意图、三步提示） */
  const [tutorial, setTutorial] = useState(false)
  /** 幕间求贤：非空时压过一切，先把人招了再进下一幕 */
  const [recruit, setRecruit] = useState<{
    act: Act
    from: number
    next: { index: number; name: string }
  } | null>(null)
  /** 已入幕的名臣 —— 他们的助益已算进六维，这里只留档给结局页 */
  const [retainers, setRetainers] = useState<Retainer[]>([])

  /* 存档与设置落到本地，刷新后不丢 */
  useEffect(() => {
    try {
      const rawSaves = localStorage.getItem(SAVES_KEY)
      if (rawSaves) setSaves(JSON.parse(rawSaves) as SaveSlot[])
      const rawSettings = localStorage.getItem(SETTINGS_KEY)
      if (rawSettings) setSettings({ ...defaultSettings, ...(JSON.parse(rawSettings) as GameSettings) })
      const rawCards = localStorage.getItem(COLLECTION_KEY)
      if (rawCards) setCollection(Array.from(new Set(JSON.parse(rawCards) as string[])))
      const rawVerses = localStorage.getItem(VERSE_KEY)
      if (rawVerses) setVerses(Array.from(new Set(JSON.parse(rawVerses) as string[])))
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
      localStorage.setItem(VERSE_KEY, JSON.stringify(verses))
    } catch {
      /* ignore */
    }
  }, [verses, hydrated])

  /* 战绩换牌：史实、战功、背诗三路一起算，到手就并进收录。
     这里只做合并 —— 解锁规则全在 lib/unlock.ts。 */
  useEffect(() => {
    if (!hydrated) return
    setCollection((prev) => {
      const merged = earnedCards({ collection: prev, picks, completed, verses })
      return merged.some((id) => !prev.includes(id)) ? merged : prev
    })
  }, [picks, completed, verses, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memories))
    } catch {
      /* ignore */
    }
  }, [memories, hydrated])

  const sound = { muted: settings.muted, volume: settings.sfxVolume }
  const dynasty: Dynasty = findDynasty(dynastyId) ?? primaryDynasty()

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

  const pickDynasty = (next: Dynasty, nextPeriod: TangPeriod) => {
    playSound('page', sound)
    setDynastyId(next.id)
    setPeriod(nextPeriod)
    setView('characters')
  }

  const startRun = (next: Character) => {
    playSound('confirm', sound)
    setCharacter(next)
    setDynastyId(next.dynastyId)
    if (next.period) setPeriod(next.period)
    /* 第一次玩：这一局是教学局。做完一次就不再出现 */
    let firstTime = false
    try {
      firstTime = !localStorage.getItem(TUTORIAL_KEY)
    } catch {
      firstTime = false
    }
    setTutorial(firstTime)
    setEventIndex(0)
    setHighlight(null)
    /* 每个人的起手六维不同：这是他的底子，也是他能走哪几条路的依据 */
    setResources(next.start ?? initialResources)
    setEntryResources(next.start ?? initialResources)
    /* 身外之物同理：天子有国库，诗人只有诗名 */
    setEstate(next.estate ?? {})
    setDefeat(null)
    setRetryNonce((n) => n + 1)
    setRun(emptyRun())
    setRecruit(null)
    setRetainers([])
    setCompleted((prev) => ({ ...prev, [next.id]: prev[next.id] ?? [] }))
    setPicks((prev) => ({ ...prev, [next.id]: prev[next.id] ?? [] }))
    /* 有主线的（目前是李世民）：先看那一夜，再回到十九岁。
       没有主线的角色仍是老样子，直接开演第一则。 */
    if (mainlineOf(next.id)) {
      setIntroFor(null)
      setView('prologue')
      return
    }
    setIntroFor(0)
    setView('game')
  }

  const openEvent = (index: number) => {
    playSound('page', sound)
    setHighlight(null)
    setEventIndex(index)
    setVeil(false)
    setIntroFor(index)
    setEntryResources(resources)
    setDefeat(null)
    setRetryNonce((n) => n + 1)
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
      for (const key of facultyKeys) {
        const delta = effects[key]
        if (delta) next[key] = Math.max(0, Math.min(100, prev[key] + delta))
      }
      return next
    })
    /* 身外之物只动这个人真有的那几项 ——
       一张牌写着「国库 −4」，遇上李白就没有这一栏，跳过，不凭空造一个出来 */
    setEstate((prev) => {
      const keys = Object.keys(prev) as EstateKey[]
      if (keys.length === 0) return prev
      const next = { ...prev }
      let touched = false
      for (const key of keys) {
        const delta = effects[key]
        if (delta) {
          next[key] = Math.max(0, Math.min(100, (prev[key] ?? 0) + delta))
          touched = true
        }
      }
      return touched ? next : prev
    })
  }

  const recordChoice = (isHistorical: boolean) => {
    if (!character) return
    setPicks((prev) => ({ ...prev, [character.id]: [...(prev[character.id] ?? []), isHistorical] }))
  }

  const finishEvent = (result: EventResult) => {
    if (!character) return
    /* 走过一局就算上过课了 —— 下次不再出教学 */
    if (tutorial) {
      try {
        localStorage.setItem(TUTORIAL_KEY, '1')
      } catch {
        /* 存不了也不影响这一局 */
      }
      setTutorial(false)
    }
    const current = character.events[eventIndex] ?? character.events[0]
    const firstClear = !(completed[character.id] ?? []).includes(eventIndex)
    const won = result.phase === 'won'
    /* 失手是死局：这一则不收录、不解锁下一则、不进账，只留一张记着教训的记忆卡 */
    const lost = result.phase === 'lost'

    /* 这一场的账记进人物线：赢没赢、折了多少国力、化解了几条意图。
       重玩已收录的事件不再重复计入，免得刷分。 */
    if (firstClear && !lost) {
      setRun((prev) =>
        addEventToRun(prev, {
          eventId: current.id,
          won,
          loss: result.loss,
          answered: result.answered,
          domains: result.played.map((c) => c.domain),
          echoes: result.echoes,
        }),
      )
    }

    /* 主线的那一份长进：第一次收录时给，重打不再给。
       写在结算里而不是抉择里 —— 抉择是你选了哪条路，这一份是你打完这一仗剩下的东西 */
    const grew =
      firstClear && !lost && current.growth
        ? Object.entries(current.growth).filter(([k]) => facultyKeys.includes(k as never))
        : []
    if (grew.length) {
      setResources((prev) => {
        const next = { ...prev }
        for (const [k, v] of grew) {
          next[k as keyof typeof next] = Math.max(12, Math.min(100, next[k as keyof typeof next] + (v as number)))
        }
        return next
      })
    }

    if (!lost) {
      setCompleted((prev) => {
        const list = prev[character.id] ?? []
        return list.includes(eventIndex) ? prev : { ...prev, [character.id]: [...list, eventIndex] }
      })
    }

    /* 记忆卡：事件 + 我的打法 + 真实历史 + 掌握度。
       输了也收一张 —— 这一张恰恰是最该重看的。 */
    const mastery = lost ? 34 : masteryOf(won)
    const memory: MemoryCard = {
      id: `${character.id}-${current.id}`,
      eventId: current.id,
      eventName: current.name,
      era: current.era,
      year: current.year,
      characterId: character.id,
      characterName: character.name,
      dynastyName: findDynasty(character.dynastyId)?.fullName ?? '',
      choiceTitle: won ? `胜 · ${current.history.choice}` : lost ? '这一则失手' : '僵持未决',
      isHistorical: won,
      historyChoice: current.history.choice,
      historyResult: current.history.result,
      analysis: current.history.analysis,
      grade: won ? '上策' : result.phase === 'drawn' ? '中策' : '下策',
      mastery,
      createdAt: formatDate(),
      nextReview: formatDate(mastery >= 80 ? 7 : 3),
    }
    setMemories((prev) => [memory, ...prev.filter((m) => m.id !== memory.id)])

    /* 失手：流程到此为止，只能重挑此则或回主界面 */
    if (lost) {
      setDefeat({
        eventIndex,
        hp: result.hp,
        maxHp: result.maxHp,
        vigor: result.vigor,
        maxVigor: result.maxVigor,
        broken: result.broken,
        answered: result.answered,
        taken: result.taken,
        loss: result.loss,
        cards: result.played.length,
      })
      playSound('page', sound)
      setView('defeat')
      return
    }

    /* 一局打完，按战绩重算该到手的牌：史实抉择、战功、背诗三路一起算。
       不在这里一张一张发 —— 规则都在 lib/unlock.ts，改规则不用动流程。 */
    const nextCompleted = lost
      ? completed
      : {
          ...completed,
          [character.id]: Array.from(new Set([...(completed[character.id] ?? []), eventIndex])),
        }
    const after = earnedCards({ collection, picks, completed: nextCompleted, verses })
    const gained = after.filter((id) => !collection.includes(id))
    if (gained.length) setCollection(after)

    const next = character.events[eventIndex + 1]
    playSound('page', sound)
    /* 已经录过几则：本则若先前录过就不再累加 */
    const list = completed[character.id] ?? []
    const recorded = list.includes(eventIndex) ? list.length : list.length + 1
    if (next) setHighlight(eventIndex + 1)
    else setHighlight(null)
    /* 不再退回目录页、也不再弹 toast —— 收录的结果交给过场自己说 */
    setBridge({
      recorded,
      from: eventIndex,
      previousName: current.name,
      note: [grew.length
        ? `这一战长了 ${grew
            .map(([k, v]) => `${resourcesMeta.find((m) => m.key === k)?.label ?? k}+${v}`)
            .join('、')}${current.taught ? ` · ${current.taught}` : ''}`
        : undefined,
        gained.length
          ? `新卡已录 ·「${gained.map((id) => cardById(id)?.name ?? '').join('」「')}」`
          : undefined,
      ]
        .filter(Boolean)
        .join('\n') || undefined,
      next: next ? { index: eventIndex + 1, name: next.name } : null,
    })
  }

  const deck = useMemo(
    () => (character ? deckFor(character.id, collection, character.dynastyId) : []),
    [character, collection],
  )

  /* 牌库里每张还没到手的牌，旁边写一句还差什么 */
  const unlockHints = useMemo(() => {
    const state: UnlockState = { collection, picks, completed, verses }
    const map: Record<string, string> = {}
    for (const c of playCards) {
      if (c.basic || collection.includes(c.id)) continue
      map[c.id] = unlockHint(c, state, (id) => findCharacter(id)?.name ?? '')
    }
    return map
  }, [collection, picks, completed, verses])

  /* ── 存档 ── */

  const handleSlot = (index: number) => {
    if (saveMode === 'save') {
      if (!character) return
      const current = character.events[eventIndex] ?? character.events[0]
      if (!current) return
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
                  /* 幕僚现在会在牌桌上生效 —— 不写进存档，读档就白招了 */
                  retainers: retainers.map((r) => r.id),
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
    setEntryResources(snapshot.resources)
    setRetryNonce((n) => n + 1)
    setDefeat(null)
    setCompleted((prev) => ({ ...prev, [target.id]: snapshot.completed }))
    setPicks((prev) => ({ ...prev, [target.id]: snapshot.picks }))
    setRetainers(
      (snapshot.retainers ?? [])
        .map((id) => retainerPool.find((r) => r.id === id))
        .filter((r): r is Retainer => Boolean(r)),
    )
    /* 读档直接回到那一则的案前，中间不插目录页 */
    setIntroFor(null)
    setView('game')
    setVeil(true)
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
          completed={completed}
          onSelect={pickDynasty}
          onBack={() => {
            playSound('page', sound)
            setView('menu')
          }}
        />
      )}

      {view === 'characters' && (
        <CharacterSelect
          dynasty={dynasty}
          period={period}
          completed={completed}
          onSelect={startRun}
          onPeriodChange={(p) => {
            playSound('page', sound)
            setPeriod(p)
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
          retainers={retainers}
          onDone={() => {
            setIntroFor(null)
            setView('game')
            /* 阵前单挑排在这里：他说要单挑，你没有拒绝的余地。
               打完才开桌 —— 先手得在发牌之前定下来，不然那八点气力是空的 */
            const key = `${character.id}:${introFor}`
            if (character.events[introFor ?? 0]?.duelist && !skirmishDone[key]) {
              setSkirmishAt(introFor)
              return
            }
            /* 牌局先垫在黑幕底下，幕散时直接看到案上的牌 */
            setBoardReady(false)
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
          onReveal={() => setBoardReady(true)}
          onDone={() => setVeil(false)}
        />
      )}

      {bridge && character && (
        <ChapterBridge
          total={character.events.length}
          recorded={bridge.recorded}
          previousName={bridge.previousName}
          note={bridge.note}
          next={bridge.next}
          characterName={character.name}
          crossing={(() => {
            if (!bridge.next) return undefined
            const to = bridge.next.index
            if (!crossesAct(character, bridge.from, to)) return undefined
            const fromEvent = character.events[bridge.from]
            const toEvent = character.events[to]
            return {
              title: character.acts?.[actOf(toEvent, to) - 1] ?? '',
              years: Math.max(0, toEvent.year - fromEvent.year),
              age: toEvent.age,
              fromAge: fromEvent.age,
            }
          })()}
          sound={sound}
          onDone={() => {
            const pending = bridge
            setBridge(null)
            if (!pending.next) {
              setView('ending')
              return
            }
            const to = pending.next.index
            const fromAct = actOf(character.events[pending.from], pending.from)
            /* 跨幕：先按年岁校准六维，再求贤。
               顺序不能反 —— 刚打完一局必然是残血，用过幕前的数值去判门槛，
               等于「上一仗打得差，这一朝就没人肯来」，那不是史实，是 bug。 */
            if (
              crossesAct(character, pending.from, to) &&
              retainersOf(character.id, fromAct).length > 0
            ) {
              const nextAge = character.events[to].age ?? 30
              const carried = advanceFaculties(
                resources,
                character.start ?? initialResources,
                nextAge,
              )
              setResources(carried)
              setEntryResources(carried)
              setRecruit({ act: fromAct, from: pending.from, next: pending.next })
              return
            }
            setEventIndex(to)
            setIntroFor(to)
            setView('game')
            /* 下一则的「开局国力」就是此刻的国力 —— 战败重挑要还到这里 */
            setEntryResources(resources)
            setRetryNonce((n) => n + 1)
          }}
        />
      )}

      {recruit && character && (
        <RecruitScreen
          character={character}
          act={recruit.act}
          nextAct={(recruit.act + 1) as Act}
          nextActTitle={
            recruit.act === 1
              ? (character.acts?.[1] ?? '')
              : recruit.act === 2
                ? (character.acts?.[2] ?? '')
                : '下一幕'
          }
          faculties={resources}
          after={`${actOrdinal[recruit.act]} · ${character.acts?.[recruit.act - 1] ?? ''} · ${character.events[recruit.from ?? 0]?.year ?? ''}`}
          sound={sound}
          onDone={(fac, joined) => {
            const to = recruit.next.index
            const nextAge = character.events[to].age ?? 30
            /* 六维在过幕那一刻已经按年岁校准过了，这里只叠幕府助益 ——
               求贤那一关不再扣六维：输的代价是这个人，不是你的身子 */
            const nextFac = { ...fac }
            for (const r of joined) {
              if (!r.effect) continue
              for (const key of facultyKeys) {
                const delta = r.effect[key]
                if (delta) nextFac[key] = Math.max(12, Math.min(100, nextFac[key] + delta))
              }
            }
            setResources(nextFac)
            setEntryResources(nextFac)
            /* 幕府是累加的：第二幕招来的人不能把第一幕的人挤掉 ——
               原来这里直接 set 成本幕的人，房玄龄会在玄武门之前消失 */
            setRetainers((prev) => {
              const seen = new Set(prev.map((r) => r.id))
              return [...prev, ...joined.filter((r) => !seen.has(r.id))]
            })
            setRecruit(null)
            setEventIndex(to)
            setIntroFor(to)
            setView('game')
            setRetryNonce((n) => n + 1)
            if (joined.length) {
              showToast(
                `幕府新入 · ${joined.map((r) => r.name).join('、')}｜你 ${nextAge} 岁`,
              )
            }
          }}
        />
      )}

      {view === 'prologue' && character && (
        <PrologueScreen
          character={character}
          sound={sound}
          onDone={() => {
            setIntroFor(0)
            setView('game')
          }}
        />
      )}

      {view === 'game' && character && (
        <GameScreen
          key={`${character.id}-${eventIndex}-${retryNonce}-${edges[eventIndex] ?? 0}`}
          character={character}
          eventIndex={eventIndex}
          event={character.events[eventIndex] ?? character.events[0]}
          nextEventName={character.events[eventIndex + 1]?.name}
          resources={resources}
          deck={deck}
          opponent={
            opponentOf((character.events[eventIndex] ?? character.events[0]).id) ?? fallbackOpponent
          }
          brightness={settings.brightness}
          showHints={settings.historyHints}
          sound={sound}
          tutorial={tutorial}
          revealed={boardReady}
          onRecord={recordChoice}
          onContinue={finishEvent}
          onBack={() => {
            playSound('page', sound)
            /* 过场是垫在目录之上的浮层：不清掉它，退回目录还是这一段字幕 */
            setIntroFor(null)
            setView('events')
          }}
          onSave={() => setSaveMode('save')}
          onSettings={() => setSettingsOpen(true)}
          onCodex={() => setCodexOpen(true)}
          onSheet={() => setSheetOpen(true)}
          retainers={retainers}
          edge={edges[eventIndex] ?? 0}
        />
      )}

      {/* 阵前单挑：只在那两处出现。赢一槊，他开局少八点气力；输了，你自己少 */}
      {view === 'game' && character && skirmishAt !== null && eventNow?.duelist && (
        <SingleCombat
          name={eventNow.duelist.name}
          line={eventNow.duelist.line}
          myWu={resources.wu}
          foeWu={eventNow.duelist.wu}
          sound={sound}
          onDone={(won) => {
            setSkirmishDone((prev) => ({ ...prev, [`${character.id}:${skirmishAt}`]: true }))
            setEdges((prev) => ({ ...prev, [skirmishAt]: won ? 8 : -8 }))
            setSkirmishAt(null)
            setBoardReady(false)
            setVeil(true)
          }}
        />
      )}

      {view === 'ending' && character && (
        <EndingScreen
          character={character}
          dynasty={dynasty}
          verdict={judgeEnding(character.id, run, resources, character.start ?? initialResources)}
          resources={resources}
          run={run}
          sound={sound}
          onReplay={() => {
            playSound('confirm', sound)
            setResources(character.start ?? initialResources)
            setRun(emptyRun())
            setCompleted((prev) => ({ ...prev, [character.id]: [] }))
            setPicks((prev) => ({ ...prev, [character.id]: [] }))
            /* 重走一遍：单挑要重打，上一趟的先手也不该跟着过来 */
            setSkirmishDone({})
            setEdges({})
            setEventIndex(0)
            setHighlight(null)
            /* 重落一次：从第一则重新开演，不再回目录 */
            setIntroFor(0)
            setView('game')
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

      {view === 'defeat' && character && defeat && (
        <DefeatScreen
          character={character}
          dynasty={dynasty}
          event={character.events[defeat.eventIndex] ?? character.events[0]}
          opponent={opponentOf((character.events[defeat.eventIndex] ?? character.events[0]).id) ?? fallbackOpponent}
          resources={resources}
          tally={defeat}
          hp={defeat.hp}
          maxHp={defeat.maxHp}
          vigor={defeat.vigor}
          maxVigor={defeat.maxVigor}
          broken={defeat.broken}
          sound={sound}
          onRetry={() => {
            playSound('confirm', sound)
            /* 还回这一则开局的国力，再发一次牌 */
            setResources(entryResources)
            setDefeat(null)
            setEventIndex(defeat.eventIndex)
            setRetryNonce((n) => n + 1)
            setView('game')
          }}
          onMenu={() => {
            playSound('page', sound)
            setDefeat(null)
            setView('menu')
          }}
        />
      )}

      {sheetOpen && character && (
        <CharacterSheet
          character={character}
          resources={resources}
          estate={estate}
          retainers={retainers}
          act={actOf(character.events[eventIndex] ?? character.events[0], eventIndex)}
          age={(character.events[eventIndex] ?? character.events[0]).age}
          sound={sound}
          onClose={() => setSheetOpen(false)}
        />
      )}

      <CardCodex
        open={codexOpen}
        collection={collection}
        memories={memories}
        hints={unlockHints}
        sound={sound}
        onClose={() => setCodexOpen(false)}
        onVerse={(id) => {
          setCodexOpen(false)
          setVerseFor(id)
        }}
      />

      {verseFor && (
        <VerseDialog
          cardId={verseFor}
          sound={sound}
          onPass={() => {
            setVerses((prev) => (prev.includes(verseFor) ? prev : [...prev, verseFor]))
            setVerseFor(null)
            setCodexOpen(true)
          }}
          onClose={() => {
            setVerseFor(null)
            setCodexOpen(true)
          }}
        />
      )}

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

'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowRight, Check, DoorOpen, Send, X } from 'lucide-react'
import {
  actOrdinal,
  facultyKeys,
  facultiesMeta,
  facultyShort,
  meetsRequire,
  retainersOf,
  type Act,
  type Character,
  type FacultyState,
  type Retainer,
} from '@/lib/game-data'
import { playSound } from '@/lib/audio'
import { boons } from '@/lib/retainer-boon'
import { trialOf } from '@/lib/recruit-trial'
import { RecruitTrial } from './recruit-trial'
import { cn } from '@/lib/utils'

/* ── 求贤 ──
   一幕收场，幕府空出位子。
   谁能来，先看你自己到了什么份上 —— 这是六维除了护甲、成路之外的
   第三重用处，也是最像「人」的一重用：你的才具决定谁肯跟你。

   六维够，一封书信过去，他回信 —— 信里附一道题（遣使）；
   六维不够，只能自己去敲那扇门，同一道题，他出得重些（亲往）。

   题不是牌局。招人这件事最不该用的是打仗那一套：用同一副牌、同一套心力
   去问所有人「凭什么跟你」，等于让所有人回答同一个问题。
   所以四关各考一样东西 —— 读人、算数、口舌、手眼，
   谁考什么，按各人本事分（见 lib/recruit-trial）。 */

type RecruitScreenProps = {
  character: Character
  /** 刚走完的这一幕 */
  act: Act
  nextAct: Act
  /** 下一幕叫什么 */
  nextActTitle: string
  faculties: FacultyState
  /** 第几幕的第几则之后 —— 过场的小字 */
  after: string
  sound: { muted: boolean; volume: number }
  onDone: (faculties: FacultyState, joined: Retainer[]) => void
}

export function RecruitScreen({
  character,
  act,
  nextAct,
  nextActTitle,
  faculties,
  after,
  sound,
  onDone,
}: RecruitScreenProps) {
  const pool = useMemo(
    () => retainersOfAct(character.id, act),
    [character.id, act],
  )

  const [joined, setJoined] = useState<Retainer[]>([])
  const [tried, setTried] = useState<string[]>([])
  /** 正在过的那一关：light 是六维够、他让一步 */
  const [visit, setVisit] = useState<{ retainer: Retainer; light: boolean } | null>(null)
  const [leaving, setLeaving] = useState(false)

  const close = useCallback(() => {
    if (leaving) return
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setLeaving(true)
  }, [leaving, sound.muted, sound.volume])

  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => onDone(faculties, joined), 420)
    return () => clearTimeout(id)
  }, [leaving, onDone, faculties, joined])

  /* 遗才：还空着几个位子 */
  const open = pool.filter((r) => !joined.some((j) => j.id === r.id) && !tried.includes(r.id))

  /* 两条路都进同一关，只在「他出多重的题」上分岔：
     六维够 —— 遣使，他愿意见你，让一步；
     六维不够 —— 亲往，他先看你不起，题就是题的份量。 */
  const visitWith = (retainer: Retainer, light: boolean) => {
    playSound('page', { muted: sound.muted, volume: sound.volume })
    setVisit({ retainer, light })
  }

  const settle = (retainer: Retainer, won: boolean) => {
    setTried((prev) => (prev.includes(retainer.id) ? prev : [...prev, retainer.id]))
    if (won) setJoined((prev) => [...prev, retainer])
    setVisit(null)
  }

  return (
    <main className="fixed inset-0 z-[56] flex flex-col overflow-y-auto bg-ink text-paper">
      <Image
        src="/images/menu-bg.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="pointer-events-none scale-105 object-cover opacity-[0.2] blur-[3px]"
        style={{ objectPosition: 'center 58%' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_76%_60%_at_50%_18%,oklch(0.26_0.02_62/0.55)_0%,oklch(0.1_0.008_50/0.95)_74%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(92deg,oklch(0.9_0.02_80/0.5)_0_1px,transparent_1px_7px)]"
      />

      <div
        className={cn(
          'relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 transition-opacity duration-300 sm:px-6',
          leaving && 'opacity-0',
        )}
      >
        {/* 卷首 */}
        <header className="shrink-0">
          <p className="text-[10px] tracking-[0.5em] text-paper/35">
            {actOrdinal[act]} · 终
          </p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h1 className="font-serif text-[clamp(26px,4vw,38px)] leading-none tracking-[0.28em] text-paper">
              求 贤
            </h1>
            <p className="text-[11px] leading-relaxed text-paper/45">
              {after} —— 幕府空出位子。看才具，也看时候。
            </p>
          </div>
          <div className="mt-3 h-px bg-[linear-gradient(to_right,oklch(0.74_0.09_80/0.55),transparent)]" />
        </header>

        {/* 六维：你自己的份上 */}
        <section aria-label="你的六维" className="mt-3 shrink-0">
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {facultyKeys.map((key) => {
              const meta = facultiesMeta.find((m) => m.key === key)
              const value = faculties[key]
              return (
                <li
                  key={key}
                  className="flex items-center gap-2 rounded-sm border border-paper/10 bg-paper/[0.03] px-2 py-1.5"
                >
                  <span className="font-serif text-[15px] leading-none text-paper/60">
                    {facultyShort[key]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block h-[3px] w-full overflow-hidden rounded-full bg-paper/10">
                      <span
                        className="block h-full rounded-full bg-gold/70"
                        style={{ width: `${value}%` }}
                      />
                    </span>
                  </span>
                  <span className="font-mono text-[12px] leading-none text-paper/75">{value}</span>
                  <span className="sr-only">{meta?.label}</span>
                </li>
              )
            })}
          </ul>
        </section>

        {/* 名臣 */}
        <section
          aria-label="可招之名臣"
          className="mt-4 flex min-h-0 flex-1 flex-col justify-center gap-3"
        >
          {pool.length === 0 ? (
            <p className="w-full py-10 text-center text-[12px] leading-relaxed text-paper/35">
              这一条线上，还没有人站在门外。
            </p>
          ) : (
            <ul className="grid w-full gap-3 md:grid-cols-3">
              {pool.map((retainer) => {
                const isIn = joined.some((j) => j.id === retainer.id)
                const isOut = tried.includes(retainer.id) && !isIn
                const ok = meetsRequire(retainer.require, faculties)
                const trial = trialOf(retainer.id)
                return (
                  <li
                    key={retainer.id}
                    className={cn(
                      'flex min-h-[300px] flex-col rounded-sm border bg-paper/[0.02] p-4 transition-colors',
                      isIn
                        ? 'border-gold/45 bg-gold/[0.05]'
                        : isOut
                          ? 'border-paper/8 opacity-45'
                          : 'border-paper/12',
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* 小像：门里那个人先露半张脸，比一个姓字有分量 */}
                      <span
                        className={cn(
                          'relative block size-14 shrink-0 overflow-hidden rounded-[2px]',
                          isIn ? 'ring-1 ring-gold/60' : 'ring-1 ring-paper/20',
                        )}
                      >
                        {retainer.portrait ? (
                          <Image
                            src={retainer.portrait}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover object-top"
                            style={{ filter: isIn ? 'none' : 'grayscale(0.35) brightness(0.9)' }}
                          />
                        ) : (
                          <span className="flex size-full items-center justify-center bg-ink font-serif text-[19px] leading-none text-paper/60">
                            {retainer.seal}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-serif text-[18px] leading-tight text-paper">
                          {retainer.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-paper/40">
                          {retainer.title}
                        </span>
                      </span>
                    </div>

                    <p className="mt-2 text-[12.5px] leading-[1.8] text-paper/60">
                      {retainer.hesitate}
                    </p>

                    {/* 门槛逐项对照 —— 差多少，明说 */}
                    <ul className="mt-2 space-y-1 border-t border-paper/8 pt-2">
                      {(Object.entries(retainer.require) as [keyof FacultyState, number][]).map(
                        ([key, need]) => {
                          const have = faculties[key]
                          const enough = have >= need
                          return (
                            <li key={key} className="flex items-center gap-1.5 text-[11.5px]">
                              <span
                                className={cn(
                                  'font-serif',
                                  enough ? 'text-paper/60' : 'text-rust/85',
                                )}
                              >
                                {facultyShort[key]}
                              </span>
                              <span className="font-mono text-paper/30">{need}</span>
                              <span className="flex-1 border-b border-dotted border-paper/15" />
                              <span
                                className={cn(
                                  'font-mono',
                                  enough ? 'text-gold/80' : 'text-rust',
                                )}
                              >
                                {have}
                              </span>
                              {enough ? (
                                <Check className="size-3 text-gold/70" />
                              ) : (
                                <X className="size-3 text-rust/80" />
                              )}
                            </li>
                          )
                        },
                      )}
                    </ul>

                    <p className="mt-2 text-[11.5px] leading-[1.7] text-paper/40">
                      入幕：{retainer.boon}
                    </p>
                    {boons[retainer.id] && (
                      <p
                        className="mt-1 flex items-baseline gap-1.5 text-[11.5px] leading-[1.7] text-gold/70"
                        title={boons[retainer.id].detail}
                      >
                        <span className="shrink-0 rounded-[1px] border border-gold/35 px-1 font-serif text-[10px] leading-[15px] tracking-[0.1em]">
                          {boons[retainer.id].name}
                        </span>
                        <span className="text-paper/50">{boons[retainer.id].short}</span>
                      </p>
                    )}

                    <div className="mt-2.5 flex-1" />

                    {isIn ? (
                      <p className="flex items-center gap-1.5 rounded-sm bg-gold/10 px-2 py-1.5 text-[11px] text-gold">
                        <Check className="size-3.5" />
                        已入幕
                      </p>
                    ) : isOut ? (
                      <p className="rounded-sm bg-paper/5 px-2 py-1.5 text-[11px] text-paper/40">
                        未至
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => visitWith(retainer, ok)}
                        aria-label={`${ok ? '遣使相邀' : '亲往求见'} · ${trial.name.replace(/\s/g, '')}一关`}
                        className={cn(
                          'flex items-center justify-center gap-1.5 rounded-sm px-2 py-1.5 text-[11.5px] font-medium transition-colors',
                          ok
                            ? 'bg-gold/85 text-ink hover:bg-gold'
                            : 'border border-rust/45 text-rust hover:bg-rust/10',
                        )}
                      >
                        {ok ? <Send className="size-3.5" /> : <DoorOpen className="size-3.5" />}
                        {ok ? '遣使相邀' : '亲往求见'}
                        <span
                          className={cn(
                            'font-serif text-[10.5px] tracking-[0.06em]',
                            ok ? 'text-ink/50' : 'text-rust/60',
                          )}
                        >
                          {trial.name.replace(/\s/g, '')}
                        </span>
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {/* 这一页的规则只有两句，索性写出来 —— 不然玩家不知道「亲往」是什么 */}
          {pool.length > 0 && (
            <p className="text-[11px] leading-[1.85] text-paper/32">
              名臣肯不肯来，先看你自己到了什么份上。六维够，一封书信他就回信 ——
              信里附一道题；差一维，只能亲自登门，同一道题，他出得重些。
              <span className="text-paper/45">
                　　　题分四样：三才考读人，取筹考算数，三问考口舌，夺槊考手眼 ——
                谁考什么，看各人的本事。
              </span>
            </p>
          )}
        </section>

        {/* 收尾 */}
        <footer className="mt-4 flex shrink-0 items-center justify-between gap-3 border-t border-paper/10 pt-3">
          <p className="text-[11px] leading-[1.7] text-paper/40">
            {joined.length === 0 ? (
              <>
                <span className="text-rust/75">空手过幕：</span>
                下一幕打起来，没有人替你补牌、省心力、抬溃败线 ——
                史书照旧写，只是牌桌上你只有自己。
              </>
            ) : open.length > 0 ? (
              <>
                门外还站着 <span className="text-paper/70">{open.length}</span> 人 —— 也可以不见。
              </>
            ) : (
              '这一夜，门前的灯灭了。'
            )}
          </p>
          <button
            type="button"
            onClick={close}
            className="flex items-center gap-1.5 rounded-sm border border-paper/25 px-3.5 py-2 text-[12px] tracking-[0.14em] text-paper/80 transition-colors hover:border-gold/55 hover:text-gold"
          >
            {actOrdinal[nextAct]} · {nextActTitle}
            <ArrowRight className="size-3.5" />
          </button>
        </footer>
      </div>

      {/* 那一关 —— 输了不扣六维，但这个人这一趟就算走完了 */}
      {visit && (
        <RecruitTrial
          key={visit.retainer.id}
          retainer={visit.retainer}
          character={character}
          light={visit.light}
          sound={sound}
          onQuit={() => setVisit(null)}
          onResult={(won) => settle(visit.retainer, won)}
        />
      )}
    </main>
  )
}

function retainersOfAct(characterId: string, act: Act): Retainer[] {
  return retainersOf(characterId, act)
}

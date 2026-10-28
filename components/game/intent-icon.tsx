'use client'

import { Brain, Flag, Flame, MessageSquare, Shield, Swords, Users, Wheat } from 'lucide-react'
import type { IntentKind, Opponent } from '@/lib/duel'

/** 八类意图各自的图形。读图标比读两个字快 */
export const intentIcon: Record<IntentKind, typeof Swords> = {
  冲阵: Swords,
  压阵: Flag,
  断粮: Wheat,
  进谗: MessageSquare,
  结党: Users,
  煽动: Flame,
  攻心: Brain,
  固守: Shield,
}

/** 他最常用哪一手 —— 对手也有「性情」 */
export function signatureOf(opponent: Opponent): IntentKind {
  const count = new Map<IntentKind, number>()
  for (const intent of opponent.intents) {
    if (intent.kind === '固守') continue
    count.set(intent.kind, (count.get(intent.kind) ?? 0) + 1)
  }
  let best: IntentKind = opponent.intents[0]?.kind ?? '冲阵'
  let max = -1
  for (const [kind, n] of count) {
    if (n > max) {
      max = n
      best = kind
    }
  }
  return best
}

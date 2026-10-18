'use client'

import { BookmarkPlus, Clock } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { SaveSlot } from '@/lib/game-data'

type SaveDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'save' | 'load'
  saves: SaveSlot[]
  onSelect: (index: number) => void
}

export function SaveDialog({ open, onOpenChange, mode, saves, onSelect }: SaveDialogProps) {
  const isSave = mode === 'save'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="paper-texture gap-0 rounded-sm border border-gold/60 p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border/70 px-6 pt-6 pb-4">
          <DialogTitle className="font-display text-3xl font-normal tracking-widest text-ink">
            {isSave ? '存档' : '读取存档'}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {isSave ? '选择一个位置保存当前进度' : '选择存档以继续你的历史人生'}
          </DialogDescription>
        </DialogHeader>

        <ul className="flex max-h-[60dvh] flex-col gap-3 overflow-y-auto px-6 py-5">
          {saves.map((slot, index) => {
            const isAuto = index === 0
            const disabled = (isSave && isAuto) || (!isSave && !slot)
            return (
              <li key={index}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(index)}
                  className={cn(
                    'flex w-full items-stretch gap-4 rounded-sm border bg-paper/60 p-3 text-left transition-colors',
                    disabled
                      ? 'cursor-not-allowed border-border/50 opacity-55'
                      : 'border-border hover:border-primary hover:bg-paper',
                  )}
                >
                  <span className="flex w-10 shrink-0 items-center justify-center rounded-[2px] bg-ink font-display text-lg text-gold [writing-mode:vertical-rl]">
                    {isAuto ? '自动' : `${'壹贰叁肆'[index - 1]}`}
                  </span>

                  {slot ? (
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-base font-semibold text-ink">
                          {slot.event}
                        </span>
                        <span className="shrink-0 text-xs text-primary">
                          准确度 {slot.accuracy}%
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {slot.chapter} · {slot.era}
                      </span>
                      <span className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" aria-hidden="true" />
                          {slot.playtime}
                        </span>
                        <span>{slot.savedAt}</span>
                      </span>
                    </span>
                  ) : (
                    <span className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
                      {isSave && <BookmarkPlus className="size-4" aria-hidden="true" />}
                      {isSave ? '空位 · 点击保存至此' : '空存档位'}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        {isSave && (
          <p className="border-t border-border/70 px-6 py-3 text-xs text-muted-foreground">
            自动存档位由系统维护，不可手动覆盖
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}

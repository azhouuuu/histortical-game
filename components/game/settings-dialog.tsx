'use client'

import { useState } from 'react'
import { LogOut, Monitor, Volume2, ScrollText } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { defaultSettings, type GameSettings } from '@/lib/game-data'

type SettingsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: GameSettings
  onChange: (settings: GameSettings) => void
  inGame?: boolean
  onExitToMenu?: () => void
}

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onChange,
  inGame,
  onExitToMenu,
}: SettingsDialogProps) {
  const [confirmExit, setConfirmExit] = useState(false)
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) =>
    onChange({ ...settings, [key]: value })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setConfirmExit(false)
      }}
    >
      <DialogContent className="paper-texture gap-0 rounded-sm border border-gold/60 p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border/70 px-6 pt-6 pb-4">
          <DialogTitle className="font-display text-3xl font-normal tracking-widest text-ink">
            设置
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {inGame ? '游戏已暂停，调整后即时生效' : '调整画面、声音与游戏偏好'}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="display" className="gap-0">
          <TabsList className="mx-6 mt-4 h-10! w-auto rounded-sm border border-border/70 bg-secondary/60 p-1">
            <SettingsTab value="display" icon={<Monitor />} label="画面" />
            <SettingsTab value="sound" icon={<Volume2 />} label="声音" />
            <SettingsTab value="game" icon={<ScrollText />} label="游戏" />
          </TabsList>

          <TabsContent value="display" className="flex flex-col gap-5 px-6 py-5">
            <Row label="画质">
              <Segmented
                value={settings.quality}
                onChange={(v) => update('quality', v)}
                options={[
                  { value: 'low', label: '流畅' },
                  { value: 'medium', label: '均衡' },
                  { value: 'high', label: '精致' },
                ]}
              />
            </Row>
            <Row label="帧率">
              <Segmented
                value={settings.frameRate}
                onChange={(v) => update('frameRate', v)}
                options={[
                  { value: '30', label: '30 FPS' },
                  { value: '60', label: '60 FPS' },
                ]}
              />
            </Row>
            <SliderRow
              label="亮度"
              value={settings.brightness}
              min={60}
              max={130}
              onChange={(v) => update('brightness', v)}
            />
            <SwitchRow
              label="卡牌特效"
              hint="出牌、翻牌等动效"
              checked={settings.cardEffects}
              onChange={(v) => update('cardEffects', v)}
            />
          </TabsContent>

          <TabsContent value="sound" className="flex flex-col gap-5 px-6 py-5">
            <SliderRow
              label="主音量"
              value={settings.masterVolume}
              disabled={settings.muted}
              onChange={(v) => update('masterVolume', v)}
            />
            <SliderRow
              label="背景音乐"
              value={settings.musicVolume}
              disabled={settings.muted}
              onChange={(v) => update('musicVolume', v)}
            />
            <SliderRow
              label="音效"
              value={settings.sfxVolume}
              disabled={settings.muted}
              onChange={(v) => update('sfxVolume', v)}
            />
            <SliderRow
              label="人物配音"
              value={settings.voiceVolume}
              disabled={settings.muted}
              onChange={(v) => update('voiceVolume', v)}
            />
            <SwitchRow
              label="全部静音"
              checked={settings.muted}
              onChange={(v) => update('muted', v)}
            />
          </TabsContent>

          <TabsContent value="game" className="flex flex-col gap-5 px-6 py-5">
            <SwitchRow
              label="史实提示"
              hint="在抉择时提示相关历史知识点"
              checked={settings.historyHints}
              onChange={(v) => update('historyHints', v)}
            />
            <SwitchRow
              label="自动存档"
              hint="每完成一个事件自动保存进度"
              checked={settings.autoSave}
              onChange={(v) => update('autoSave', v)}
            />
            <Button
              variant="outline"
              className="self-start rounded-sm border-border bg-transparent text-muted-foreground hover:bg-secondary hover:text-ink"
              onClick={() => onChange(defaultSettings)}
            >
              恢复默认设置
            </Button>
          </TabsContent>
        </Tabs>

        {inGame && onExitToMenu && (
          <div className="border-t border-border/70 bg-secondary/25 px-6 py-4">
            {confirmExit ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm leading-relaxed text-ink">
                  确定结束本局并返回主界面吗？未保存的进度将会丢失。
                </p>
                <div className="flex gap-2">
                  <Button
                    className="flex-1 rounded-sm"
                    onClick={() => {
                      setConfirmExit(false)
                      onExitToMenu()
                    }}
                  >
                    确认返回
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 rounded-sm border-border bg-transparent text-ink hover:bg-secondary"
                    onClick={() => setConfirmExit(false)}
                  >
                    继续游戏
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="group flex w-full items-center justify-between gap-3 rounded-sm border border-border/70 px-3 py-2.5 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2 text-sm tracking-widest text-ink/75 transition-colors group-hover:text-primary">
                  <LogOut className="size-4" aria-hidden="true" />
                  返回主界面
                </span>
                <span className="text-xs text-muted-foreground">结束本局</span>
              </button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function SettingsTab({
  value,
  icon,
  label,
}: {
  value: string
  icon: React.ReactNode
  label: string
}) {
  return (
    <TabsTrigger
      value={value}
      className="rounded-[3px] tracking-widest text-muted-foreground data-active:bg-primary data-active:text-primary-foreground"
    >
      {icon}
      {label}
    </TabsTrigger>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-ink">{label}</span>
      {children}
    </div>
  )
}

function SliderRow({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  disabled,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-16 shrink-0 text-sm text-ink">{label}</span>
      <Slider
        aria-label={label}
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : v)}
        className="flex-1 [&_[data-slot=slider-thumb]]:size-4 [&_[data-slot=slider-thumb]]:border-primary [&_[data-slot=slider-track]]:h-1.5 [&_[data-slot=slider-track]]:bg-ink/15"
      />
      <span className="w-9 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
        {value}
      </span>
    </div>
  )
}

function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm text-ink">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className="data-unchecked:bg-ink/20 [&_[data-slot=switch-thumb]]:bg-paper"
      />
    </label>
  )
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div role="radiogroup" className="inline-flex rounded-sm border border-border bg-secondary/50 p-0.5">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-[2px] px-3 py-1 text-sm transition-colors',
              active ? 'bg-ink text-paper' : 'text-muted-foreground hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

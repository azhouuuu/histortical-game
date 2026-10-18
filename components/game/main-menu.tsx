import Image from 'next/image'
import { Seal } from './seal'
import { cn } from '@/lib/utils'

type MainMenuProps = {
  onStart: () => void
  onLoad: () => void
  onCodex: () => void
  onSettings: () => void
}

export function MainMenu({ onStart, onLoad, onCodex, onSettings }: MainMenuProps) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-paper text-ink">
      <Image
        src="/images/menu-bg.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,oklch(0.95_0.03_80/0.75)_0%,oklch(0.93_0.03_80/0.35)_45%,oklch(0.25_0.02_50/0.45)_100%)]"
      />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center px-6">
        <header className="flex flex-col items-center text-center">
          <p className="text-sm tracking-[0.6em] text-ink/70">卡 牌 纪 元</p>
          <div className="mt-3 flex items-start gap-3">
            <h1 className="font-display text-6xl leading-none text-ink drop-shadow-sm sm:text-7xl">
              历史人生
            </h1>
            <Seal text="史" className="mt-1 size-9 text-xl" />
          </div>
          <div aria-hidden="true" className="mt-5 flex items-center gap-3 text-ink/50">
            <span className="h-px w-12 bg-current" />
            <span className="size-1.5 rotate-45 bg-primary" />
            <span className="h-px w-12 bg-current" />
          </div>
          <p className="mt-4 text-pretty text-sm leading-relaxed text-ink/75">
            执棋者入局，以史为鉴，亲历千年风云
          </p>
        </header>

        <nav aria-label="主菜单" className="mt-12 flex w-full flex-col gap-3">
          <MenuButton primary onClick={onStart}>
            开始游戏
          </MenuButton>
          <MenuButton onClick={onLoad}>读取存档</MenuButton>
          <MenuButton onClick={onCodex}>牌　　库</MenuButton>
          <MenuButton onClick={onSettings}>设　　置</MenuButton>
        </nav>
      </div>

      <footer className="absolute inset-x-0 bottom-4 z-10 text-center text-xs tracking-widest text-ink/60">
        v0.3.0 · 汉 · 唐 · 宋 · 卡牌对局
      </footer>
    </main>
  )
}

function MenuButton({
  children,
  primary,
  onClick,
}: {
  children: React.ReactNode
  primary?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative h-13 w-full rounded-sm border text-lg tracking-[0.4em] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        primary
          ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:brightness-110'
          : 'border-ink/30 bg-paper/70 text-ink backdrop-blur-sm hover:border-primary hover:bg-paper/90 hover:text-primary',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-1 rounded-[2px] border',
          primary ? 'border-primary-foreground/30' : 'border-ink/10',
        )}
      />
      <span className="relative">{children}</span>
    </button>
  )
}

import { cn } from '@/lib/utils'

export function Seal({ text, className }: { text: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center rounded-sm border-2 border-primary-foreground/70 bg-primary font-display leading-none text-primary-foreground shadow-md outline-2 outline-primary',
        className,
      )}
    >
      {text}
    </span>
  )
}

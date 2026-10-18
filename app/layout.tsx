import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Ma_Shan_Zheng, Noto_Serif_SC } from 'next/font/google'
import './globals.css'

const serif = Noto_Serif_SC({
  weight: ['400', '600'],
  variable: '--font-serif-sc',
  display: 'swap',
  preload: false,
})

const brush = Ma_Shan_Zheng({
  weight: '400',
  variable: '--font-brush',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: '历史人生：卡牌纪元',
  description: '扮演历史人物、做出抉择、打出卡牌，在双轨结局中对照真实历史的教育卡牌策略游戏。',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#1f1914',
  width: 'device-width',
  initialScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN" className={`${serif.variable} ${brush.variable}`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

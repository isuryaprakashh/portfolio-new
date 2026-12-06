import { Inter, Anton, Instrument_Serif, Geist_Mono } from 'next/font/google'
import './globals.css'

// Fonts are self-hosted by next/font (no render-blocking Google Fonts request).
// Use the CSS variables, never the literal family names: next/font renames the
// families, so `font-family: "Inter"` would silently fall back to system fonts.
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' })
const anton = Anton({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-anton' })
const serif = Instrument_Serif({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], display: 'swap', variable: '--font-iserif' })
const mono = Geist_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-geist-mono', preload: false })

export const metadata = {
  metadataBase: new URL('https://www.suryaprakash.me'),
  title: {
    default: 'Surya Prakash — Engineer, Explorer, Builder',
    template: '%s — Surya Prakash',
  },
  description: 'A curious engineer exploring systems, AI, and immersive digital experiences through thoughtful design, modern technology, and continuous experimentation.',
  keywords: ['Surya Prakash', 'portfolio', 'engineer', 'AI', 'systems', 'full-stack', 'deep learning', 'web development'],
  authors: [{ name: 'Surya Prakash' }],
  openGraph: {
    title: {
      default: 'Surya Prakash — Engineer, Explorer, Builder',
      template: '%s — Surya Prakash',
    },
    description: 'A curious engineer exploring systems, AI, and immersive digital experiences.',
    type: 'website',
  },
}

// Light theme only.
export const viewport = {
  themeColor: '#f4f3ee',
  colorScheme: 'light',
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${anton.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}

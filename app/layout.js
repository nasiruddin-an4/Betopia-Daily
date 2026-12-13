import { Outfit } from 'next/font/google'
import './globals.css'
import AuthGuard from '../components/AuthGuard'
import MsalProviderWrapper from './components/MsalProviderWrapper'

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  display: 'swap'
})

export const metadata = {
  metadataBase: new URL('https://betopiadaily.shop'),
  applicationName: 'Betopia Daily',
  title: {
    default: 'Betopia Daily',
    template: '%s | Betopia Daily'
  },
  description:
    'The new Betopia Daily inventory arrives December 14, 2026 at 12 PM. Betopia Group employees can visit the shop with SSO.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/Icon@4x.png', type: 'image/png' }
    ],
    apple: '/Icon@4x.png'
  },
  openGraph: {
    title: 'Betopia Daily',
    description: 'The new Betopia Daily inventory arrives December 14, 2026 at 12 PM.',
    url: 'https://betopiadaily.shop',
    siteName: 'Betopia Daily',
    type: 'website',
    images: [{ url: '/Icon@4x.png', alt: 'Betopia Daily' }]
  },
  twitter: {
    card: 'summary',
    title: 'Betopia Daily',
    description: 'The new Betopia Daily inventory arrives December 14, 2026 at 12 PM.',
    images: ['/Icon@4x.png']
  },
  robots: {
    index: false,
    follow: false
  }
}

export default function RootLayout ({ children }) {
  return (
    <html lang='en' className='light'>
      <body
        className={`${outfit.variable} antialiased min-h-screen flex flex-col bg-white font-sans overflow-x-hidden`}
      >
        <MsalProviderWrapper>
          <AuthGuard>{children}</AuthGuard>
        </MsalProviderWrapper>
      </body>
    </html>
  )
}

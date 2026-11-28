import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/react'
import './fonts.css'
import './globals.css'
import { LanguageProvider } from '@/context/LanguageContext'
import { ThemeProvider, themeBootScript } from '@/context/ThemeContext'
import LoadingScreen from '@/components/vigil/LoadingScreen'
import { loadingBootScript } from '@/lib/loading'
import { SITE_NAME, SITE_URL } from '@/lib/site'

const description =
  "Une expérience immersive dédiée à l'histoire, la souffrance et la mémoire du peuple tamoul d'Eelam — pour que nos générations, et les suivantes, la portent plus loin."

export const metadata: Metadata = {
  // every relative address below (the canonical link, the share card) is resolved against the one host the vigil is read at
  metadataBase: new URL(SITE_URL),
  title: 'Tamil Eelam — தமிழீழம் | La Veillée',
  description,
  applicationName: SITE_NAME,
  // the same page answers on the apex and on the Vercel alias: this names the one a search engine should keep
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  // the share card itself is app/opengraph-image.png, picked up by its name
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE_NAME,
    title: 'Tamil Eelam — La Veillée · விழிப்பு',
    description: 'Une histoire qu\'on a essayé d\'effacer. Celle-ci refuse.',
    locale: 'fr_FR',
    alternateLocale: ['en_GB', 'ta_IN'],
  },
  twitter: { card: 'summary_large_image' },
  // Search Console: paste the token it gives into GOOGLE_SITE_VERIFICATION on the host (see .env.example)
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
}

/* What the site is, said to a search engine in its own vocabulary: its name (the one shown above a result), its
   address and the languages it is read in. */
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  alternateName: ['தமிழீழம்', 'La Veillée', 'Tamil Eelam'],
  url: `${SITE_URL}/`,
  description,
  inLanguage: ['fr', 'en', 'ta'],
}

export const viewport: Viewport = {
  // ThemeProvider rewrites this when the reader turns the leaf over
  themeColor: '#000000',
  colorScheme: 'dark light',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-theme="vigil" suppressHydrationWarning>
      <head>
        {/*
          The typefaces are served from this origin (scripts/fetch-fonts.cjs):
          first paint used to wait on a third-party stylesheet. Only the three
          faces the opening screen is set in are fetched ahead of the CSS.
          Their names carry the release: update them after `npm run fetch:fonts`.
        */}
        {['fraunces-v38-normal-latin', 'fraunces-v38-italic-latin', 'newsreader-v26-normal-latin'].map((font) => (
          <link key={font} rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href={`/fonts/${font}.woff2`} />
        ))}
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: loadingBootScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      </head>
      <body>
        <ThemeProvider>
          <LanguageProvider>
            <LoadingScreen />
            <div id="vigil-content">{children}</div>
          </LanguageProvider>
        </ThemeProvider>
        {/* visits, counted by Vercel without cookies; does nothing outside a Vercel deployment */}
        <Analytics />
      </body>
    </html>
  )
}

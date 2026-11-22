'use client'

import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react'
import type { Lang } from '@/data/events'
import { loadLang } from '@/data/lang'
import { translations, type TranslationKey } from '@/data/translations'

interface LanguageContextValue {
  lang: Lang
  /** BCP 47 tag for Intl: number grouping differs per reading language. */
  locale: string
  setLang: (lang: Lang) => void
  t: (key: TranslationKey) => string
}

const LOCALES: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', ta: 'ta-IN' }

const LanguageContext = createContext<LanguageContextValue | null>(null)

const STORAGE_KEY = 'vigil-lang'

export function LanguageProvider({ children }: { children: ReactNode }) {
  // the server renders French; the stored choice is applied after hydration,
  // the same way <ThemeProvider> restores the sheet
  const [lang, setLangState] = useState<Lang>('fr')

  // English and Tamil are not in the page's script: each is fetched the first time it is asked for (data/lang.ts),
  // and the page only changes language once its texts are there. Offline, it stays as it is.
  const wanted = useRef<Lang>('fr')
  const apply = useCallback((next: Lang) => {
    wanted.current = next
    loadLang(next).then(() => {
      // (the reader may have asked for another one meanwhile)
      if (wanted.current !== next) return
      setLangState(next)
      document.documentElement.lang = next
    }, () => {})
  }, [])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === 'fr' || stored === 'en' || stored === 'ta') apply(stored)
    } catch {
      /* private mode: the vigil simply opens in French */
    }
  }, [apply])

  const setLang = useCallback(
    (next: Lang) => {
      apply(next)
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* the choice holds for this visit only */
      }
    },
    [apply]
  )

  const t = useCallback(
    (key: TranslationKey) => translations[lang][key] ?? key,
    [lang]
  )

  return (
    <LanguageContext.Provider value={{ lang, locale: LOCALES[lang], setLang, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider')
  return ctx
}

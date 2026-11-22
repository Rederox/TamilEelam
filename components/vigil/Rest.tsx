'use client'

import { useEffect } from 'react'

/** A chapter the reader is not in holds still. One animation left running three
    chapters away (a pulse on the map, measured) kept the whole page restyling
    sixty times a second for the entire vigil: `data-away` pauses everything in
    a chapter that is off screen, whoever wrote it (see globals.css). The page hydrates a chapter at a time
    (app/page.tsx), so this can write on a chapter before React has reached it: each chapter's root element carries
    `suppressHydrationWarning` for that one attribute. */
export default function Rest() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) (entry.target as HTMLElement).toggleAttribute('data-away', !entry.isIntersecting)
    }, { rootMargin: '25% 0px' })
    document.querySelectorAll('main > *').forEach((chapter) => observer.observe(chapter))
    return () => observer.disconnect()
  }, [])
  return null
}

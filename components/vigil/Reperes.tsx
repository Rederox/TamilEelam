'use client'

import { Fragment, type ReactNode } from 'react'
import { useLang } from '@/context/LanguageContext'
import { chapters } from '@/data/narrative'
import { researchCopy } from '@/data/research'

/** After the lamp, the story is over. What follows is shown like the story itself: four landmarks,
    each a whole chapter with its own title card, one after the other. (They were once folded behind
    their titles; the author wants them seen, not opened.) Each chapter keeps its id, so a link to one
    of them from anywhere on the page still lands on it. */
export default function Reperes({ items }: { items: Record<string, ReactNode> }) {
  const { lang } = useLang()

  return (
    <div id="reperes" suppressHydrationWarning className="relative border-t border-bone/15 bg-night">
      <div className="px-6 pb-16 pt-24 sm:px-[9vw] lg:pb-20 lg:pt-32">
        <div className="mx-auto max-w-[1200px]">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">{researchCopy.annex[lang]}</p>
          <p className="lang-title mt-5 max-w-[26ch] font-display text-[clamp(24px,3vw,40px)] font-light leading-[1.3] text-bone-dim">{researchCopy.annexLine[lang]}</p>
        </div>
      </div>
      {chapters.filter((chapter) => chapter.annex && items[chapter.id]).map((chapter) => (
        <Fragment key={chapter.id}>{items[chapter.id]}</Fragment>
      ))}
    </div>
  )
}

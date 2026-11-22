'use client'

import { useLang } from '@/context/LanguageContext'
import { chapterSources, researchCopy, sources } from '@/data/research'

/** Sources stay beside the claims; native disclosure also works without scripting.
    Nothing here announces the next chapter: its title card is the next thing on the page. */
export default function ChapterEnd({ id }: { id: string }) {
  const { lang } = useLang()
  return (
    <div className="relative z-[2] mx-auto max-w-[1440px] px-6 pb-10 sm:px-[9vw] lg:pb-14">
      <details className="source-notes max-w-[900px] border-y border-bone/15">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-mono text-[10px] uppercase tracking-[0.16em] text-ash hover:text-bone">
          <span>{researchCopy.label[lang]} <span className="ml-3 text-gold">{String((chapterSources[id] ?? []).length).padStart(2, '0')}</span></span>
          <span className="disclosure-mark text-xl" aria-hidden="true">+</span>
        </summary>
        <ul className="space-y-1 pb-6">
          {(chapterSources[id] ?? []).map((key) => {
            const source = sources[key]
            return <li key={key} className="grid gap-1 sm:grid-cols-[75px_1fr]">
              <span className="font-mono text-[10px] text-gold">{source.year}</span>
              <a href={source.href} target="_blank" rel="noopener noreferrer" className="block py-[11px] text-sm leading-relaxed text-bone-dim underline decoration-bone/25 underline-offset-4 hover:text-flame">{source.institution} · {source.title}</a>
            </li>
          })}
        </ul>
      </details>
    </div>
  )
}

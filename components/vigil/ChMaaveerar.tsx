'use client'

import { useEffect, useState } from 'react'
import { useLang } from '@/context/LanguageContext'
import { maaveerar as m } from '@/data/historyChapters'
import { useReveal } from '@/hooks/useReveal'
import { usePresence } from '@/hooks/usePresence'
import ChapterOpen from './ChapterOpen'
import ChapterEnd from './ChapterEnd'
import { ChBody } from './blocks'
import KarthigaiFlower from './KarthigaiFlower'
import MaaveerarLamps from './MaaveerarLamps'
import HistoryPassages, { HistorySources } from './HistoryPassages'
import { Spoken } from './Voice'

// The three dates, as day-month, and the one word a reader finds over a date
// when they open this page on that very day.
const DAYS: Record<string, string> = { '#prabhakaran': '26-11', '#maaveerar': '27-11', '#mullivaikkal': '18-5' }
const TODAY = { fr: 'Aujourd’hui', en: 'Today', ta: 'இன்று' }

export default function ChMaaveerar() {
  // the rain stops for the minute of silence (MaaveerarLamps says when)
  const [silent, setSilent] = useState(false)
  const placeRef = usePresence<HTMLElement>('rain', silent ? 0.05 : 1)
  const { lang } = useLang()
  const ref = useReveal()
  // the reader's own calendar, so only once the page is in their hands: the server cannot know the day
  const [today, setToday] = useState('')
  useEffect(() => {
    const now = new Date()
    setToday(`${now.getDate()}-${now.getMonth() + 1}`)
  }, [])

  return (
    <section id="maaveerar" ref={placeRef} aria-labelledby="maaveerar-title" className="relative bg-night bg-[radial-gradient(ellipse_at_15%_45%,rgb(var(--c-blood)/0.09),transparent_55%)]">
      <ChapterOpen id="maaveerar" lede={m.lede[lang]} />
      <div ref={ref as React.RefObject<HTMLDivElement>}>
        <ChBody>
          <div className="mx-auto max-w-[1200px]">
            <div className="reveal mb-20 border-y border-gold/25 py-14 sm:py-20">
              <Spoken as="h3" text={m.opening[lang]} className="lang-title max-w-[24ch] font-display text-[clamp(30px,4.2vw,58px)] font-light leading-[1.2]" />
              <p className="mt-7 max-w-[40ch] text-xl italic leading-relaxed text-bone-dim">{m.openingSub[lang]}</p>
            </div>
            <div className="grid items-start gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
              <div className="reveal min-w-0 border-t border-gold/30 pt-8 lg:sticky lg:top-28">
                <p lang="ta" className="font-tamil text-2xl text-gold">மாவீரர் நாள்</p>
                <div className="my-8 flex items-center justify-between gap-5">
                  <div>
                    {today === DAYS['#maaveerar'] && <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-flame w-fit [[data-theme=paper]_&]:bg-[rgb(var(--flag-yellow))] [[data-theme=paper]_&]:text-bone [[data-theme=paper]_&]:shadow-[0_0_0_4px_rgb(var(--flag-yellow))]">{TODAY[lang]}</p>}
                    <p className="font-display text-[clamp(90px,12vw,150px)] font-light leading-none text-bone">27</p>
                    <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ash">{m.month[lang]}</p>
                  </div>
                  <KarthigaiFlower size={130} />
                </div>
                <p className="text-xl italic leading-relaxed text-bone-dim">{m.meaning[lang]}</p>
                <p className="mt-5 text-sm text-ash">{m.origin[lang]}</p>
              </div>
              <HistoryPassages passages={m.passages} lang={lang} />
            </div>
            {/* the evening of 27 November: the bell, the silence, the lamps, thousands of them; and, at the end of the page, the one the reader lights */}
            <MaaveerarLamps onSilence={setSilent} />
            <p className="reveal lang-title mx-auto mt-16 max-w-[26ch] text-center font-display text-[clamp(24px,3vw,40px)] font-light leading-[1.35] text-bone-dim">{m.after[lang]}</p>
            <aside className="reveal mt-20 border-y border-bone/20 py-9" aria-labelledby="memorial-dates-title">
              <h3 id="memorial-dates-title" className="lang-title font-display text-3xl font-light">{m.datesTitle[lang]}</h3>
              <div className="mt-8 grid gap-8 md:grid-cols-3">
                {m.dates.map((entry) => <a key={entry.href} href={entry.href} className="group block border-l border-gold/35 pl-5">
                  {today === DAYS[entry.href] && <span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.1em] text-gold w-fit [[data-theme=paper]_&]:bg-[rgb(var(--flag-yellow))] [[data-theme=paper]_&]:text-bone [[data-theme=paper]_&]:shadow-[0_0_0_4px_rgb(var(--flag-yellow))]">{TODAY[lang]}</span>}
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-gold">{entry.date[lang]}</span>
                  <span className="mt-4 block max-w-[30ch] text-base leading-relaxed text-bone-dim group-hover:text-bone">{entry.text[lang]} <span aria-hidden="true">↗</span></span>
                </a>)}
              </div>
              <HistorySources ids={['memorialSites', 'maaveerar']} />
            </aside>
          </div>
        </ChBody>
      </div>
      <ChapterEnd id="maaveerar" />
    </section>
  )
}

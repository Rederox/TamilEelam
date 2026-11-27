'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useLang } from '@/context/LanguageContext'

const copy = {
  fr: {
    open: 'Signaler une erreur ou proposer une amélioration',
    title: 'Écrire à l’auteur',
    intro: 'Une erreur dans un texte, un bug, une idée pour améliorer le site : dites-le ici.',
    kinds: { idea: 'Amélioration', bug: 'Bug', fix: 'Correction' },
    kind: 'De quoi s’agit-il ?',
    message: 'Votre message',
    email: 'Votre e-mail (facultatif, pour une réponse)',
    send: 'Envoyer',
    sending: 'Envoi…',
    sent: 'Merci. Votre message est bien arrivé.',
    failed: 'L’envoi a échoué. Réessayez dans un moment.',
    close: 'Fermer',
    note: 'La langue, le thème, la taille de l’écran et le navigateur sont joints au message, pour aider à corriger les bugs.',
  },
  en: {
    open: 'Report an error or suggest an improvement',
    title: 'Write to the author',
    intro: 'A mistake in a text, a bug, an idea to make the site better: say it here.',
    kinds: { idea: 'Improvement', bug: 'Bug', fix: 'Correction' },
    kind: 'What is it about?',
    message: 'Your message',
    email: 'Your e-mail (optional, for a reply)',
    send: 'Send',
    sending: 'Sending…',
    sent: 'Thank you. Your message has arrived.',
    failed: 'It could not be sent. Try again in a moment.',
    close: 'Close',
    note: 'The language, theme, screen size and browser are attached to the message, to help fix bugs.',
  },
  ta: {
    open: 'பிழையைத் தெரிவிக்க அல்லது மேம்பாட்டை முன்மொழிய',
    title: 'ஆசிரியருக்கு எழுதுங்கள்',
    intro: 'உரையில் ஒரு பிழை, தொழில்நுட்பக் கோளாறு, தளத்தை மேம்படுத்த ஒரு யோசனை: இங்கே சொல்லுங்கள்.',
    kinds: { idea: 'மேம்பாடு', bug: 'கோளாறு', fix: 'திருத்தம்' },
    kind: 'எதைப் பற்றியது?',
    message: 'உங்கள் செய்தி',
    email: 'உங்கள் மின்னஞ்சல் (விருப்பம், பதிலுக்காக)',
    send: 'அனுப்பு',
    sending: 'அனுப்பப்படுகிறது…',
    sent: 'நன்றி. உங்கள் செய்தி கிடைத்தது.',
    failed: 'அனுப்ப முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயலுங்கள்.',
    close: 'மூடு',
    note: 'கோளாறுகளைச் சரிசெய்ய உதவ, மொழி, தோற்றம், திரை அளவு, உலாவி ஆகியவை செய்தியுடன் இணைக்கப்படும்.',
  },
}
type Kind = keyof typeof copy.fr.kinds
const KINDS: Kind[] = ['idea', 'bug', 'fix']

const field = 'mt-2 w-full rounded-lg border border-bone/20 bg-night px-3.5 py-3 text-[15px] text-bone placeholder:text-ash focus:border-flame focus:outline-none'
const label = 'block font-mono text-[10px] uppercase tracking-[0.16em] text-ash'

/**
 * A way for a reader to write to the author: an improvement, a bug, a
 * correction. The message goes to the author's inbox through the site's own
 * route (app/api/feedback, the author's SMTP); no address is printed on the page. A native <dialog>: the browser holds the
 * focus inside it, closes it on Escape and gives the focus back.
 */
export default function Feedback() {
  const { lang } = useLang()
  const c = copy[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<Kind>('idea')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    // a field no person sees or fills: what fills it is not a person
    if (data.get('botcheck')) return
    setState('sending')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          message: String(data.get('message') ?? ''),
          email: String(data.get('email') ?? ''),
          context: `${lang} · ${document.documentElement.dataset.theme ?? 'vigil'} · ${window.innerWidth}×${window.innerHeight} · ${navigator.userAgent}`,
        }),
      })
      const ok = res.ok
      setState(ok ? 'sent' : 'failed')
      if (ok) form.reset()
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setState('idle'); dialog.current?.showModal() }}
        className="inline-flex min-h-11 items-center border-b border-gold/40 py-2 text-[15px] text-bone-dim transition-colors hover:text-flame"
      >
        {c.open}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="feedback-title"
        // a click on the dark around the sheet closes it (the dialog itself is that dark; the sheet is its child)
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        className="m-auto w-[min(100%-2rem,480px)] rounded-2xl border border-bone/15 bg-night-2 p-0 text-left text-bone shadow-[0_20px_80px_rgb(0_0_0/0.6)] backdrop:bg-night/75"
      >
        <div className="p-7 sm:p-9">
          <p id="feedback-title" className="lang-title font-display text-2xl font-light">{c.title}</p>
          {state === 'sent' ? (
            <p role="status" className="mt-6 text-lg italic leading-relaxed text-bone-dim">{c.sent}</p>
          ) : (
            <form onSubmit={submit} className="mt-3">
              <p className="text-[15px] leading-relaxed text-bone-dim">{c.intro}</p>
              <fieldset className="mt-6">
                <legend className={label}>{c.kind}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {KINDS.map((k) => (
                    <label key={k} className={`cursor-pointer rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-flame ${kind === k ? 'border-flame bg-flame text-night' : 'border-bone/20 text-ash hover:text-bone'}`}>
                      <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                      {c.kinds[k]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className={`${label} mt-6`}>
                {c.message}
                <textarea name="message" required minLength={5} maxLength={5000} rows={5} className={`${field} resize-y font-sans normal-case tracking-normal`} />
              </label>
              <label className={`${label} mt-5`}>
                {c.email}
                <input type="email" name="email" autoComplete="email" className={`${field} font-sans normal-case tracking-normal`} />
              </label>
              <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              <p className="mt-4 text-[12px] italic leading-relaxed text-ash">{c.note}</p>
              <p role="status" className="mt-3 min-h-5 text-[13px] text-ember">{state === 'failed' ? c.failed : ''}</p>
              <button type="submit" disabled={state === 'sending'} className="mt-2 min-h-11 w-full rounded-full bg-flame px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-night transition-opacity hover:opacity-90 disabled:opacity-50">
                {state === 'sending' ? c.sending : c.send}
              </button>
            </form>
          )}
          <button type="button" onClick={() => dialog.current?.close()} className="mt-3 min-h-11 w-full rounded-full px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-ash transition-colors hover:text-bone">
            {c.close}
          </button>
        </div>
      </dialog>
    </>
  )
}

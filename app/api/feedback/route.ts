import { NextResponse, type NextRequest } from 'next/server'
import nodemailer from 'nodemailer'

// nodemailer needs Node's sockets
export const runtime = 'nodejs'

/** What a reader may write about; the names are the ones the author reads in the subject line. */
const KINDS: Record<string, string> = { idea: 'Amélioration', bug: 'Bug', fix: 'Correction' }
const MAX = 5000

// shortcut: counted per server instance, so a serverless host only slows a burst down; upgrade to a shared store if the inbox is ever flooded
const recent = new Map<string, number[]>()
const WINDOW = 10 * 60 * 1000, ALLOWED = 5
function tooMany(who: string): boolean {
  const now = Date.now()
  const times = (recent.get(who) ?? []).filter((t) => now - t < WINDOW)
  times.push(now)
  recent.set(who, times)
  return times.length > ALLOWED
}

/** One line of text: nothing that could start a new header or a new paragraph of its own. */
const line = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '')

/**
 * A reader's message to the author (components/vigil/Feedback.tsx), sent through the author's own SMTP
 * (SMTP_* in the environment, the same as the portfolio's). It only ever goes to the author:
 * FEEDBACK_TO, or the SMTP account itself. Plain text, never HTML: what a stranger typed is not markup.
 */
export async function POST(req: NextRequest) {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, FEEDBACK_TO } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return NextResponse.json({ error: 'not configured' }, { status: 503 })

  let body: Record<string, unknown>
  try { body = await req.json() } catch { return NextResponse.json({ error: 'bad request' }, { status: 400 }) }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'bad request' }, { status: 400 })

  // a field no person sees or fills: answered as if sent, so that what filled it learns nothing
  if (body.botcheck) return NextResponse.json({ ok: true })

  const kind = KINDS[String(body.kind)]
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, MAX) : ''
  const email = line(body.email, 200)
  if (!kind || message.length < 5 || (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }
  if (tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) {
    return NextResponse.json({ error: 'too many' }, { status: 429 })
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 587),
    secure: SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  try {
    await transporter.sendMail({
      from: `"La Veillée · retours" <${SMTP_USER}>`,
      to: FEEDBACK_TO || SMTP_USER,
      replyTo: email || undefined,
      subject: `La Veillée — ${kind}`,
      text: `${kind}\n${email ? `Réponse à : ${email}` : 'Sans adresse de réponse'}\n\n${message}\n\n—\n${line(body.context, 400)}`,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('feedback: mail not sent', error)
    return NextResponse.json({ error: 'not sent' }, { status: 502 })
  }
}

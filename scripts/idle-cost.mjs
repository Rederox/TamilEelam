// What keeps a phone busy while the reader's thumb is still? For each chapter, on a phone-sized screen,
// the page is left alone for four seconds: rAF callbacks/s, style recalculations/s, layouts/s, main-thread
// ms/s, WebGL draws/s per canvas and the animations running on screen. A chapter of plain text should read
// about 0 / 0 / 0 / under 10 ms. Needs Google Chrome and a running site.
// node scripts/idle-cost.mjs [url=http://localhost:3000/] [ids,comma] [cdpPort=9445] [positions,comma=0.5]
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function open({ url, port, init }) {
  const profile = mkdtempSync(path.join(tmpdir(), 'idle-cost-'))
  const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, '--ignore-gpu-blocklist', '--enable-gpu', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
  let target
  for (let i = 0; i < 40 && !target; i++) { await sleep(250); try { target = (await (await fetch(`http://localhost:${port}/json`)).json()).find((t) => t.type === 'page') } catch {} }
  if (!target) { chrome.kill(); throw new Error('Chrome did not start') }
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  let id = 0; const pending = new Map()
  ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id) { pending.get(msg.id)?.(msg.result ?? msg.error); pending.delete(msg.id) } }
  const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600)); return r.result?.value }
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: init })
  await send('Page.navigate', { url }); await sleep(10000)
  return { send, evaluate, close: () => { ws.close(); chrome.on('exit', () => rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })); chrome.kill() } }
}
const base = process.argv[2] || 'http://localhost:3000/'
const only = process.argv[3] ? process.argv[3].split(',') : null
const ks = (process.argv[5] || '').split(',').filter(Boolean).map(Number)
const init = `
window.__raf = 0; const _raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = (cb) => _raf((t) => { window.__raf++; cb(t) });
window.__gl = new Map();
for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue
  for (const m of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) { const o = C.prototype[m]; C.prototype[m] = function (...a) { const c = this.canvas; window.__gl.set(c, (window.__gl.get(c) || 0) + 1); return o.apply(this, a) } } }
`
const b = await open({ url: base, port: +(process.argv[4] || 9445), init })
await b.send('Performance.enable'); const ids = await b.evaluate(`[...document.querySelectorAll('main > section[id]')].map(s=>s.id)`)
for (const id of ids.filter((x) => !only || only.includes(x))) for (const k of ks.length ? ks : [0.5]) {
  await b.evaluate(`(()=>{const s=document.getElementById('${id}');scrollTo({top:s.offsetTop+Math.max(0,s.offsetHeight-innerHeight)*${k},behavior:'instant'})})()`)
  await sleep(3500)
  await b.evaluate(`window.__raf=0;window.__gl.clear();window.__f=0;window.__stop=false;(function f(){if(window.__stop)return;window.__f++;})()`)
  const m0 = (await b.send('Performance.getMetrics')).metrics
  await sleep(4000)
  const m1 = (await b.send('Performance.getMetrics')).metrics
  const d = (n) => (m1.find((x) => x.name === n).value - m0.find((x) => x.name === n).value)
  const r = await b.evaluate(`(()=>{const gl=[...window.__gl].map(([c,n])=>({cls:(c.className||c.parentElement.className||'').toString().slice(0,40),px:c.width+'x'+c.height,css:c.clientWidth+'x'+c.clientHeight,pos:getComputedStyle(c).position+'/'+getComputedStyle(c.parentElement).position,draws:+(n/4).toFixed(0)}));
    const an=document.getAnimations().filter(a=>a.playState==='running'&&!(a.timeline&&a.timeline.constructor.name!=='DocumentTimeline'));
    const vis=an.filter(a=>{const t=a.effect&&a.effect.target;if(!t)return false;const r=t.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width>0});
    const names={};for(const a of vis){const n=(a.animationName||a.transitionProperty||'?');names[n]=(names[n]||0)+1}
    return {raf:+(window.__raf/4).toFixed(0),gl,anims:an.length,visible:vis.length,names}})()`)
  console.log(id, k, 'raf/s', r.raf, '| style/s', +(d('RecalcStyleCount') / 4).toFixed(0), '| layout/s', +(d('LayoutCount') / 4).toFixed(0), '| main thread', +(d('TaskDuration') * 250).toFixed(0) + ' ms/s', '| gl', JSON.stringify(r.gl.map((g) => [g.px, g.draws + ' draws/s'])), '| visible animations', JSON.stringify(r.names))
}
b.close()

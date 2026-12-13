// Render an SVG file to PNG through a headless Chromium/Edge DevTools endpoint.
// usage: node tools/render_svg.mjs <in.svg> <out.png> [--width 1123] [--port 9333]
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const opt = (name, dflt) => { const i = args.indexOf(name); return i < 0 ? dflt : args[i + 1] }
const inPath = args[0]
const outPath = args[1]
if (!inPath || !outPath) { console.error('usage: node tools/render_svg.mjs <in.svg> <out.png> [--width 1123] [--port 9333] [--scale 1]'); process.exit(2) }
const width = Number(opt('--width', 1123))
const port = Number(opt('--port', 9333))
const scale = Number(opt('--scale', 1))

const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()
const ws = new WebSocket(version.webSocketDebuggerUrl)
let next = 1
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result) }
})
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = next++
  pending.set(id, { resolve, reject })
  ws.send(JSON.stringify({ id, method, params, sessionId }))
})
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }) })

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
await send('Page.enable', {}, sessionId)
await send('Emulation.setDeviceMetricsOverride', { width, height: Math.round(width * 0.618), deviceScaleFactor: scale, mobile: false }, sessionId)
const url = 'file:///' + path.resolve(inPath).replace(/\\/g, '/')
await send('Page.navigate', { url }, sessionId)
await new Promise((r) => setTimeout(r, 900))
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.round(width * 0.618), scale: 1 } }, sessionId)
fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true })
fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'))
await send('Target.closeTarget', { targetId })
ws.close()
console.log(`${outPath} ${fs.statSync(outPath).size} bytes`)
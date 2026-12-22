// Renders public/favicon.svg into PNG/ICO icons + web manifest.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
const pub = path.resolve(import.meta.dirname, '../public')
const svg = fs.readFileSync(path.join(pub, 'favicon.svg'))
const png = (n, s = svg) => sharp(s, { density: 600 }).resize(n, n).png().toBuffer()
// Apple/maskable icons: full-bleed square (iOS rounds corners itself).
const square = Buffer.from(svg.toString().replace('rx="15"', 'rx="0"'))
fs.writeFileSync(path.join(pub, 'apple-touch-icon.png'), await png(180, square))
fs.writeFileSync(path.join(pub, 'icon-192.png'), await png(192))
fs.writeFileSync(path.join(pub, 'icon-512.png'), await png(512))
fs.writeFileSync(path.join(pub, 'icon-maskable-512.png'), await png(512, square))
// ICO with embedded PNGs (16/32/48)
const sizes = [16, 32, 48]
const imgs = await Promise.all(sizes.map((n) => png(n)))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4)
let off = head.length
sizes.forEach((n, i) => {
  const e = 6 + 16 * i
  head.writeUInt8(n, e); head.writeUInt8(n, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3)
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6)
  head.writeUInt32LE(imgs[i].length, e + 8); head.writeUInt32LE(off, e + 12)
  off += imgs[i].length
})
fs.writeFileSync(path.join(pub, 'favicon.ico'), Buffer.concat([head, ...imgs]))
fs.writeFileSync(path.join(pub, 'site.webmanifest'), JSON.stringify({
  name: 'Friend Trip', short_name: 'friend-trip', start_url: '/', display: 'standalone', lang: 'ko',
  background_color: '#faf8f5', theme_color: '#f43f5e',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2))
console.log('icons written')

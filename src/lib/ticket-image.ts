const MAX_EDGE = 1400
const TARGET = 300 * 1024
const HARD = 350 * 1024

export async function compressTicket(file: File): Promise<{ blob: Blob; width: number; height: number; mime: string }> {
  if (!file.type.startsWith('image/') && file.type !== '') throw new Error('이미지만 넣을 수 있어요')
  const bmp = await createImageBitmap(file)
  try {
    const long = Math.max(bmp.width, bmp.height)
    const scale = long > MAX_EDGE ? MAX_EDGE / long : 1
    let width = Math.max(1, Math.round(bmp.width * scale))
    let height = Math.max(1, Math.round(bmp.height * scale))
    if (scale === 1 && file.size <= TARGET && /image\/(jpeg|jpg|webp)/i.test(file.type)) {
      return { blob: file, width: bmp.width, height: bmp.height, mime: file.type === 'image/jpg' ? 'image/jpeg' : file.type }
    }
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('사진을 줄이지 못했어요')
    const paint = (w: number, h: number) => {
      canvas.width = w
      canvas.height = h
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bmp, 0, 0, w, h)
    }
    paint(width, height)
    const toJpeg = (q: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', q))
    let blob: Blob | null = null
    for (const q of [0.85, 0.8, 0.75, 0.7]) {
      blob = await toJpeg(q)
      if (blob && blob.size <= TARGET) break
    }
    let edge = Math.max(width, height)
    while (blob && blob.size > TARGET && edge > 800) {
      edge = Math.round(edge * 0.85)
      const s = edge / Math.max(width, height)
      width = Math.max(1, Math.round(width * s))
      height = Math.max(1, Math.round(height * s))
      paint(width, height)
      blob = await toJpeg(0.8)
    }
    if (!blob || blob.size > HARD) throw new Error('사진이 너무 커요. 조금 잘라서 다시 넣어 주세요')
    return { blob, width, height, mime: 'image/jpeg' }
  } finally {
    bmp.close()
  }
}

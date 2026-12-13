import { colors, fit, glint, glow, penFor } from "../scene/canvas.ts"
import { clamp, cos, ease, gate, hash, max, min, sin, TAU } from "../scene/math.ts"

// Coordinates on the three cover paintings, before object-fit cropping.
// The little lights run along existing painted streaks, then settle.
const wide = [
  [0.477, 0.59],
  [0.517, 0.5],
  [0.612, 0.395],
  [0.704, 0.315],
  [0.772, 0.28],
  [0.817, 0.31],
  [0.9, 0.3],
  [0.965, 0.347],
  [0.92, 0.47],
  [0.836, 0.55],
  [0.75, 0.585],
  [0.558, 0.609],
  [0.915, 0.628],
  [0.864, 0.734],
  [0.779, 0.761],
  [0.613, 0.844],
]
const phone = [
  [0.214, 0.701],
  [0.316, 0.65],
  [0.437, 0.62],
  [0.654, 0.608],
  [0.787, 0.613],
  [0.921, 0.633],
  [0.94, 0.665],
  [0.782, 0.709],
  [0.525, 0.762],
  [0.33, 0.81],
  [0.766, 0.819],
]
const tablet = [
  [0.305, 0.718],
  [0.365, 0.69],
  [0.486, 0.652],
  [0.574, 0.635],
  [0.65, 0.644],
  [0.741, 0.655],
  [0.771, 0.67],
  [0.733, 0.714],
  [0.622, 0.752],
  [0.405, 0.789],
  [0.653, 0.864],
]

export function cover(canvas: HTMLCanvasElement, img: HTMLImageElement, calm: MediaQueryList) {
  let start = 0,
    current = 0
  let pen = penFor(canvas)
  let w = 1,
    rw = 1,
    rh = 1,
    left = 0,
    top = 0
  let path = wide
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height || !img.naturalWidth) return
    const ratio = img.naturalWidth / img.naturalHeight
    pen = fit(canvas, width, height, min(1.35, devicePixelRatio))
    w = (width / height) * 1000
    rw = max(w, ratio * 1000)
    rh = rw / ratio
    const [x, y] = getComputedStyle(img).objectPosition.split(" ").map(parseFloat)
    left = ((w - rw) * x) / 100
    top = ((1000 - rh) * y) / 100
    path = ratio > 1 ? wide : ratio > 0.6 ? tablet : phone
  }
  function stop() {
    cancelAnimationFrame(current)
    pen.clearRect(0, 0, w, 1000)
  }
  function draw(now: number) {
    const t = (now - start) / 1000
    pen.clearRect(0, 0, w, 1000)
    if (calm.matches || t >= 5) return
    const k = clamp(w / 1550, 0.61, 1.56)
    pen.save()
    pen.globalCompositeOperation = "lighter"
    pen.globalAlpha = gate(0, 5, 0.88, t)
    const [u, v] = path === wide ? [0.532, 0.637] : path === phone ? [0.315, 0.73] : [0.367, 0.754]
    glow(pen, left + u * rw, top + v * rh, 192 * k, colors.honey, 0.13 + 0.04 * sin(t * 2))
    for (const [j, point] of path.entries()) {
      const x = left + rw * point[0],
        y = top + rh * point[1]
      const sweep = (t * 0.42 - j / path.length + 2) % 1
      const glimmer = gate(0, 0.35, 0.175, sweep)
      const sparkle = glimmer * (0.3 + 0.7 * hash(j * 14 + 18)) ** 2
      const r = (14 + hash(j + 3) * 17) * k
      glint(pen, x, y, r, colors.honey, sparkle, t * 0.7 + j * 3.1)
    }
    for (let i = 0; i < 122; i++) {
      const seed = i * 17 + 52
      const phase = (hash(seed) + t * 0.1) % 1
      const cx = hash(seed + 1)
      const x = left + cx * rw + k * (42 * phase + 15 * sin(phase * TAU + seed))
      const y = top + rh * (1.12 - 0.46 * phase - 0.36 * hash(seed + 2))
      const room = path === wide ? ease(0.28, 0.65, cx) : ease(368, 650, y)
      const size = (0.82 + 2.25 * hash(seed + 3) ** 3) * k
      const intensity = gate(0, 1, 0.26, phase) * (0.6 + 0.36 * cos(t * 2.7 + seed)) * room
      if (intensity < 0.027) continue
      glow(pen, x, y, 4.2 * size, colors.honey, 0.69 * intensity, i % 5 === 0)
      pen.fillStyle = `rgba(255,244,198,${intensity})`
      pen.fillRect(x - size * 0.5, y - size * 0.5, size, size)
    }
    pen.restore()
    current = requestAnimationFrame(draw)
  }
  function awaken() {
    if (calm.matches) return
    cancelAnimationFrame(current)
    resize()
    start = performance.now()
    current = requestAnimationFrame(draw)
  }
  img.addEventListener("load", awaken)
  if (img.complete) awaken()
  calm.addEventListener("change", stop)
  return { resize, stop, awaken }
}

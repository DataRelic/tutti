import { crest, downbeat, finalChord, parts, release } from "../music/score.ts"
import { colors, type Frame, flare, glint, glow, type Pen, paint, tint } from "./canvas.ts"
import { bell, clamp, cos, ease, gate, hash, min, mix, PI, sin, TAU } from "./math.ts"
import { musicPen } from "./voices.ts"

const { honey, ice, amber, rose, sun } = colors
// Each shell opens on a marked attack. Save the largest circumference
// for the peak at the top of the crescendo.
const shells: [number, number, number, number, number, string][] = [
  [downbeat, 0.5, 0.5, 780, 3.8, honey],
  [52.62, 0.15, 0.23, 326, 3.1, ice],
  [55.18, 0.848, 0.21, 368, 3.38, rose],
  [56.41, 0.262, 0.074, 208, 2.38, honey],
  [60.34, 0.48, 0.41, 411, 3.7, amber],
  [65.31, 0.114, 0.34, 298, 3.23, rose],
  [66.64, 0.876, 0.316, 278, 3.15, ice],
  [67.84, 0.34, 0.06, 249, 2.76, honey],
  [69.06, 0.63, 0.1, 285, 2.5, honey],
  [70.42, 0.852, 0.316, 336, 3.57, rose],
  [71.67, 0.156, 0.321, 353, 3.6, ice],
  [crest, 0.5, 0.457, 883, 4.35, honey],
  [73.18, 0.293, 0.177, 340, 3.1, rose],
  [73.98, 0.717, 0.184, 360, 3.43, ice],
  [75.17, 0.48, 0.23, 402, 3.62, honey],
]

function comet(
  p: Pen,
  from: number,
  to: number,
  height: number,
  u: number,
  s: number,
  hue: string,
) {
  const progress = (v: number) => 1 - (1 - v) ** 1.43
  p.save()
  p.globalCompositeOperation = "lighter"
  p.globalAlpha = gate(0, 1.05, 0.17, u) * 0.82
  const path = (v: number) => {
    const a = progress(clamp(v))
    return {
      x: mix(from, to, a) + 53 * s * sin(PI * a) * Math.sign(to - from),
      y: mix(790, height, a) - 105 * s * sin(PI * a),
    }
  }
  p.beginPath()
  for (let i = 0; i < 20; i++) {
    const q = path(u - 0.028 * i)
    if (i === 0) p.moveTo(q.x, q.y)
    else p.lineTo(q.x, q.y)
    if (i % 2 === 0) glow(p, q.x, q.y, (20 - i) * s, hue, 0.31)
  }
  paint(p, tint(hue, 0.56), 1.2 * s)
  const tip = path(u)
  glint(p, tip.x, tip.y, 21 * s, hue, 1, 0.6)
  p.restore()
}

function flower(
  f: Frame,
  x: number,
  y: number,
  r: number,
  u: number,
  hue: string,
  seed: number,
  large: boolean,
) {
  const { pen: p, lean: s, t } = f
  const heat = 1 - ease(0.01, 0.32, u)
  const opacity = gate(0, 1, 0.34, u + 0.064) * (1 - ease(0.42, 1, u))
  const fire = 1 - (1 - u) ** 3.6
  // Air resistance shortens the streaks as the stars travel. Gravity
  // becomes visible in the last third of their life.
  const wake = 1 - (1 - clamp(u - (0.034 + 0.236 * (1 - u) ** 3))) ** 3.6
  const gravity = r * 0.455 * u * u
  const lean = (seed % 2 === 0 ? 1 : -1) * 0.172 * (1 - u)
  p.save()
  p.translate(x, y)
  p.globalCompositeOperation = "lighter"
  const flareSize = r * (0.44 + fire * 0.3)
  glow(p, 0, 0, flareSize, hue, heat * 0.6)
  glow(p, 0, 0, flareSize * 0.49, sun, heat * 0.77)
  if (heat > 0.02) glint(p, 0, 0, heat * r * 0.158, honey, heat * 0.78, seed + u)

  const total = Math.round((large ? 155 : 89) * f.detail)
  const points = []
  for (let i = 0; i < total; i++) {
    // Spiral sampling spreads the tips over a sphere instead of a ring.
    const z = 1 - (2 * (i + 0.5)) / total
    const radius = r * Math.sqrt(1 - z * z) * (0.79 + 0.4 * hash(i + seed * 137))
    const angle = i * 2.39996323 + seed * 0.71
    const dx = cos(angle + lean) * radius
    const dy = sin(angle + lean) * radius
    const sx = cos(angle + lean * 0.22) * radius * wake
    const sy = sin(angle + lean * 0.22) * radius * wake + gravity * wake
    const ex = dx * fire
    const ey = dy * fire + gravity
    const tailX = mix(sx, ex, 0.5) + radius * sin(angle) * 0.04 * (1 - u)
    const tailY = mix(sy, ey, 0.5) - radius * (0.017 + 0.024 * cos(angle)) * (1 - u)
    points.push({ sx, sy, ex, ey, tailX, tailY, dx, dy, i })
  }
  p.globalAlpha = clamp(0.17 + opacity * 0.92) * (1 - ease(0.37, 0.99, u))
  const fade = p.createRadialGradient(
    0,
    gravity * wake,
    r * wake * 0.21,
    0,
    gravity,
    r * fire * 1.25 + 0.1,
  )
  fade.addColorStop(0, tint(hue, 0.025))
  fade.addColorStop(0.51, tint(hue, 0.41))
  fade.addColorStop(1, tint(hue, 0.88))
  p.beginPath()
  for (const a of points) {
    p.moveTo(a.sx, a.sy)
    p.quadraticCurveTo(a.tailX, a.tailY, a.ex, a.ey)
  }
  p.strokeStyle = fade
  p.lineWidth = s * (large ? 1.88 : 1.26)
  p.stroke()
  paint(p, tint(hue, 0.056), s * (large ? 7.2 : 4.7))
  const influence = large ? 1 : 0.86
  p.fillStyle = "#ffeda4"
  for (const { ex, ey, dx, dy, i } of points) {
    const k = hash(i + seed * 631 + 113)
    const size = s * (0.88 + 1.79 * k) * influence
    const sparkle = 0.64 + 0.35 * sin(t * (7 + k * 6) + i * 13)
    p.globalAlpha = clamp((opacity + heat * 0.39) * sparkle)
    glow(p, ex, ey, size * 5.2, hue, 0.91, i % 4 === 0)
    if (i % 17 === 2) glint(p, ex, ey, size * 6.7, hue, sparkle, u + i)
    p.fillRect(ex - size * 0.5, ey - size * 0.5, size, size)
    for (let j = 1; j <= 4; j++) {
      const delta = (fire - wake) * j * k * 0.133
      const x = ex - dx * delta + sin(j * 3.1 + i) * j * s
      const y = ey - dy * delta + cos(i + j) * j * 1.36 * s
      p.fillRect(x, y, size * 0.58, size * 0.58)
    }
  }
  p.restore()
}

export function fireworks(f: Frame) {
  if (f.calm || f.t < downbeat) return
  if (f.t > 215) {
    goldenFlower(f)
    return
  }
  const { pen: p, w, t, lean } = f
  for (const [seed, [at, x, y, radius, life, hue]] of shells.entries()) {
    if (t < at - 0.57 || t > at + life) continue
    const large = radius > 580
    const u = (t - at) / life
    const r = radius * lean
    if (t < at) {
      if (!large)
        comet(p, w * (0.5 + (x - 0.5) * 0.49), w * x, 1000 * y, 1 + (t - at) / 0.57, lean, hue)
      continue
    }
    flower(f, w * x, 1000 * y, r, u, hue, seed, large)
  }
}

// The two biggest chords also scatter etched musical notes in front
// of the ensemble. Their centre stays clear of the lead player's bow.
export function sunrise(f: Frame) {
  if (f.calm) return
  const { t, pen: p, w, lean: s } = f
  for (const hit of [downbeat, crest]) {
    const sec = t - hit
    if (sec < -0.43 || sec > 3.74) continue
    const x = w * 0.5,
      y = hit === crest ? 453 : 489
    const heat = bell(0.041, 0.183, sec)
    const r = min(1100, w * 0.7 + 160)
    if (sec < 0.64) {
      const size = hit === crest ? 0.76 : 1
      flare(p, x, y, r * 0.79 * size, 0.84 * heat, t)
      p.save()
      p.globalCompositeOperation = "lighter"
      glow(p, x, y, r * 0.71 * size, honey, heat * 0.56)
      glint(p, x, y, r * 0.105 * size, sun, heat, 0.32 * sec)
      const wave = gate(-0.05, 0.64, 0.19, sec)
      for (let j = 0; j < 2 && wave > 0; j++) {
        const radius = (0.145 + 1.22 * ease(-0.12, 0.8, sec - j * 0.052)) * r
        p.beginPath()
        p.ellipse(x, y, radius, radius * 0.57, -0.2, 0, TAU)
        paint(p, tint(honey, 0.23 * wave), 3 - j)
        paint(p, tint(amber, 0.055 * wave), 14)
      }
      p.restore()
    }
    if (sec < 0) continue
    const u = sec / 3.74
    const fly = 1 - (1 - u) ** 4.7
    p.save()
    for (let i = 0; i < 58 * f.detail; i++) {
      const seed = i * 87 + Math.floor(hit * 100)
      const a = TAU * hash(seed) - 0.23 * u
      const reach = 0.48 + hash(seed + 1) * 0.54
      const px = x + cos(a) * (w * 0.64 + 139) * reach * fly
      const py = y + sin(a) * 594 * reach * fly + 431 * u * u - 140 * fly
      const alpha = gate(0.02, 0.954, 0.24, u) * (0.5 + hash(seed + 3) * 0.5)
      const size = s * (0.33 + 0.67 * hash(seed + 2))
      p.globalAlpha = alpha
      if (i % 4 === 0 && Math.abs(px - x) > w * 0.136 && py < 766) {
        musicPen(
          p,
          px,
          py,
          (26 + 15 * fly) * size,
          0.58 * sin(t * 1.35 + i),
          i % 3 ? sun : ice,
          i % 3 === 0,
        )
      } else glint(p, px, py, size * 16, honey, 0.88, u * 3)
    }
    p.restore()
  }
}

// In the last eight seconds of music, a flower opens around the disc
// of the sun. Its lines turn out to be the paths of the players' notes.
function goldenFlower(f: Frame) {
  const { t, pen: p, w, lean } = f
  const sec = t - finalChord
  if (sec < -0.51 || sec > 10.9) return
  const alpha = ease(-0.43, 1.56, sec) * (1 - ease(6.11, 9.12, sec))
  const reach = ease(-0.44, 4.36, sec)
  const open = 0.25 + 0.75 * reach
  const fold = 1 - 0.572 * ease(5.1, 10.84, sec)
  const far = min(1, w / 1210)
  const x = w * 0.5,
    y = 452
  const maxR = (331 + 26 * sin(sec * 1.173)) * open * fold
  const spin = 0.287 * ease(0, 8.61, sec) + 0.092 * sec
  const span = (a: number, r: number) => {
    const u = 1 + 0.088 * sin(a * 3 + spin)
    const core = min(33, r)
    return {
      x: x + cos(a) * (core + (r - core) * far * u),
      y: y + sin(a) * (core + (r - core) * (0.52 + 0.253 * far) * u),
    }
  }
  p.save()
  p.lineJoin = "round"
  p.lineCap = "round"
  p.globalAlpha = alpha
  for (let j = 0; j < 2; j++) {
    const count = j ? 12 : 18
    const radius = j ? 0.765 * maxR : maxR
    const dir = j ? -1 : 1
    const hue = j ? honey : sun
    const gap = TAU / count
    for (let i = 0; i < count; i++) {
      const a = gap * i + spin * (j ? -1 : 0.58)
      const distance = radius * (0.872 + 0.084 * cos(a * 6 - 1.11 * spin) + 0.055 * hash(i + 44))
      const point = (u: number) => {
        const r = sin(PI * u) ** 0.718
        const theta = a + dir * (u - 0.5) * gap * 1.63 + 0.161 * sin(r * PI + spin * 0.6) * dir
        return span(theta, 34 + distance * r)
      }
      p.beginPath()
      for (let k = 0; k <= 36; k++) {
        const q = point(k / 36)
        p.lineTo(q.x, q.y)
      }
      p.globalAlpha = alpha
      paint(p, tint(amber, 0.195), (j ? 3.7 : 4.41) * lean)
      paint(p, tint(hue, 0.804), (j ? 1.13 : 1.67) * lean)
      p.save()
      p.globalCompositeOperation = "lighter"
      const tip = point(0.5)
      const pulse = 0.5 + 0.5 * cos(t * 3.8 + 7.61 * i)
      glint(p, tip.x, tip.y, (j ? 9 : 15) * lean * (0.71 + pulse * 0.41), hue, 0.9, spin + a)
      for (let k = 0; k < 14 * f.detail; k++) {
        const u = (sec * 0.333 + hash(i * 79 + k) + 0.24) % 1
        const q = point(u)
        const sway = hash(k * 17 + 833) * 2 - 1
        const r = (2.97 + hash(i * 311 + k) * 7.25) * lean
        glow(p, q.x + 7 * sway, q.y - 13 * sway, r, k % 2 ? honey : ice, 0.733, k % 5 === 0)
      }
      p.restore()
      if (j === 0 && i % 3 === 1) {
        const bloom = gate(0.82, 7.61, 1.49, sec)
        const note = span(a - 0.161 * sin(spin * 0.6), 57 + distance)
        p.globalAlpha = alpha * bloom
        musicPen(p, note.x, note.y, 35 * lean * bloom, cos(a) * 0.33, ice, false)
      }
    }
  }
  // The outermost notes break free one by one and drift over the ridge.
  for (let i = 0; i < 23; i++) {
    const n = i * 63 + 92
    const age = sec - 2.937 - hash(n) * 2.09
    const u = clamp(age / 4.86)
    if (u === 0 || u === 1) continue
    const a = TAU * hash(n + 3) + spin * 0.615
    const dist = 218 + 429 * (1 - (1 - u) ** 1.39)
    const pos = span(a, dist * (0.788 + 0.51 * hash(n + 4)))
    const q = gate(0, 1, 0.263, u) * (0.72 + 0.28 * sin(2.78 * age + i))
    p.globalAlpha = q
    const yy = pos.y + u * u * 241
    const r = (12 + 19 * hash(n + 6)) * lean
    if (i % 3) musicPen(p, pos.x, yy, r, 0.53 * sin(3.21 * age + i), i % 4 ? sun : ice, i % 3 === 2)
    else glint(p, pos.x, yy, r, honey, 1, a + age)
  }
  p.restore()
  if (t > release - 2.01) afterglow(f)
}

// When the last sound recedes, a handful of sparks lift out of the flower.
// Their heights trace the first six pitches the flute gave us at dawn.
const opening = parts.flute.slice(0, 6)
function afterglow(f: Frame) {
  const { pen: p, w, t, lean } = f
  const intoSky = t - release
  const spacing = min(106, w * 0.127)
  const drift = ease(-1.424, 2.875, intoSky)
  p.save()
  for (const [i, n] of opening.entries()) {
    const age = intoSky + 1.93 - n.at * 0.341
    if (age <= 0) continue
    const lift = ease(0.03, 2.38, age)
    const star = ease(0.69, 1.53, age)
    const tail = 1 - ease(1.34 + 0.113 * i, 2.241 + 0.104 * i, intoSky)
    const rise = (83 - n.pitch) * 12
    const at = (u: number) => {
      const x = w * 0.5 + (i - 2.5) * spacing * (0.392 + 0.71 * u)
      const y = mix(367 - 43 * sin((PI * i) / 5), 209 + rise, u) - 83 * drift
      return {
        x: x + lean * 9 * cos(i + u * 5.2) * u + sin(0.9 * i + drift * 4) * 6,
        y: y - 33 * sin(u * PI),
      }
    }
    const here = at(lift)
    p.save()
    p.globalCompositeOperation = "lighter"
    for (let k = 0; k < 37; k++) {
      const v = k / 37
      const place = at(ease(0.03, 2.38, age - v * 0.855))
      const weight = (1 - v) * tail * (1 - ease(1.95, 3.39, age)) * ease(0, 1.37, age)
      glow(
        p,
        place.x + sin(33 * k) * 9 * v,
        place.y + cos(777 * k) * 8 * v,
        10 * lean,
        ice,
        0.61 * weight,
        k % 8 === 0,
      )
    }
    p.restore()
    const size = lean * (44 + 3 * sin(age * 3.1)) * star
    const disappear = ease(1.211 + 0.106 * i, 1.83 + 0.104 * i, intoSky)
    p.globalAlpha = tail
    glint(
      p,
      here.x,
      here.y,
      lean * (13 + 22 * disappear) * lift,
      honey,
      0.69 + 0.26 * disappear,
      age * 0.54,
    )
    if (size > 0.5)
      musicPen(
        p,
        here.x,
        here.y,
        size * (1 - disappear),
        0.109 + 0.16 * sin(age * 1.6 + i * 0.81),
        ice,
        false,
      )
  }
  p.restore()
}

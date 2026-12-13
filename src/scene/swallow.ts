import { birdsong, echoes } from "../music/home.ts"
import { colors, type Frame, glint, glow, type Pen, paint, tint } from "./canvas.ts"
import { clamp, cos, ease, gate, hash, mix, PI, sin, TAU } from "./math.ts"

// A swallow in side view. Shoulder, wrist and outer primaries beat with
// a small delay. The far wing foreshortens as the bird banks.
function wing(p: Pen, phase: number, bank: number, near: boolean, glide: number) {
  const sign = near ? 1 : -1
  const beat = mix(sin(phase), 0.27, glide)
  const tip = mix(sin(phase - 0.61), 0.38, glide)
  const bankY = bank * sign
  const wristX = 3 + sign * (7 + 5 * bank) + 9 * beat
  const wristY = -(beat * 0.74 + bankY) * 25
  const tipX = -38 - 14 * bankY + 9 * tip
  const tipY = -(0.94 * tip + bankY * 0.71) * 54
  const colour = p.createLinearGradient(-18, 0, tipX, tipY)
  colour.addColorStop(0, near ? "#283c53" : "#493d48")
  colour.addColorStop(0.55, near ? "#202943" : "#626675")
  colour.addColorStop(1, "#081d38")
  p.fillStyle = colour
  p.beginPath()
  p.moveTo(12, 1)
  p.quadraticCurveTo(wristX + 2, wristY * 0.72, wristX - 2, wristY)
  p.quadraticCurveTo(-15, tipY * 0.88, tipX, tipY)
  p.quadraticCurveTo(tipX + 10, tipY * 0.88, -16, wristY * 0.94 + bankY * 6)
  p.bezierCurveTo(-15, wristY * 0.41 + 4, -13, 4, -10, 5)
  p.closePath()
  p.fill()
  p.strokeStyle = near ? "#1017319e" : "#302f4488"
  p.lineWidth = 0.8
  p.stroke()
  p.beginPath()
  p.moveTo(11, 0)
  p.quadraticCurveTo(wristX + 2, wristY * 0.72, wristX - 2, wristY)
  p.quadraticCurveTo(-15, tipY * 0.88, tipX, tipY)
  p.quadraticCurveTo(-13, tipY * 0.79, wristX - 5, wristY * 0.87)
  p.closePath()
  p.fillStyle = near ? "#4a6686" : "#a68a7a"
  p.fill()
  p.beginPath()
  p.moveTo(-14, wristY * 0.44 + 4)
  p.quadraticCurveTo(-19, wristY * 0.95 + bankY * 5, tipX, tipY)
  p.strokeStyle = "#ffcb7c"
  p.lineWidth = 1.44
  p.stroke()
}
function bird(p: Pen, t: number, bank: number, phase: number, glide: number) {
  wing(p, phase, bank, false, glide)
  // Outer rectrices and the two flashes of white on the tail.
  p.fillStyle = "#13213a"
  const flick = 4 * sin(t * 4.8)
  for (const s of [-1, 1]) {
    p.beginPath()
    p.moveTo(-12, 1)
    p.quadraticCurveTo(-39, 2 + s * 9, -65, 3 + s * 24 * bank + flick)
    p.quadraticCurveTo(-44, 7 + s * 5, -25, 7)
    p.lineTo(-8, 4)
    p.fill()
    p.fillStyle = "#faf1d9"
    p.beginPath()
    p.moveTo(-27, 4 + s * 4)
    p.lineTo(-42, 6 + s * 10)
    p.lineTo(-31, 5 + s * 2)
    p.fill()
    p.fillStyle = "#13213a"
  }
  p.beginPath()
  p.moveTo(-34, 7)
  p.bezierCurveTo(-19, 3, -4, -9, 12, -7)
  p.bezierCurveTo(20, -16, 31, -12, 32, -7)
  p.lineTo(41, -4)
  p.lineTo(32, -2)
  p.bezierCurveTo(25, 2, 18, 14, 1, 11)
  p.quadraticCurveTo(-18, 6, -34, 7)
  p.fill()
  const belly = p.createLinearGradient(0, -1, 0, 12)
  belly.addColorStop(0, "#a4a8ae")
  belly.addColorStop(0.83, "#ffe7b0")
  belly.addColorStop(1, "#ffab40")
  p.fillStyle = belly
  p.beginPath()
  p.moveTo(-20, 5)
  p.quadraticCurveTo(-6, 6, 9, 0)
  p.lineTo(22, 4)
  p.quadraticCurveTo(12, 17, -20, 5)
  p.fill()
  p.fillStyle = "#e44223"
  p.beginPath()
  p.moveTo(18, 3)
  p.quadraticCurveTo(18, -3, 31, -3)
  p.lineTo(22, 6)
  p.fill()
  p.fillStyle = "#ffdf91"
  p.fillRect(26, -8, 2, 2)
  wing(p, phase + 0.047, bank, true, glide)
}

// Time, span, start, two control points, end, near and far apparent size.
const passes = [
  [19, 2.52, 0.62, 0.155, 0.74, 0.08, 0.91, 0.26, 1.14, -0.07, 91, 36],
  [19.03, 2.94, 0.546, 0.253, 0.73, 0.02, 0.98, 0.18, 1.07, 0.03, 66, 34],
  [22.62, 5.93, 1.12, 0.51, 0.75, 0.91, 0.48, 0.39, -0.15, 0.575, 39, 99],
  [23.1, 5.56, 1.07, 0.47, 0.74, 0.85, 0.48, 0.44, -0.16, 0.54, 31, 71],
  [31.94, 5.44, -0.12, 0.29, 0.17, -0.05, 0.42, 0.49, 1.21, 0.091, 65, 41],
  [32.35, 5.84, -0.09, 0.238, 0.22, -0.03, 0.39, 0.39, 1.17, 0.055, 43, 23],
  [39.9, 5.57, 0.04, 0.65, 0.46, 0.54, 0.64, 0.65, 0.96, 0.526, 13, 35],
  [40.27, 5.64, 0.01, 0.64, 0.44, 0.53, 0.618, 0.71, 0.99, 0.5, 16, 27],
  [57.53, 6.6, 1.1, 0.533, 0.8, 0.42, 0.54, 0.89, -0.12, 0.413, 26, 71],
  [74.57, 6.72, -0.16, 0.46, 0.36, 0.78, 0.62, 0.22, 1.02, 0.37, 21, 91],
  [74.92, 7.36, -0.16, 0.53, 0.34, 0.73, 0.64, 0.29, 1.07, 0.31, 18, 72],
  [75.24, 7.42, -0.19, 0.54, 0.44, 0.81, 0.61, 0.33, 1.07, 0.34, 13, 48],
  [2.67, 7.92, -0.1, 0.585, 0.28, 0.41, 0.69, 0.83, 1.15, 0.42, 32, 55],
  [3.19, 7.514, -0.07, 0.6, 0.34, 0.43, 0.65, 0.78, 1.17, 0.54, 24, 44],
  [11.56, 6.682, 1.08, 0.214, 0.79, 0.05, 0.391, 0.29, -0.16, 0.21, 61, 24],
  [12.42, 6.82, 1.085, 0.27, 0.68, 0.12, 0.43, 0.24, -0.21, 0.07, 54, 31],
  [86.35, 7.44, 0.053, 0.491, 0.24, 0.89, 0.67, 0.633, 1.24, 0.092, 18, 98],
  [105.01, 8.52, 1.06, 0.512, 0.71, 0.97, 0.32, 0.71, -0.18, 0.007, 22, 126],
  [117.04, 7.67, -0.1, 0.25, 0.23, 0.55, 0.72, 0.07, 1.13, 0.19, 46, 26],
  [117.48, 7.92, -0.11, 0.257, 0.16, 0.48, 0.77, 0.13, 1.11, 0.151, 35, 18],
  [137.21, 6.8, -0.138, 0.551, 0.173, 0.416, 0.77, 0.732, 1.1, 0.367, 21, 56],
  [154.42, 6.93, 1.06, 0.302, 0.67, 0.024, 0.59, 0.56, -0.11, 0.07, 51, 86],
  [155.11, 7.122, 1.12, 0.271, 0.67, 0.064, 0.53, 0.73, -0.11, 0.087, 36, 55],
  [201.12, 8.84, -0.09, 0.512, 0.219, 0.46, 0.567, 0.834, 1.15, 0.402, 39, 68],
  [202.07, 8.76, -0.07, 0.56, 0.27, 0.47, 0.579, 0.791, 1.18, 0.328, 21, 41],
  [223.64, 6.44, 0.399, 0.584, 0.414, 0.467, 0.58, 0.253, 1.2, -0.134, 8, 186],
  [224.16, 6.25, 0.408, 0.616, 0.438, 0.502, 0.59, 0.307, 1.23, 0.13, 7, 128],
]

function fly(
  f: Frame,
  x: number,
  y: number,
  heading: number,
  size: number,
  seed: number,
  alpha: number,
  lift = 0,
) {
  const { pen: p, t } = f
  const n = t + seed * 3.4
  const wave = (n * (4.22 + 0.48 * sin(seed)) + lift) * TAU
  const glide = ease(-0.35, 0.17, cos(n * 3.06)) * (1 - 0.83 * sin(lift * PI))
  const s = size * 0.01 * f.lean
  const sign = cos(heading) > 0 ? 1 : -1
  p.save()
  p.globalAlpha = clamp(alpha * (0.62 + size * 0.0048))
  p.translate(x, y + size * 0.025 * sin(wave - 0.86) * (1 - glide))
  p.rotate(sign === 1 ? heading : heading - PI)
  p.scale(s * sign, s)
  bird(p, t, 0.51 + 0.37 * sin(n * 2.7), wave, glide)
  p.restore()
}

function curve(a: number, b: number, c: number, d: number, u: number) {
  const v = 1 - u
  return a * v * v * v + 3 * b * v * v * u + 3 * c * v * u * u + d * u * u * u
}
export function swallows(f: Frame) {
  if (f.calm) return
  const { w, t } = f
  for (const [seed, [at, span, ax, ay, bx, by, cx, cy, dx, dy, a, b]] of passes.entries()) {
    const u = (t - at) / span
    if (u < 0 || u > 1) continue
    const x = (v: number) => w * curve(ax, bx, cx, dx, v)
    const y = (v: number) => 1000 * curve(ay, by, cy, dy, v)
    const heading = Math.atan2(y(u + 0.01) - y(u), x(u + 0.01) - x(u))
    fly(f, x(u), y(u), heading, mix(a, b, ease(0.07, 0.96, u)), seed, gate(0, 1, 0.12, u))
  }
  if (t > 50.28 && t < 57.3) {
    for (let i = 0; i < 15; i++) {
      const side = i % 2 ? 1 : -1
      const u = (t - 50.29 - hash(31 * i) * 1.12) / (4.6 + 0.88 * hash(i + 237))
      if (u <= 0 || u >= 1) continue
      const s = hash(i + 7)
      const theta = 0.15 + hash(i + 15) * 0.59
      const x = w * (0.5 + side * (0.56 + 0.31 * s) * u)
      const y = 1000 * (0.624 - theta * u - 0.121 * sin(u * PI) - s * 0.11)
      const heading = Math.atan2(-1000 * (theta + 0.38 * cos(u * PI)), w * side * (0.56 + 0.31 * s))
      fly(f, x, y, heading, 8 + (31 + s * 18) * u * u, 17 + i, gate(0, 1, 0.16, u))
    }
  }
}

// Each bird crosses the opening just as the
// flute's trill breaks, then spreads its wings and coasts out of shot.
const flightPaths = [
  // start height, height over the audience, exit, duration, direction, size
  [0.48, 0.599, 0.224, 2.14, 1, 147],
  [0.735, 0.562, 0.341, 2.24, -1, 125],
  [0.387, 0.622, 0.37, 2.15, 1, 177],
  [0.329, 0.572, 0.148, 2.32, -1, 148],
  [0.227, 0.645, 0.371, 2.2, -1, 149],
  [0.663, 0.565, 0.295, 2.09, 1, 163],
  [0.681, 0.621, 0.321, 2.49, 1, 128],
  [0.716, 0.587, 0.324, 2.54, 1, 122],
  [0.387, 0.599, 0.18, 2.91, -1, 103],
  [0.223, 0.593, 0.512, 2.38, -1, 132],
  [0.354, 0.562, -0.217, 2.79, -1, 119],
]
export function birdsInBloom(f: Frame) {
  const { t, pen: p, w, calm } = f
  if (calm || t < 169.11 || t > 193.56) return
  for (const [index, at] of [...birdsong, ...echoes].entries()) {
    const [startY, lowY, endY, span, s, size] = flightPaths[index]
    const u = (t - at + 0.46) / span
    if (u < 0 || u > 1) continue
    const x = (v: number) => w * (0.5 + s * (curve(-0.112, 0.201, 0.768, 1.129, v) - 0.5))
    const y = (v: number) => 1000 * curve(startY, lowY + 0.073, lowY + 0.065, endY, v)
    const theta = Math.atan2(y(u + 0.006) - y(u), x(u + 0.006) - x(u))
    const scale = (0.3 + 0.7 * sin(u * PI)) * size
    const call = ease(at - 0.08, at + 0.55, t)
    const ink = index < 8 ? colors.ice : colors.honey
    p.save()
    const alpha = gate(0, 1, 0.161, u)
    p.globalAlpha = alpha
    p.globalCompositeOperation = "lighter"
    const length = 0.214
    const trail = p.createLinearGradient(x(u), 0, x(u - length), 0)
    trail.addColorStop(0, tint(ink, 0.98))
    trail.addColorStop(1, tint(ink, 0))
    p.beginPath()
    for (let j = 0; j <= 32; j++) {
      const v = u - (length * j) / 32
      p.lineTo(x(v), y(v) + 0.23 * scale * sin(j * 0.147))
    }
    paint(p, trail, 2.63 * f.lean)
    for (let j = 0; j < 52 * f.detail; j++) {
      const v = hash(index * 53 + j)
      const n = u - (0.052 + 0.236 * v)
      const dy = hash(491 + j) * 2 - 1
      glow(
        p,
        x(n),
        y(n) + dy * v * scale * 0.43,
        (4.1 + 8 * hash(j * 14)) * f.lean,
        ink,
        0.88 * (1 - v),
        j % 4 === 0,
      )
    }
    glow(p, x(u), y(u), scale * 0.89, ink, 0.38)
    p.restore()
    fly(f, x(u), y(u), theta, scale, index * 79 + 14, alpha, call)
  }
}

export function fallingBlossoms(f: Frame) {
  const { t, pen: p, w, h, calm, lean } = f
  if (calm || t < 155.68 || t > 194.89) return
  const bloom = gate(155.68, 194.84, 3.54, t)
  const time = t - 152
  const wind = ease(168.89, 176, t) + ease(179.67, 184.56, t) + ease(186.63, 192.34, t)
  for (let i = 0; i < 83 * f.detail; i++) {
    const seed = 2107 + i * 83
    const u = (hash(seed) + time * (0.052 + 0.112 * hash(seed + 1))) % 1
    const v = TAU * (u + hash(seed + 2))
    const spin = v * 1.71 + wind + time * (0.63 + hash(seed + 3))
    const x =
      ((w * (hash(seed + 4) + 1.2 - 0.119 * wind - u * 0.098) + sin(v * 1.61 + wind) * 51) %
        (w + 80)) -
      40
    const y = h * (1.215 * u - 0.121) + 34 * sin(v * 1.93 + wind)
    const size = lean * (3.52 + hash(seed + 5) ** 4 * 16) * (0.69 + u * 0.44)
    const strength = gate(0, 1, 0.135, u) * bloom * (0.48 + 0.38 * hash(seed + 6))
    p.save()
    p.translate(x, y)
    p.rotate(0.82 * sin(spin) + spin * 0.67)
    p.globalAlpha = strength
    glow(p, 0, 0, size * 2.7, colors.honey, 0.23)
    p.scale(size, size * (0.22 + 0.56 * cos(spin * 0.89)))
    p.fillStyle = i % 8 ? "#fff9ec" : "#ffcf55"
    p.beginPath()
    p.moveTo(-1.28, -0.04)
    p.bezierCurveTo(-0.62, -1.23, 0.82, -1.17, 1.17, -0.37)
    p.lineTo(0.855, -0.126)
    p.quadraticCurveTo(1.47, 0.344, 0.521, 0.735)
    p.quadraticCurveTo(-0.18, 1, -1.28, -0.04)
    p.fill()
    p.fillStyle = "#ffaaa094"
    p.beginPath()
    p.moveTo(-1.28, -0.04)
    p.quadraticCurveTo(-0.311, -0.56, 0.444, 0.097)
    p.quadraticCurveTo(-0.43, -0.167, -1.28, -0.04)
    p.fill()
    p.restore()
  }
  if (t >= 191.74) {
    const u = ease(191.75, 193.5, t),
      q = gate(191.74, 194.819, 0.74, t)
    const x = w * (0.5 - 0.174 * (1 - u)),
      y = 448 - 56 * sin(u * PI)
    p.save()
    p.globalCompositeOperation = "lighter"
    glint(p, x, y, q * 46 * lean, colors.honey, 1, time * 0.9)
    p.restore()
  }
}

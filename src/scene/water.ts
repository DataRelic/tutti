import { calls, cascades } from "../music/falls.ts"
import { parts } from "../music/score.ts"
import { colors, type Frame, glint, glow, paint, tint } from "./canvas.ts"
import { project } from "./direction.ts"
import { bell, clamp, cos, gate, hash, max, min, mix, PI, sin, TAU } from "./math.ts"

const { ice, pearl, sun, amber, honey } = colors
const plucks = parts.strings.filter((n) => n.touch === "pluck")
let mirror: HTMLCanvasElement | undefined

// Reflect the models drawn THIS frame. Slice the reflection into narrow
// wavelets on a much smaller surface, doing only one transfer from the GPU.
export function water(
  f: Frame,
  figures: HTMLCanvasElement,
  horizon: number,
  weight: number,
  late: boolean,
) {
  const { pen: p, w, h, t, calm } = f
  const time = calm ? 0 : t
  const line = clamp(horizon, 473, 1000)
  if (line >= h - 2) return
  if (!mirror) mirror = document.createElement("canvas")
  const hh = 360,
    ww = Math.round((hh * w) / h)
  if (mirror.width !== ww || mirror.height !== hh) {
    mirror.width = ww
    mirror.height = hh
  }
  const ctx = mirror.getContext("2d")
  if (ctx) {
    ctx.clearRect(0, 0, ww, hh)
    ctx.drawImage(figures, 0, 0, ww, hh)
    p.save()
    p.translate(0, line)
    p.scale(1, -1)
    const depth = 0.56
    const dy = calm ? 8 : 4
    for (let y = 0; y < min(line * depth, h - line); y += dy) {
      const a = y / (line * depth)
      const dx =
        (3.4 + 16 * a) * (sin(0.19 * y + 3 * time) * 0.71 + 0.29 * sin(0.531 * y - 3.71 * time))
      const y0 = ((line - (y + dy) / depth) * hh) / 1000
      p.globalAlpha = weight * (0.361 - 0.237 * a) * (0.81 + 0.19 * cos(y * 2.744 - 0.79 * time))
      p.drawImage(mirror, 0, y0, ww, ((dy + 0.48) * hh) / 1000 / depth, dx, -y - dy, w, dy + 0.48)
    }
    p.restore()
  }
  p.save()
  p.globalCompositeOperation = "lighter"
  for (let i = 0; i < 195 * f.detail; i++) {
    const k = i * 41 + 310
    const u = hash(k)
    const drift = 16 * sin(time * 0.89 + i)
    const x = (0.5 + (hash(k + 1) - 0.5) * (i % 4 ? 1.05 : 0.39)) * w + drift
    const y = line + u * (h - line) + sin(time * 2.7 + i) * u
    const width = (2 + u * 26) * (0.27 + 0.77 * hash(k + 2)) * (0.82 + 0.24 * sin(time * 1.013 + i))
    const flash = 0.5 + 0.5 * sin(time * (1.73 + hash(k + 3) * 2.71) + i * 0.89)
    p.globalAlpha = weight * (0.15 + 0.34 * flash)
    p.fillStyle = i % 3 ? "#ffedab" : "#dcf8ff"
    p.fillRect(x, y, width, 0.83 + 1.66 * flash)
    if (i % 11 === 1 && flash > 0.73)
      glint(p, x, y, 4 + 10 * flash, late ? pearl : sun, (flash - 0.73) * 3.2)
  }
  p.restore()
  if (calm) return
  if (late)
    for (const n of plucks) {
      const age = t - n.at
      if (age < 0 || age >= 2.45) continue
      const x = w * (0.59 + 0.229 * hash(n.at * 1111))
      const y = line + (h - line) * (0.181 + 0.328 * hash(n.at * 567))
      ripple(f, x, y, age, weight, 1.3)
    }
  if (!late)
    for (const n of parts.flute) {
      if (n.at > 8.6) break
      const age = t - n.at
      if (age < 0 || age >= 2.45 || n.index % 2 === 1) continue
      const x = w * (0.531 + 0.022 * (n.pitch - 82) + 0.046 * hash(n.at * 64))
      const y = line + 0.291 * (h - line)
      ripple(f, x, y, age, weight * 0.76, 0.82)
    }
}

function ripple(f: Frame, x: number, y: number, age: number, alpha: number, force: number) {
  const { pen: p, lean } = f
  p.save()
  p.translate(x, y)
  p.lineCap = "round"
  for (let i = 0; i < 3; i++) {
    const u = (age - i * 0.155) / 2.16
    if (u <= 0 || u >= 1) continue
    const radius = lean * force * (12 + 226 * (1 - (1 - u) ** 1.62))
    const opacity = alpha * (1 - u) ** 1.63 * (1 - i * 0.17)
    p.beginPath()
    p.ellipse(0, 0, radius, radius * 0.131, 0, 0, TAU)
    paint(p, tint("5,77,122", opacity * 0.63), 3.7 * lean)
    p.beginPath()
    p.ellipse(0, -1.59, radius, radius * 0.131, 0, 0, TAU)
    paint(p, tint(pearl, opacity), 2.6 * lean)
    p.beginPath()
    p.ellipse(0, -2, radius, radius * 0.131, 0, PI * 0.793, PI * 1.187)
    paint(p, tint(sun, opacity), 3.87 * lean)
  }
  p.globalCompositeOperation = "lighter"
  if (age < 0.4) {
    const u = age / 0.4
    p.globalAlpha = (1 - u) * alpha
    glint(p, 0, -2, 32 * lean, honey, 1)
    for (let i = 0; i < 14; i++) {
      const a = hash(i + 37)
      const dx = (a - 0.5) * 162 * u * lean
      const dy = -4 * force * (19 + 39 * hash(i + 95)) * u * (1 - u)
      glow(p, dx, dy, (4 + 7 * a) * lean, i % 2 ? sun : ice, 0.9, true)
    }
  }
  p.restore()
}

export function stringLights(f: Frame) {
  const { t, poses, lean, pen: p } = f
  for (const a of poses) {
    const player = a.role === "violin" ? "strings" : a.role
    if (player !== "strings" && player !== "cello" && player !== "doubleBass") continue
    const n = parts[player].findLast((v) => v.at <= t && v.touch === "pluck")
    if (!n || t > n.at + 0.66) continue
    const age = t - n.at
    const slow = a.role === "doubleBass" ? 0.62 : a.role === "cello" ? 0.79 : 1
    const strength = Math.exp(-6.348 * age * slow)
    const contact = project(a, [-5, -38, 55], f.w, f.h)
    p.save()
    p.globalCompositeOperation = "lighter"
    p.globalAlpha = strength
    if (!f.calm)
      for (const s of [-1, 0, 1]) {
        p.beginPath()
        for (let i = 0; i <= 26; i++) {
          const u = i / 26
          const ring = sin(PI * u) * sin(age * TAU * slow * 11.3 + s * 0.94)
          const point = project(
            a,
            [-5.5 + 2.85 * u + 13 * ring * strength, -133 + 330 * u, 66 - 40 * u],
            f.w,
            f.h,
          )
          p.lineTo(point.x, point.y)
        }
        paint(p, tint(s === 0 ? sun : ice, s === 0 ? 0.97 : 0.58), lean * 2.57)
      }
    glint(p, contact.x, contact.y, 37 * lean, honey, 1, 1.75 * age)
    glow(p, contact.x, contact.y, 103 * lean, amber, 0.74)
    p.restore()
  }
}

// Hand-traced lips and splash pools in each painting, in plate coordinates.
const lips = [
  [
    [0.095, 0.312, 0.13, 0.718, 0.018],
    [0.199, 0.443, 0.221, 0.785, 0.013],
    [0.906, 0.259, 0.799, 0.764, 0.046],
  ],
  [
    [0.088, 0.346, 0.113, 0.717, 0.036],
    [0.236, 0.453, 0.266, 0.756, 0.018],
    [0.935, 0.34, 0.791, 0.756, 0.066],
  ],
]

export function rapids(
  f: Frame,
  box: { x: number; y: number; width: number; height: number },
  tall: boolean,
  alpha: number,
) {
  const { pen: p, t, calm } = f
  if (calm || alpha < 0.004) return
  const swell = cascades.reduce((u, at) => u + bell(at + 0.71, 1.56, t), 0)
  const burst = calls.reduce((u, at) => u + bell(at + 0.17, 0.336, t), 0)
  const power = 0.53 + 0.42 * burst + 0.64 * swell
  const stroke = box.height * 0.001 * f.lean
  p.save()
  p.globalCompositeOperation = "lighter"
  for (const [j, [ux, uy, vx, vy, radius]] of lips[tall ? 1 : 0].entries()) {
    const x = box.x + ux * box.width,
      y = box.y + uy * box.height
    const foot = box.x + vx * box.width,
      tail = box.y + vy * box.height
    const width = radius * box.width
    if (max(x, foot) < -width * 2 || min(x, foot) > f.w + width * 2) continue
    const streams = 54 * f.detail * (j === 2 ? 1.5 : 1)
    for (let i = 0; i < streams; i++) {
      const seed = i * 23 + j * 730 + 141
      const u = (hash(seed) + t * (0.68 + hash(seed + 1) * 0.42)) % 1
      const off = hash(seed + 2) - 0.5
      const a = clamp(1.46 * u - 0.51 * u * u + 0.035 * sin(16 * u))
      const dx = mix(x, foot, a) + off * width * (0.69 + 0.99 * u) + sin(seed + 4 * u) * 5
      const dy = mix(y, tail, 0.082 * u + 0.918 * u * u)
      const length = stroke * (6 + hash(seed + 3) * 57) * (u + 0.09)
      p.globalAlpha = alpha * gate(0, 1, 0.15, u) * (0.093 + 0.244 * hash(seed + 4))
      p.fillStyle = i % 5 ? "#cbefff" : "#ffdcac"
      p.beginPath()
      p.moveTo(dx, dy)
      p.lineTo(dx + 2.15 * stroke, dy - 1)
      p.lineTo(dx + (length * (foot - x) * 0.39) / (tail - y), dy + length)
      p.fill()
    }
    for (let i = 0; i < 15 * f.detail; i++) {
      const seed = 772 * j + i * 26
      const u = (hash(seed + 2) + t * (0.22 + 0.25 * hash(seed))) % 1
      const x = foot + (hash(seed + 3) - 0.5) * width * 3.1 + (j === 2 ? -47 : 47) * u
      const y = tail - u * (84 + 107 * hash(seed + 7)) * power
      p.globalAlpha = alpha * gate(0, 1, 0.4, u)
      glow(p, x, y, stroke * (31 + 67 * u), pearl, 0.118)
    }
  }
  p.restore()
  for (const at of [...calls, ...cascades]) {
    const u = t - at
    if (u < 0 || u > 3.74) continue
    const large = cascades.includes(at)
    for (const s of [-1, 1]) spray(f, s, u, alpha, large, Math.round(at * 41))
  }
  prism(f, alpha)
}

// Parabolic jets. Eject a second, slower fan on the accented downbeats.
function spray(f: Frame, s: number, age: number, amount: number, big: boolean, seed: number) {
  const { pen: p, w, lean } = f
  const n = (big ? 161 : 82) * f.detail
  const x0 = w * (s === -1 ? 0.124 : 0.876)
  const y0 = 778
  const speed = big ? 1018 : 814
  const g = big ? 875 : 966
  const width = min(1, w / 1397)
  p.save()
  p.globalCompositeOperation = "lighter"
  for (let i = 0; i < n; i++) {
    const k = seed + 33 * i + 71 * s
    const t = age - hash(k) * 0.226
    if (t < 0) continue
    const v = speed * (0.38 + 0.762 * hash(k + 1))
    const u = clamp((t * g) / (v * 2))
    if (u >= 1) continue
    const vx = (hash(k + 2) - 0.41) * -s * 781 * width
    const x = x0 + t * vx + 41 * width * (hash(k + 3) - 0.5)
    const y = y0 - v * t + 0.5 * g * t * t
    const r = (1.34 + 5.73 * hash(k + 4) ** 3) * lean
    p.globalAlpha = amount * gate(0, 1, 0.143, u) * (0.54 + 0.43 * hash(k + 5))
    if (i % 9 === 1) glint(p, x, y, 3.8 * r, i % 3 ? ice : honey, 0.92, t * 0.61)
    else {
      p.beginPath()
      p.moveTo(x - vx * 0.042, y + (v - g * t) * 0.042)
      p.lineTo(x, y)
      paint(p, tint(i % 4 ? ice : honey, 0.46), r * 0.63)
      glow(p, x, y, r * 3.1, i % 3 ? ice : amber, 0.78)
      p.fillStyle = "#fffff8"
      p.fillRect(x - r * 0.5, y - r * 0.5, r, r)
    }
  }
  p.restore()
}

function prism(f: Frame, amount: number) {
  const { pen: p, t, w } = f
  const reveal = gate(93.23, 98.595, 1.34, t) + gate(113.66, 123.134, 2.52, t)
  if (reveal <= 0) return
  p.save()
  p.translate(w * 0.5, 804)
  p.scale(w / 1528, 1)
  const r = 674 + 32 * reveal
  const arc = p.createRadialGradient(0, 0, r - 54, 0, 0, r + 43)
  ;[
    "#7b66ff00",
    "#995bffa1",
    "#1586ffc1",
    "#00efcb99",
    "#fff237cd",
    "#ff8c339e",
    "#ff3a7690",
    "#ff3a7600",
  ].forEach((color, i) => {
    arc.addColorStop(i / 7, color)
  })
  p.globalAlpha = amount * reveal * 0.451
  p.fillStyle = arc
  p.fillRect(-805, -801, 1610, 801)
  p.globalCompositeOperation = "lighter"
  p.beginPath()
  p.arc(0, 0, r + 51, -PI, 0)
  paint(p, tint(pearl, 0.33), 2.27)
  p.restore()
}

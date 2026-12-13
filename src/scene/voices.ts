import { downbeat, exchange, lastNote, type Note, type Player, parts } from "../music/score.ts"
import { colors, type Frame, glint, glow, type Pen, paint, tint } from "./canvas.ts"
import { melody, type Pose, project, voice } from "./direction.ts"
import { rollPhase } from "./gesture.ts"
import {
  clamp,
  cos,
  ease,
  gate,
  hash,
  linear,
  min,
  mix,
  PI,
  type Point,
  sin,
  TAU,
  type V3,
} from "./math.ts"

const { ice, amber, honey, pink, sun, rose } = colors
const palette: Record<Player, string> = {
  flute: ice,
  clarinet: "101,249,191",
  cello: honey,
  doubleBass: amber,
  oboe: rose,
  viola: honey,
  bassoon: amber,
  strings: honey,
  horn: amber,
  trumpet: sun,
  timpani: pink,
}
// These windows govern the length of the visible note trails. The
// articulation, the flare at the source and each note use the performance.
const script: Record<string, [number, number][]> = {
  brass: [
    [82.62, 84.31],
    [85.22, 86.94],
    [103.136, 104.85],
    [105.77, 107.461],
  ],
  silver: [
    [-0.12, 8.94],
    [19.48, 28.98],
    [exchange - 0.15, 42.53],
    [44.56, 46.23],
    [47.03, 48.89],
    [133.05, 137.46],
    [170.28, 175.99],
    [181.472, 184.51],
    [186.87, 188.52],
    [189.32, 191.11],
    [199.98, 205.79],
  ],
  reed: [
    [9.85, 18.86],
    [29.78, 38.93],
    [42.11, 44.94],
    [45.8, 47.46],
    [48.44, downbeat],
    [138.74, 152.705],
  ],
  pickup: [
    [8.39, 10.19],
    [28.25, 30.22],
  ],
  bass: [
    [18.31, 20.13],
    [38.4, exchange + 0.25],
    [58.79, 60.48],
    [83.94, 85.57],
    [86.62, 88.18],
    [104.49, 106.07],
    [107.11, 108.65],
    [205.313, 211.76],
  ],
  first: [
    [downbeat, 59.41],
    [60.14, 78.01],
    [82.61, 84.247],
    [85.29, 86.84],
    [87.84, 98.71],
    [103.2, 104.81],
    [105.82, 107.39],
    [108.37, 123.51],
    [158.05, 163.96],
    [211.11, 217.91],
  ],
  low: [
    [60.12, 66],
    [77.52, 82.942],
    [98.249, 103.658],
    [137.78, 145.71],
  ],
  leftHorn: [
    [123.28, 133.48],
    [152.48, 158.4],
    [194.44, 199.9],
  ],
  ebony: [
    [133.02, 138.16],
    [163.495, 170.657],
    [175.557, 181.757],
    [184.163, 187.31],
    [188.128, 189.799],
    [190.76, 192.34],
  ],
}
const voicesOnStage = Object.keys(script)

export function musicPen(
  p: Pen,
  x: number,
  y: number,
  size: number,
  angle: number,
  hue: string,
  double: boolean,
) {
  // A tilted notehead and a tapered flag. Keep the centre bright even
  // where the flight path crosses a sunlit cloud.
  p.save()
  glow(p, x, y, size * 1.14, hue, 0.63)
  p.translate(x, y)
  p.rotate(angle)
  p.scale(size, size)
  p.lineWidth = 0.024
  p.strokeStyle = hue === ice ? "#03406aa4" : "#a834177d"
  p.fillStyle = hue === ice ? "#edffff" : hue === rose ? "#fff1c4" : "#fff7b2"
  p.beginPath()
  p.ellipse(-0.069, 0.329, 0.21, 0.139, -0.51, 0, TAU)
  p.moveTo(0.078, 0.313)
  p.lineTo(0.078, -0.473)
  if (double) {
    p.lineTo(0.58, -0.605)
    p.lineTo(0.58, 0.142)
    p.lineTo(0.529, 0.142)
    p.lineTo(0.529, -0.45)
    p.lineTo(0.133, -0.34)
    p.lineTo(0.133, 0.313)
    p.closePath()
    p.moveTo(0.6, 0.17)
    p.ellipse(0.39, 0.17, 0.212, 0.14, -0.51, 0, TAU)
  } else {
    p.bezierCurveTo(0.189, -0.333, 0.548, -0.237, 0.283, 0.084)
    p.bezierCurveTo(0.418, -0.172, 0.198, -0.191, 0.134, -0.239)
    p.lineTo(0.134, 0.313)
    p.closePath()
  }
  p.stroke()
  p.fill()
  p.restore()
}

function sounding(p: Pose, t: number): V3 {
  const note = lastNote(voice(p.role), t)
  switch (p.role) {
    case "flute": {
      const current = note?.pitch ?? 84
      const prior = note ? (lastNote("flute", note.at - 0.005)?.pitch ?? current) : current
      const pitch = note ? mix(prior, current, ease(note.at, note.at + 0.122, t)) : 84
      return [5, -86 + (pitch - 84) * 14, 22]
    }
    case "clarinet":
    case "oboe":
      return [0, -331, 4]
    case "doubleBass":
    case "violin":
    case "viola":
    case "cello":
      return note?.touch === "pluck" ? [-5, -38, 55] : [3, -110, 71]
    case "bassoon":
      return [-12, 312, 0]
    case "horn":
      return [164, -205, 0]
    case "trumpet":
      return [273, -87, 0]
    case "timpani":
      return [0, 76, 34]
  }
}

function at(f: Frame, a: Pose, local: V3) {
  return project(a, local, f.w, f.h)
}

function altitude(n: Note) {
  const root =
    n.player === "flute"
      ? 84
      : n.player === "oboe" || n.player === "clarinet"
        ? 73
        : n.player === "strings"
          ? 82
          : 60
  return clamp((n.pitch - root) * 0.18, -1, 1)
}

export function lightsBehind(f: Frame) {
  const { pen: p, poses, t, w, h, calm } = f
  p.save()
  p.globalCompositeOperation = "lighter"
  for (const a of poses) {
    if (a.focus < 0.26) continue
    const light = palette[voice(a.role)]
    const amount = (0.14 + 0.13 * a.power) * a.focus
    const radius = a.length * h * 0.336
    glow(p, w * a.x, h * a.y, radius, light, amount)
    if (a.role === "flute" || a.role === "oboe" || a.role === "clarinet" || a.role === "bassoon") {
      const centre = at(f, a, sounding(a, t))
      glow(p, centre.x, centre.y, radius * 0.553, light, amount * 1.8)
    }
  }
  const moving = calm ? 0 : t
  const breeze = 1.6 * gate(47, 120, 4, t) + 0.33
  for (let i = 0; i < 148 * f.detail; i++) {
    const seed = 1000 + i * 13
    const u = (hash(seed) + moving * (0.018 + hash(seed + 1) * 0.025)) % 1
    const x =
      ((hash(seed + 2) * w + moving * (8 + hash(seed + 3) * 17) + 30 * sin(u * 7) + w) % (w + 50)) -
      25
    const y = h * (1 - u)
    const r = (0.69 + hash(seed + 4) ** 3 * 2.35) * f.lean
    const twinkle = (0.36 + 0.32 * sin(4 * hash(seed + 5) * moving + i * 2.2)) * gate(0, 1, 0.28, u)
    p.globalAlpha = clamp(twinkle * (0.58 + 0.44 * breeze))
    if (i % 9 === 1) glow(p, x, y, 4.7 * r, amber, 0.67, true)
    else {
      p.fillStyle = i % 3 ? "#ffdd8a" : "#fff2e4"
      p.fillRect(x, y, r, r)
    }
  }
  p.restore()
}

type Flight = (age: number, offset: number) => Point

function flight(f: Frame, actor: Pose, origin: Point): Flight {
  const { t, w, h } = f
  const span = min(w * 0.79, h) * actor.length
  const air = mix(0.7, 1, ease(0.45, 1.25, w / h))
  const pathTime = f.calm ? 2 : t
  if (actor.role === "flute") {
    // The spiral grows out of the open cups and travels around the tube,
    // unfurling into a broad arc high in the air as the phrase ends.
    return (u, v) => {
      const wind = TAU * (u * 0.94 - 0.09) + 0.53 * sin(pathTime * 0.81)
      const radius = (64 + 20 * cos(wind * 0.67)) * ease(0, 0.28, u) + 14
      const x = radius * sin(wind) + 45 * u + 11 * sin(PI * u + pathTime * 0.55)
      const pos = at(f, actor, [x, -87 + 435 * u, 23 + radius * cos(wind) * 0.86])
      const uncurl = ease(0.53, 1, u)
      return {
        x: mix(origin.x, pos.x, ease(0, 0.22, u)) - uncurl * span * 0.11 + v * 1.2 * sin(PI * u),
        y: mix(origin.y, pos.y, ease(0, 0.22, u)) - uncurl * span * 0.31 + v,
      }
    }
  }
  if (actor.role === "trumpet") {
    const run = min(0.432 * w, 773)
    return (u, v) => ({
      x: origin.x + run * (u + 0.067 * sin(2 * PI * u)),
      y: origin.y + run * (0.18 * u - 0.063 * sin(PI * u * 3 + sin(pathTime) * u)) + v,
    })
  }
  if (actor.role === "horn") {
    // Brass flares out along the rim, then follows the contour of the lake.
    const d = min(w * 0.537, h * 0.777)
    return (u, v) => ({
      x: origin.x + d * (0.796 * u - 0.131 * sin(u * TAU * 1.117)) + 0.17 * v,
      y:
        origin.y +
        d * (0.153 * sin(4 * PI * u) * sin(PI * u) - 0.494 * u + 0.062 * sin(pathTime * 0.61) * u) +
        v,
    })
  }
  if (actor.role === "clarinet") {
    return (u, v) => {
      const turn = u * TAU * 1.67 + 0.26 * sin(pathTime * 0.96)
      const reach = ease(0, 0.15, u)
      const ring = reach * (68 + u * 41) * air
      const pos = at(f, actor, [sin(turn) * ring, -330 + 645 * u, cos(turn) * ring])
      return { x: pos.x + v * 0.78 * sin(TAU * u), y: pos.y + v - u * u * span * 0.123 }
    }
  }
  if (actor.role === "oboe") {
    return (u, v) => {
      const s = min(w * 0.83, span * 0.99)
      const lift = sin(PI * u) * 0.043 * cos(0.91 * pathTime)
      return {
        x:
          origin.x +
          s *
            (0.97 * u -
              0.064 * sin(TAU * u * 1.87) +
              lift +
              u * 0.06 * sin(u * 8 + pathTime * 0.6)) +
          v * 0.22,
        y:
          origin.y +
          span *
            air *
            (0.082 * sin(u * PI * 1.63) - 0.36 * u - 0.073 * sin(PI * u * 3) * u + lift * 0.41) +
          v,
      }
    }
  }
  if (actor.role === "bassoon") {
    return (u, v) => ({
      x: origin.x - span * (0.61 * u + 0.035 * sin(TAU * u * 1.57)),
      y:
        origin.y +
        span *
          ((t > 204 ? -0.061 : -0.125) * sin(TAU * u) + 0.18 * u - 0.076 * sin(4 * PI * u) * u) +
        v,
    })
  }
  if (actor.role === "viola") {
    return (u, v) => ({
      x: origin.x + span * (0.77 * u + 0.097 * sin(5 * u)),
      y: origin.y + span * (-0.32 * u - 0.199 * sin(5.3 * u + sin(pathTime) * 0.19)) + v,
    })
  }
  const sign = t > 77.41 ? (actor.x > 0.5 ? -1 : 1) : actor.role === "cello" ? -1 : 1
  const side = Math.max(h * 0.4, min(w * 0.67, span * 0.99))
  return (u, v) => {
    const phase = 2.3 * PI * u - 0.77 * sin(pathTime * 1.7)
    return {
      x: origin.x + sign * side * (0.98 * u - 0.081 * sin(TAU * u)) + 0.42 * v,
      y: origin.y + side * ((0.26 * sin(phase) - 0.13) * sin(PI * u) - u * 0.25) + v,
    }
  }
}

function trace(p: Pen, route: Flight, light: string, radius: number, alpha: number, flow: number) {
  p.save()
  p.lineCap = "round"
  p.lineJoin = "round"
  p.globalAlpha *= alpha
  p.globalCompositeOperation = "lighter"
  const a = route(0.52, 0),
    b = route(1, 0)
  const gradient = p.createLinearGradient(a.x, a.y, b.x, b.y)
  gradient.addColorStop(0, tint(light, 0.87))
  gradient.addColorStop(0.85, tint(light, 0.33))
  gradient.addColorStop(1, tint(light, 0))
  for (let lane = 0; lane < 5; lane++) {
    const main = lane === 0
    p.beginPath()
    for (let i = 0; i <= 64; i++) {
      const u = i / 64
      const twist =
        (lane % 2 ? 1 : -1) * lane * 4.4 * sin(u * 13 + flow + lane * 1.12) * sin(u * PI)
      const q = route(u, twist * radius)
      if (!i) p.moveTo(q.x, q.y)
      else p.lineTo(q.x, q.y)
    }
    p.strokeStyle = gradient
    p.save()
    if (main) {
      p.globalAlpha *= 0.084
      p.lineWidth = 17 * radius
      p.stroke()
      p.globalAlpha *= 2.26
      p.lineWidth = 6.1 * radius
      p.stroke()
    }
    p.restore()
    p.save()
    p.globalAlpha *= main ? 0.94 : 0.49
    p.lineWidth = (main ? 1.93 : 0.96) * radius
    p.stroke()
    p.restore()
  }
  p.restore()
}

function stream(f: Frame, a: Pose, strength: number) {
  const { pen: p, t, calm, lean } = f
  const player = voice(a.role)
  const light = palette[player]
  const origin = at(f, a, sounding(a, t))
  const route = flight(f, a, origin)
  const spectral = calm ? 0.45 : 1
  const relative = min(1, a.length * 1.28)
  const size = lean * (0.59 + 0.45 * relative)
  const life =
    (player === "cello" || player === "strings" ? 2.56 : player === "flute" ? 3.63 : 3.24) *
    (a.role === "viola" || a.role === "bassoon" || a.role === "trumpet" ? 0.54 : 1)
  const strengthNow = strength * (0.42 + 0.58 * a.focus)
  const alpha = strengthNow * spectral
  const tFlow = calm ? 0 : t
  if (!calm) trace(p, route, light, size, alpha, tFlow * 1.6)
  p.save()
  p.globalAlpha = strengthNow
  p.globalCompositeOperation = "lighter"
  const step = player === "strings" ? 1.5 : 1
  const spark = player === "strings" ? honey : light
  for (let i = 0; i < step * 245 * f.detail && !calm; i++) {
    const seed = i * 17 + 142
    const u = (hash(seed) + (tFlow / life) * (0.68 + 0.46 * hash(seed + 2))) % 1
    const age = gate(0, 1, 0.14, u)
    const v = hash(seed + 4) - 0.5
    const offset = v * hash(seed + 7) ** 2 * 99 * size * (0.32 + u * 1.41)
    const q = route(u, offset)
    const x = q.x + sin(tFlow * 1.5 + seed) * 9 * u
    const y = q.y + 7 * u * cos(tFlow * 1.81 + seed)
    const r = (1.02 + 2.99 * hash(seed + 9) ** 2) * size
    const twinkle = age * (0.57 + 0.43 * sin(tFlow * 5.7 + i))
    if (i % 6 === 0) {
      p.globalAlpha = alpha
      glow(p, x, y, r * 5, spark, twinkle, true)
    } else {
      p.fillStyle = i % 3 === 0 ? "#ffe09a" : "#fffddc"
      p.globalAlpha = twinkle * alpha
      p.fillRect(x, y, r, r)
    }
  }
  p.globalAlpha = alpha
  if (activeStrength(a, t) > 0.52) {
    const glowSize = clamp(0.65 + a.power * 0.46, 0.2, 1.21)
    glow(p, origin.x, origin.y, size * 107, light, 0.38 * glowSize)
    glint(p, origin.x, origin.y, size * (18 + 22 * a.power), spark, glowSize, 0.42 * tFlow)
  }
  p.restore()

  for (const note of parts[player]) {
    const age = (t - note.at) / life
    if (age < 0 || age > 1 || note.emphasis < 0.42) continue
    if (player === "cello" && t < 77.4 && note.index % 2 !== 0) continue
    if (t > 137 && note.at < 137.85 && a.role === "oboe") continue
    if (player === "strings" && t > 72.5 && note.index % 2 && age > 0.37) continue
    const u = calm ? 0.05 : 1 - (1 - age) ** 1.17
    const velocity = note.emphasis
    const q = route(
      u,
      (-altitude(note) * 21 + sin(note.pitch * 4 + age * 7) * 9) * size * ease(0, 0.18, u),
    )
    const play =
      gate(0, 1, 0.081, age) * (1 - ease(0.63, 1, age)) * (calm ? 1 - ease(0.03, 0.07, age) : 1)
    if (play <= 0.018) continue
    const radius = (22 + 18 * velocity + 5 * sin(note.pitch)) * size * (1.16 - u * 0.38)
    const angle = 0.29 * sin(tFlow * 1.82 + note.at * 4.7) + 0.15
    p.save()
    p.globalAlpha = strengthNow * play
    musicPen(p, q.x, q.y, radius, angle, light, note.index === 0 && player !== "strings")
    p.restore()
  }
}

function activeStrength(a: Pose, t: number) {
  const current = voice(a.role)
  if (current === "strings" || current === "cello") return a.focus
  return melody(t) === current ? 1 : 0.47
}

// A single star leads the eye to the next attack. Passes are cued a
// fraction early so it lands on the incoming player's first sound.
const handoffs: [number, string, string, number][] = [
  [8.52, "silver", "pickup", 0.64],
  [9.965, "pickup", "reed", 0.68],
  [18.48, "reed", "bass", 0.62],
  [19.72, "bass", "silver", 0.639],
  [28.39, "silver", "pickup", 0.51],
  [29.91, "pickup", "reed", 0.72],
  [38.53, "reed", "bass", 0.62],
  [exchange, "bass", "silver", 0.68],
  [42.25, "silver", "reed", 0.63],
  [44.72, "reed", "silver", 0.58],
  [45.96, "silver", "reed", 0.46],
  [47.2, "reed", "silver", 0.46],
  [48.57, "silver", "reed", 0.49],
  [49.91, "reed", "roll", 0.59],
  [58.91, "first", "bass", 0.55],
  [60.34, "bass", "low", 0.72],
  [65.31, "low", "first", 0.59],
  [77.74, "first", "low", 0.72],
  [82.78, "low", "brass", 0.63],
  [84.1, "brass", "bass", 0.551],
  [85.43, "bass", "brass", 0.614],
  [86.71, "brass", "bass", 0.6],
  [88, "bass", "first", 0.59],
  [98.38, "first", "low", 0.708],
  [103.3, "low", "brass", 0.657],
  [104.62, "brass", "bass", 0.596],
  [105.97, "bass", "brass", 0.65],
  [107.26, "brass", "bass", 0.68],
  [108.54, "bass", "first", 0.568],
  [123.45, "first", "leftHorn", 1.01],
  [133.16, "leftHorn", "silver", 0.94],
  [137.925, "ebony", "low", 0.7],
  [145.22, "low", "reed", 0.674],
  [152.585, "reed", "leftHorn", 0.611],
  [158.19, "leftHorn", "first", 0.73],
  [163.677, "first", "ebony", 0.775],
  [170.49, "ebony", "silver", 0.69],
  [175.673, "silver", "ebony", 0.653],
  [181.592, "ebony", "silver", 0.565],
  [184.303, "silver", "ebony", 0.612],
  [186.94, "ebony", "silver", 0.65],
  [188.3, "silver", "ebony", 0.63],
  [189.554, "ebony", "silver", 0.586],
  [190.936, "silver", "ebony", 0.595],
  [200.15, "deep", "silver", 0.748],
  [205.465, "silver", "bass", 0.81],
  [211.29, "bass", "first", 0.79],
]
function relay(f: Frame) {
  const { t, poses, pen: p } = f
  if (f.calm) return
  for (const [end, from, to, span] of handoffs) {
    const u = (t - end) / span + 1
    if (u <= 0 || u > 1.3) continue
    const source = poses.find((v) => v.id === from)
    const destination = poses.find((v) => v.id === to)
    if (!source || !destination) continue
    const a = at(f, source, sounding(source, t)),
      b = at(f, destination, sounding(destination, t))
    const arc = min(
      236,
      Math.hypot(a.x - b.x, a.y - b.y) * 0.45,
      Math.max(28, min(a.y, b.y) * 0.89),
    )
    const path = (v: number) => {
      const progress = ease(0, 1, v)
      return { x: mix(a.x, b.x, progress), y: mix(a.y, b.y, progress) - sin(PI * progress) * arc }
    }
    const tip = path(u)
    p.save()
    p.globalAlpha = gate(0, 1.3, 0.22, u)
    p.globalCompositeOperation = "lighter"
    for (let j = 0; j < 35; j++) {
      const k = j / 35
      const q = path(u - k * 0.59)
      glow(p, q.x, q.y, 16 - 11 * k, honey, 0.34 * (1 - k))
      if (j % 2 === 0)
        glow(p, q.x + sin(j * 177) * k * 35, q.y + sin(j * 83) * k * 28, 8, amber, 1 - k, true)
    }
    glint(p, tip.x, tip.y, 43 * f.lean, honey, 1, PI * u)
    p.restore()
  }
}

function drum(f: Frame, actor: Pose) {
  const { pen: p, t } = f
  if (f.calm || t < 47.21 || t > 50.51) return
  const roll = linear(47.21, 50.12, t)
  const phase = rollPhase(t)
  for (let i = 0; i < 37; i++) {
    const u = (phase - i * 0.5) * 0.24
    if (u < 0 || u > 1) continue
    const side = i % 2 ? 1 : -1
    const hit = at(f, actor, [side * 110, 74, 57])
    p.save()
    p.globalCompositeOperation = "lighter"
    p.globalAlpha = clamp((1 - u) * (0.27 + 0.5 * roll))
    p.beginPath()
    for (let j = 0; j <= 56; j++) {
      const angle = (TAU * j) / 56
      const r = u * (163 + roll * 170)
      const q = at(f, actor, [side * 110 + cos(angle) * r, 74 + u * 49, 57 + sin(angle) * r])
      if (!j) p.moveTo(q.x, q.y)
      else p.lineTo(q.x, q.y)
    }
    paint(p, tint(honey, 0.26), 5)
    paint(p, tint(sun, 0.88), 1.6)
    glow(p, hit.x, hit.y, 116 * (1 - u), amber, 0.7)
    p.restore()
  }
}

export function theTune(f: Frame) {
  const { pen: p, t, poses } = f
  for (const a of poses) {
    if (a.role === "timpani") drum(f, a)
    if (a.role === "horn" || a.role === "trumpet") {
      const q = at(f, a, sounding(a, t))
      p.save()
      p.globalCompositeOperation = "lighter"
      const on = a.role === "horn" ? 0.32 : 0.43
      glow(p, q.x, q.y, a.length * 278, honey, on * (0.28 + a.power * 0.81))
      glint(p, q.x, q.y, 22 * a.power, honey, 0.84)
      p.restore()
    }
    if (a.role === "violin" || a.role === "cello" || a.role === "viola") {
      if (t > 59.33 && t < 60.27) continue
      const q = at(f, a, sounding(a, t))
      p.save()
      p.globalCompositeOperation = "lighter"
      glint(p, q.x, q.y, (8 + a.power * 13) * a.focus, honey, 0.8, t * 0.78)
      p.restore()
    }
  }
  for (const id of voicesOnStage) {
    const a = poses.find((v) => v.id === id)
    if (!a) continue
    for (const [start, end] of script[id]) {
      if (t < start || t > end) continue
      const strength = gate(start, end, 0.268, t)
      if (strength > 0.025) stream(f, a, strength)
    }
  }
  relay(f)
}

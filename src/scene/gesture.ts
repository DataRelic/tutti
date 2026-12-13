import { accent, crest, downbeat, lastNote, type Player, parts } from "../music/score.ts"
import type { Role } from "./direction.ts"
import { clamp, cos, ease, exp, gate, interpolate, PI, sin, TAU } from "./math.ts"

// A knot marks a change of bow direction, in fractions of the hair length.
// Slurred notes share one stroke. A string section can hold its note while
// the violins cross several strings under successive slurs.
const pickups = [
  [8.34, -0.34],
  [8.52, -0.31],
  [9.965, 0.34],
  [10.48, 0.33],
  [28.18, -0.34],
  [28.39, -0.31],
  [29.92, 0.34],
  [30.28, 0.32],
  [32, 0.08],
]
const entrance = [
  [49.98, -0.37],
  [52.62, 0.36],
  [55.08, -0.38],
  [56.4, 0.16],
  [57.68, -0.34],
  [59.38, 0.37],
  [60.26, -0.37],
  [62.85, 0.36],
  [65.31, -0.34],
  [66.64, 0.26],
  [67.77, -0.32],
  [69.06, 0.32],
  [70.31, -0.32],
  [71.67, 0.35],
  [72.67, -0.38],
  [73.98, 0.39],
  [75.17, -0.37],
  [76.39, 0.31],
  [77.6, -0.21],
]
const arpeggios = parts.strings
  .filter((n) => n.index === 0 && n.bar >= 32 && n.bar <= 62 && n.bar !== 54 && n.touch !== "pluck")
  .flatMap((n) =>
    [32, 33, 40, 41].includes(n.bar)
      ? [n.at, parts.strings.find((a) => a.bar === n.bar && a.index === 2)?.at ?? n.until]
      : [n.at],
  )
  .map((time, i) => [time, (i % 2 === 0 ? -1 : 1) * (time < 123 ? 0.345 : 0.275)])
const bowed = [
  ...entrance,
  ...arpeggios,
  [123.37, -0.31],
  [133.17, -0.28],
  [135.62, 0.29],
  [137.83, -0.31],
  [155.21, 0.34],
  [158.12, -0.32],
  [163.66, 0.35],
  [166.32, -0.32],
  [170.8, 0.26],
  [175.59, 0.31],
  [178.47, -0.28],
  [181.96, 0.28],
  [184.27, 0.28],
  [186.94, -0.24],
  [187.46, -0.28],
  [188.3, -0.25],
  [189.56, 0.19],
  [190.05, 0.26],
  [190.92, 0.23],
  [192.29, -0.18],
  [200.1, -0.28],
  [202.74, 0.06],
  [205.47, 0.31],
  [211.29, -0.34],
  [214.26, 0.32],
  [217.73, -0.28],
  [218.27, -0.28],
  [221.6, 0.33],
  [224.76, -0.28],
  [226.33, -0.07],
].sort((a, b) => a[0] - b[0])
const held = [
  [72.67, -0.38],
  [75.17, 0.23],
  [76.92, -0.14],
  [77.74, -0.21],
  [80.19, 0.13],
  [82.78, 0.34],
  [84.1, -0.33],
  [85.43, 0.34],
  [86.74, -0.32],
  [88, 0.31],
  [90.6, -0.24],
  [91.85, -0.03],
  [93.34, 0.34],
  [95.86, -0.33],
  [97.46, 0.24],
  [98.35, 0.17],
  [100.88, -0.09],
  [103.29, -0.34],
  [104.65, 0.34],
  [105.97, -0.33],
  [107.25, 0.33],
  [108.55, -0.34],
  [110.98, 0.31],
  [112.21, 0.01],
  [113.78, -0.34],
  [116.27, 0.32],
  [118.95, -0.22],
  [123.45, -0.35],
  [128.22, 0.31],
  [130.77, -0.32],
  [133.23, 0.33],
  [137.91, -0.36],
  [140.32, 0.34],
  [142.76, -0.34],
  [145.23, 0.31],
  [147.15, -0.28],
  [147.54, -0.27],
  [148.91, 0.31],
  [150.06, -0.32],
  [151.32, 0.31],
  [152.54, -0.27],
  [155.18, 0.19],
]
function playerFor(role: Role): Player {
  return role === "violin" ? "strings" : role
}

function putAside(t: number, role: Role) {
  if (role === "violin") return gate(122.49, 133.12, 0.87, t)
  if (role === "doubleBass") return 1 - ease(211, 216, t)
  if (role === "cello") return gate(191.05, 200.1, 1.08, t)
  return 0
}

export function stringVibration(t: number, role: Role) {
  const note = lastNote(playerFor(role), t)
  if (note?.touch !== "pluck") return 0
  const age = t - note.at
  const mass = role === "doubleBass" ? 0.62 : role === "cello" ? 0.79 : 1
  // Slow the visible fundamental so a pluck also reads at 24 frames/s.
  return 7.6 * exp(-age * mass * 11) * cos(TAU * age * mass * 13)
}

export function stroke(t: number, role: Role) {
  const first = t < 38
  const lower = role === "cello" || role === "doubleBass"
  const player = playerFor(role)
  const sustaining = lower && t >= crest && t <= 155.3
  const [where] = interpolate(first ? pickups : sustaining ? held : bowed, t, 0.34)
  const pitch = lastNote(player, t)?.pitch ?? (lower ? 59 : 83)
  const touch = clamp((pitch - (first ? 58 : lower ? 59 : 78)) / 8)
  const flutter = accent(player, t)
  const aside = putAside(t, role)
  const retake = gate(59.3, 60.315, 0.266, t) + aside
  const travel = t - 19
  return {
    along: (lower ? -0.93 : 1) * where * 650 + aside * 634,
    y: -112 + sin(travel * 3) * 2 - aside * 815,
    z: 64.7 + flutter * 0.38 + retake * 41,
    cross: 0.14 + touch * 0.12 + 0.028 * sin(travel * 4),
    tilt: -0.52 + 0.14 * sin(travel * 0.9),
    roll: 0.028 * sin(travel * 2.7) + 0.034 * where - retake * 0.153,
    bow: aside < 0.997,
    pluck: stringVibration(t, role),
  }
}

export function rollPhase(t: number) {
  if (t < 52) {
    const u = clamp((t - 47.21) / (downbeat - 47.21))
    return u * 12.1 + u * u * 5.9
  }
  const note = lastNote("timpani", t)
  if (note?.touch !== "roll") return 0
  const u = clamp((t - note.at) / (note.until - note.at))
  const turns = Math.round((note.until - note.at) * 5.75)
  return turns * u * (0.88 + 0.12 * u)
}
export function mallet(t: number, side: number) {
  const phase = TAU * rollPhase(t)
  const late = t > 52
  const up = late ? ease(224.86, 225.37, t) : ease(downbeat, 50.48, t)
  const strength = late
    ? 0.35 + 0.19 * gate(218.27, 225.51, 2, t)
    : 0.8 + 0.2 * ease(47.21, downbeat, t)
  const lift = (0.5 - 0.5 * cos(phase + (side === 1 ? PI : 0))) * strength
  const reach = 0.46 + 0.76 * lift + 0.24 * up
  return {
    x: side * (182 - 149 * sin(reach)),
    y: 86 + 149 * (cos(0.46) - cos(reach)) + up * 60,
    z: 57,
    angle: -side * reach,
  }
}

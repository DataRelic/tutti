import { ascent, reply } from "./ascent.ts"
import { early, homeward, lakeside, orchard, ravine } from "./blocking.ts"

export { reply }

import {
  accent,
  crest,
  downbeat,
  exchange,
  lastNote,
  type Player,
  release,
  rest,
  returnOfHorns,
} from "../music/score.ts"
import { cos, DEG, ease, mix, type Point, sin, type V3 } from "./math.ts"

export type Role =
  | "clarinet"
  | "doubleBass"
  | "flute"
  | "oboe"
  | "violin"
  | "cello"
  | "horn"
  | "trumpet"
  | "viola"
  | "bassoon"
  | "timpani"
export const nominal = {
  clarinet: 675,
  doubleBass: 677,
  flute: 664,
  oboe: 664,
  violin: 599,
  cello: 715,
  viola: 600,
  trumpet: 530,
  horn: 530,
  bassoon: 650,
  timpani: 500,
}
export interface Pose {
  id: string
  role: Role
  x: number
  y: number
  length: number
  tilt: number
  pitch: number
  swivel: number
  depth: number
  focus: number
  power: number
  phase: number
}

export const lens = 1.8660254037844386
// Use the very same local transform and perspective division as the 3D
// camera. Light leaves the actual key, bell, skin or point of bow contact.
export function project(p: Pose, [px, py, pz]: V3, width: number, height: number): Point {
  const size = p.length / nominal[p.role]
  const x = (px * cos(p.swivel) + pz * sin(p.swivel)) * size
  const z = (-px * sin(p.swivel) + pz * cos(p.swivel)) * size
  const y = py * size * cos(p.pitch) - z * sin(p.pitch)
  const dz = py * size * sin(p.pitch) + z * cos(p.pitch)
  const ratio = lens / (lens - dz)
  return {
    x: width * 0.5 + ((p.x - 0.5) * width + (x * cos(p.tilt) - y * sin(p.tilt)) * height) * ratio,
    y: height * 0.5 + ((p.y - 0.5) * height - (x * sin(p.tilt) + y * cos(p.tilt)) * height) * ratio,
  }
}

export function voice(role: Role): Player {
  return role === "violin" ? "strings" : role
}

export type Place = (
  role: Role,
  id: string,
  track: number[],
  focus?: number,
  phase?: number,
) => void

// Soloists who carry the luminous line. In a tutti several desks play
// the same figure together. The leader here is the one the eye follows.
export const baton: [number, Player | undefined][] = [
  [0.12, "flute"],
  [8.52, "viola"],
  [9.965, "oboe"],
  [18.48, "bassoon"],
  [19.72, "flute"],
  [28.39, "viola"],
  [29.91, "oboe"],
  [38.53, "bassoon"],
  [exchange, "flute"],
  [42.25, "oboe"],
  [44.72, "flute"],
  [45.96, "oboe"],
  [47.2, "flute"],
  [48.57, "oboe"],
  [downbeat, "strings"],
  [58.91, "bassoon"],
  [60.34, "strings"],
  [77.74, "cello"],
  [82.78, "trumpet"],
  [84.1, "bassoon"],
  [85.43, "trumpet"],
  [86.71, "bassoon"],
  [88, "strings"],
  [98.38, "cello"],
  [103.3, "trumpet"],
  [104.62, "bassoon"],
  [105.97, "trumpet"],
  [107.26, "bassoon"],
  [108.54, "strings"],
  [123.45, "horn"],
  [133.16, "flute"],
  [137.925, "cello"],
  [145.22, "oboe"],
  [152.585, "horn"],
  [158.19, "strings"],
  [163.677, "clarinet"],
  [170.49, "flute"],
  [175.673, "clarinet"],
  [181.592, "flute"],
  [184.303, "clarinet"],
  [186.94, "flute"],
  [188.3, "clarinet"],
  [189.554, "flute"],
  [190.936, "clarinet"],
  [rest, undefined],
  [returnOfHorns, "horn"],
  [200.15, "flute"],
  [205.465, "bassoon"],
  [211.29, "strings"],
  [release, undefined],
]

export function melody(t: number) {
  return baton.findLast(([at]) => at <= t)?.[1]
}

const pitchCentre: Partial<Record<Player, number>> = {
  flute: 84,
  oboe: 73,
  strings: 82,
  clarinet: 73,
  horn: 60,
  cello: 63,
  bassoon: 58,
}
function lift(player: Player, t: number) {
  const n = lastNote(player, t + 0.045)
  if (!n || n.until < t - 0.4) return 0
  const prev = lastNote(player, n.at - 0.002)
  const middle = pitchCentre[player]
  if (middle === undefined) return 0
  const start = prev && prev.until >= n.at - 0.15 ? prev.pitch : middle
  return (
    (mix(start, n.pitch, ease(n.at - 0.045, n.at + 0.24, t)) - middle) *
    0.0042 *
    (1 - ease(n.until, n.until + 0.4, t))
  )
}

export function arrange(t: number, aspect: number, calm = false): Pose[] {
  if (calm) return still(t, aspect)
  const poses: Pose[] = []
  const active = melody(t)
  const sway = t - 19
  const add: Place = (role, id, track, focus = 1, phase = 0) => {
    const [x, y, length, roll, pitch, swivel, depth] = track
    if (length < 0.0005) return
    const inst = voice(role)
    const power = accent(inst, t + phase)
    const rise = lift(inst, t)
    const directed = inst === active || role === "timpani" ? 1 : 0.22
    const move = 0.35 + 0.65 * directed
    const breath = sin(sway * 1.52 + phase * 6)
    poses.push({
      role,
      id,
      x,
      y: y - move * (rise + 0.006 * breath + power * 0.005),
      length: length * (1 + move * (0.006 * power + 0.005 * breath)),
      tilt: (roll + move * (rise * 39 + 1.05 * breath)) * DEG,
      pitch: (pitch + move * (1.9 * cos(sway * 1.29 + phase) + power * 0.82)) * DEG,
      swivel: (swivel + move * (2.5 * sin(sway * 0.77) + power * 1.5)) * DEG,
      depth,
      focus,
      power,
      phase,
    })
  }

  if (t < 21.49) early(t, aspect, add)
  if (t >= 19 && t < 77.74) ascent(t, aspect, add)
  if (t > 75.46 && t < 124.11) {
    // The lens leaves the mountain ridge without losing the two string desks.
    // Allow the same actors to continue into the reverse angle at the falls.
    const blend = ease(75.46, 77.74, t)
    const before = poses.splice(0)
    ravine(t, aspect, add)
    for (const a of before) {
      const b = poses.find((v) => v.id === a.id)
      if (b) {
        for (const k of ["x", "y", "length", "tilt", "pitch", "swivel", "depth", "focus"] as const)
          b[k] = mix(a[k], b[k], blend)
      } else if (blend < 1) {
        a.length *= 1 - blend
        a.focus *= 1 - blend
        poses.push(a)
      }
    }
  }
  if (t > 121.76 && t < 159.89) lakeside(t, aspect, add)
  if (t >= 156.9 && t < 192.91) orchard(t, aspect, add)
  if (t >= 193.52) homeward(t, aspect, add)
  return poses
}

// For reduced motion hold the camera for a whole phrase. The keys, bow
// and projected lights still sample the actual current performance.
const frames: [number, number, string?][] = [
  [-1, 3.8],
  [8.52, 9.17, "pickup"],
  [9.965, 13.4, "reed"],
  [18.48, 18.86, "bass"],
  [19.72, 21.52],
  [28.39, 29.22, "pickup"],
  [29.91, 32.07, "reed"],
  [38.53, 39.06, "bass"],
  [exchange, 41.01],
  [47.21, 48.61],
  [downbeat, 52.52],
  [58.91, 59.44, "bass"],
  [60.34, 62.3],
  [65.31, 68.57],
  [crest, 73.32],
  [77.74, 80.03],
  [82.78, 83.37],
  [88, 90.13],
  [93.34, 94.51],
  [98.38, 100.61],
  [103.3, 103.98],
  [108.54, 110.85],
  [113.78, 114.82],
  [118.68, 120.4],
  [123.45, 127.13],
  [133.16, 135.95],
  [137.925, 141.33],
  [145.22, 148.06],
  [152.585, 154.84],
  [158.19, 160.55],
  [163.677, 165.09],
  [170.49, 172.1],
  [175.673, 177.04],
  [181.592, 182.27],
  [184.303, 185.6],
  [186.94, 187.33],
  [rest, 193.48],
  [returnOfHorns, 197.61],
  [200.15, 202.3],
  [205.465, 208.25],
  [211.29, 215.28],
  [218.27, 221.83],
  [release, 229.11],
]
function still(t: number, aspect: number) {
  const [, shot, alone] = frames.findLast(([at]) => at <= t) ?? frames[0]
  const poses = arrange(shot, aspect).filter((p) => !alone || p.id === alone)
  for (const a of poses) {
    if (alone) {
      a.x = 0.5
      a.y = 0.408
      a.focus = 1
    }
    if (shot === 41.01) {
      a.focus = voice(a.role) === melody(t) ? 1 : 0.32
      a.x = a.role === "flute" ? 0.273 : 0.727
    }
    if (shot === 187.33) a.focus = voice(a.role) === melody(t) ? 1 : 0.35
    a.power = 0.42 * accent(voice(a.role), t + a.phase)
  }
  return poses
}

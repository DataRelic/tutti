export type Player =
  | "flute"
  | "oboe"
  | "clarinet"
  | "bassoon"
  | "strings"
  | "viola"
  | "cello"
  | "doubleBass"
  | "timpani"
  | "horn"
  | "trumpet"

export type Touch = "sung" | "pluck" | "trill" | "short" | "roll"

export interface Note {
  player: Player
  at: number
  until: number
  pitch: number
  emphasis: number
  bar: number
  index: number
  touch: Touch
}

export type Phrase = (
  player: Player,
  bar: number,
  attacks: number[],
  pitches: number[],
  release: number,
  level: number,
  touch?: Touch,
) => void

// The six semiquavers in each slur rush by under one bow. Each slur has
// its own measured start and release. Subdivide only between those points.
export function run(from: number, to: number) {
  return Array.from({ length: 6 }, (_, i) => from + ((to - from) * i) / 6)
}

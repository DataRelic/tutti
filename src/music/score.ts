// Grieg, Op. 46 No. 1. All scene and music cues are in seconds on the
// untrimmed 2012 recording. Only the player boundary knows about the lead-in.
import { daybreak } from "./daybreak.ts"
import { falls } from "./falls.ts"
import { returnHome } from "./home.ts"
import { lake } from "./lake.ts"
import type { Note, Phrase, Player } from "./notation.ts"

export type { Note, Player } from "./notation.ts"
export const duration = 230
export const leadIn = 39_214 / 48_000
export const exchange = 39.69
export const downbeat = 50.12
export const crest = 72.67
export const hornSolo = 123.45
export const rest = 192.29
export const returnOfHorns = 194.605
export const finalChord = 218.27
export const release = 226.33

const line: Note[] = []
const phrase: Phrase = (player, bar, attacks, pitches, release, level, touch = "sung") => {
  if (attacks.length !== pitches.length) throw Error(`Check bar ${bar} of ${player}`)
  for (const [i, pitch] of pitches.entries()) {
    const at = attacks[i]
    const end = attacks[i + 1] ?? release
    const length = end - at
    const accent = i === 0 ? 1.16 : length < 0.13 ? 0.36 : 0.92 + 0.12 * Math.sin(i * 2.4)
    const until =
      touch === "pluck"
        ? Math.min(at + 0.31, end)
        : touch === "short"
          ? Math.min(at + 0.19, end)
          : end
    line.push({ player, bar, index: i, at, until, pitch, emphasis: level * accent, touch })
  }
}
daybreak(phrase)
falls(phrase)
lake(phrase)
returnHome(phrase)
for (const n of line.slice()) {
  if (n.player === "strings" && n.bar >= 21 && n.bar <= 29)
    line.push({ ...n, player: "cello", pitch: n.pitch - 12 })
}
export const notes = line.sort((a, b) => a.at - b.at)
export const parts: Record<Player, Note[]> = {
  flute: [],
  oboe: [],
  bassoon: [],
  clarinet: [],
  cello: [],
  doubleBass: [],
  viola: [],
  strings: [],
  horn: [],
  trumpet: [],
  timpani: [],
}
for (const note of notes) parts[note.player].push(note)

export function lastNote(player: Player, t: number) {
  const part = parts[player]
  let i = 0,
    end = part.length
  while (i < end) {
    const mid = (i + end) >>> 1
    if (part[mid].at <= t) i = mid + 1
    else end = mid
  }
  return i ? part[i - 1] : undefined
}

export function accent(player: Player, t: number, damping = 5) {
  const note = lastNote(player, t)
  return note ? note.emphasis * Math.exp(-damping * (t - note.at)) : 0
}

export function playing(player: Player, t: number) {
  const n = lastNote(player, t)
  return n && t < n.until ? n : undefined
}

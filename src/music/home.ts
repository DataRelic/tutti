import type { Phrase, Player } from "./notation.ts"

// The short trills have a tiny two-note turn at the end. Count a trill
// as one gesture, then tuck the grace notes into the end of the call.
export const birdsong = [170.49, 171.73, 172.989, 174.262, 181.592, 182.907, 186.94, 189.554]
export const echoes = [184.303, 188.3, 190.936]
export const lowPlucks = [194.605, 197.05, 198.475]

export function returnHome(phrase: Phrase) {
  phrase(
    "strings",
    64,
    [158.19, 158.729, 159.199, 159.633, 160.11, 160.53],
    [71, 68, 66, 64, 66, 68],
    160.98,
    0.52,
  )
  phrase(
    "strings",
    65,
    [160.98, 161.312, 161.425, 161.536, 161.904, 162.344, 162.777, 162.98, 163.203, 163.408],
    [71, 68, 69, 68, 66, 64, 66, 68, 66, 68],
    163.666,
    0.62,
  )
  function trill(
    player: "flute" | "clarinet",
    bar: number,
    at: number,
    end: number,
    level: number,
  ) {
    const pitch = player === "flute" ? 83 : 75
    phrase(player, bar, [at], [pitch], end - 0.124, level, "trill")
    phrase(
      player,
      bar,
      [end - 0.124, end - 0.062],
      [pitch - (player === "flute" ? 2 : 1), pitch],
      end,
      0.47,
    )
  }
  phrase(
    "clarinet",
    66,
    [163.677, 164.102, 164.539, 164.974, 165.399, 165.853],
    [71, 68, 71, 73, 70, 73],
    166.305,
    0.72,
  )
  phrase("strings", 66, [163.666, 164.972, 166.3], [71, 70, 69], 170.85, 0.44)
  trill("clarinet", 67, 166.305, 170.287, 0.69)
  phrase(
    "clarinet",
    70,
    [175.673, 176.1, 176.561, 177.012, 177.444, 177.918],
    [71, 68, 71, 73, 70, 73],
    178.39,
    0.68,
  )
  phrase("strings", 70, [175.67, 176.98, 178.38], [71, 70, 69], 181.987, 0.43)
  trill("clarinet", 71, 178.39, 181.312, 0.71)
  for (const [i, at] of birdsong.entries()) {
    const bar = [68, 68, 69, 69, 72, 72, 74, 75][i]
    trill(
      "flute",
      bar,
      at,
      at + [0.515, 0.542, 0.541, 0.555, 0.516, 0.52, 0.545, 0.54][i],
      i < 6 ? 0.9 : 0.75,
    )
    phrase("oboe", bar, [at], [71], at + 0.449, 0.63, "short")
    phrase("horn", bar, [at, at + 0.841], [68, 66], at + 1.128, 0.48)
  }
  for (const [i, at] of echoes.entries()) {
    const end = [186.732, 189.396, 192.29][i]
    trill("clarinet", 73 + i, at, end, 0.79 - i * 0.07)
    phrase("strings", 73 + i, [at], [69], end + (i < 2 ? 0.45 : 0), 0.43)
  }

  // A full bar's rest. Three pizzicatos return under the horn choir.
  phrase("horn", 77, [194.605], [63], 197.05, 0.65)
  phrase("horn", 78, [197.05, 198.475], [63, 64], 199.96, 0.79)
  for (const [i, at] of lowPlucks.entries()) {
    const bar = i ? 78 : 77
    phrase("cello", bar, [at], [47], at + 0.5, 0.74, "pluck")
    phrase("doubleBass", bar, [at], [35], at + 0.5, 0.86, "pluck")
  }
  phrase("doubleBass", 79, [200.095], [28], 200.65, 0.58, "pluck")
  phrase(
    "flute",
    79,
    [200.15, 200.654, 201.075, 201.541, 201.943, 202.304],
    [83, 80, 78, 76, 78, 80],
    202.737,
    0.47,
  )
  phrase(
    "flute",
    80,
    [202.737, 203.18, 203.604, 204.023, 204.451, 204.704, 204.923, 205.19],
    [83, 80, 78, 76, 78, 80, 78, 80],
    205.453,
    0.54,
  )
  phrase(
    "bassoon",
    81,
    [205.465, 205.894, 206.374, 206.777, 207.208, 207.688],
    [59, 56, 54, 52, 54, 56],
    208.193,
    0.71,
  )
  phrase(
    "bassoon",
    82,
    [208.193, 208.593, 209.042, 209.494, 209.974, 210.278, 210.537, 210.882],
    [59, 56, 54, 52, 54, 56, 54, 56],
    211.29,
    0.74,
  )
  for (const [bar, a, b, end] of [
    [81, 205.465, 206.787, 208.193],
    [82, 208.193, 209.494, 211.29],
  ]) {
    phrase("horn", bar, [a, b], [59, 61], end, 0.56)
    phrase("oboe", bar, [a, b], [71, 73], end, 0.56)
    phrase("clarinet", bar, [a, b], [64, 66], end, 0.53)
  }
  phrase("bassoon", 83, [211.3], [59], 213.47, 0.62)
  phrase("strings", 83, [211.29], [83], 214.27, 0.53)
  phrase("horn", 83, [211.29], [56], 213.426, 0.46)
  phrase("strings", 84, [214.27], [85], 217.775, 0.56)
  phrase("clarinet", 84, [214.27], [64], 216.866, 0.57)
  phrase("horn", 84, [214.27], [56], 216.866, 0.48)
  // One sustained E major chord. Its crescendo crests in bar 86.
  for (const [player, pitch] of Object.entries({
    flute: 88,
    oboe: 76,
    clarinet: 68,
    bassoon: 52,
    horn: 56,
    trumpet: 52,
    strings: 88,
    viola: 64,
    cello: 59,
    doubleBass: 28,
  }))
    phrase(player as Player, 85, [218.27], [pitch], 226.33, 0.68)
  phrase("timpani", 85, [218.27], [52], 221.57, 0.48, "roll")
  phrase("timpani", 86, [221.57], [52], 224.86, 0.8, "roll")
  phrase("timpani", 87, [224.86], [52], 225.97, 0.35)
}

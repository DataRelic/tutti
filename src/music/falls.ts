import { type Phrase, run } from "./notation.ts"

// Two sequences of four calls and answers, the second starting a minor
// third lower. A pair of short notes in the violins bows to each long
// cello note. The second pair of bars brings in the entire orchestra.
export const calls = [82.78, 85.43, 103.3, 105.97]
export const cascades = [93.34, 113.78]

export function falls(phrase: Phrase) {
  function callsAndAnswers(
    bar: number,
    shift: number,
    beats: number[],
    sighs: number[],
    attacks: number[],
  ) {
    const transpose = (line: number[]) => line.map((x) => x + shift)
    for (let i = 0; i < 2; i++) {
      const k = i * 2
      phrase(
        "cello",
        bar + i,
        beats.slice(k, k + 2),
        transpose(i ? [64, 66] : [68, 66]),
        beats[k + 2],
        0.79 + i * 0.09,
      )
      phrase(
        "strings",
        bar + i,
        sighs.slice(k * 2, k * 2 + 4),
        transpose(i ? [83, 76, 85, 78] : [85, 78, 85, 78]),
        beats[k + 2],
        0.52 + i * 0.09,
      )
    }
    phrase("bassoon", bar, [beats[0], beats[3]], transpose([61, 61]), beats[4], 0.46)
    for (let i = 0; i < 2; i++) {
      const b = bar + 2 + i
      const [hit, answer, next] = attacks.slice(i * 2, i * 2 + 3)
      phrase("strings", b, run(hit, answer), transpose([92, 87, 84, 80, 84, 87]), answer, 1)
      phrase("horn", b, [hit], transpose([61]), answer, 0.85)
      phrase("trumpet", b, [hit], transpose([56]), answer, 0.98)
      phrase("flute", b, [hit], transpose([92]), answer, 0.67)
      phrase("cello", b, [hit, answer, answer + 0.84], transpose([68, 66, 68]), next, 0.92)
      phrase("bassoon", b, [hit, answer], transpose([44, 61]), next, 0.84)
      phrase("viola", b, [answer + 0.44, answer + 0.84], transpose([68, 66]), next, 0.61)
    }
  }
  callsAndAnswers(
    32,
    0,
    [77.74, 78.96, 80.19, 81.47, calls[0]],
    [78.14, 78.56, 79.38, 79.78, 80.63, 81.08, 81.97, 82.34],
    [calls[0], 84.1, calls[1], 86.71, 88],
  )
  callsAndAnswers(
    40,
    -3,
    [98.38, 99.63, 100.89, 101.99, calls[2]],
    [98.77, 99.18, 100.04, 100.49, 101.23, 101.63, 102.4, 102.84],
    [calls[2], 104.62, calls[3], 107.26, 108.54],
  )

  function torrent(bar: number, shift: number, beats: number[], figures: number[][]) {
    const [start, , middle, brass, big, , , fall, end] = beats
    phrase("doubleBass", bar, [start], [32 + shift], start + 0.4, 0.66, "pluck")
    phrase("horn", bar, [start], [61 + shift], brass, 0.65)
    phrase("cello", bar, [start], [68 + shift], brass, 0.69)
    phrase("cello", bar + 1, [brass], [64 + shift], big, 0.83)
    phrase("horn", bar + 1, [brass], [57 + shift], big, 0.89)
    phrase("trumpet", bar + 1, [brass], [60 + shift], big, 0.8)
    phrase("flute", bar + 1, [brass], [84 + shift], big, 0.8)
    phrase("horn", bar + 2, [big], [57 + shift], fall, 0.93)
    phrase("trumpet", bar + 2, [big], [60 + shift], fall, 0.98)
    phrase("cello", bar + 2, [big], [65 + shift], fall, 0.93)
    phrase(
      "flute",
      bar + 2,
      [big],
      [89 + shift],
      bar === 36 ? middle + (fall - middle) * 0.78 : fall,
      0.76,
    )
    figures.forEach((pitches, i) => {
      const level = i < 4 ? 0.5 + i * 0.15 : 1 - 0.105 * (i - 4)
      phrase(
        "strings",
        bar + Math.floor(i / 2),
        run(beats[i], beats[i + 1]),
        pitches,
        beats[i + 1],
        level,
      )
    })
    if (bar === 44) {
      phrase("bassoon", 48, [end], [61], 123.84, 0.49)
    }
  }
  torrent(
    36,
    0,
    [88, 89.35, 90.59, 91.85, cascades[0], 94.61, 95.87, 97.15, 98.38],
    [
      [73, 68, 63, 68, 73, 75],
      [75, 68, 63, 68, 75, 80],
      [80, 75, 72, 75, 80, 83],
      [84, 79, 76, 79, 84, 88],
      [89, 84, 81, 77, 81, 84],
      [84, 77, 74, 77, 81, 84],
      [81, 77, 72, 69, 72, 77],
      [77, 72, 69, 66, 69, 72],
    ],
  )
  const wave = [86, 81, 78, 74, 78, 81]
  torrent(
    44,
    -3,
    [108.54, 109.79, 110.98, 112.22, cascades[1], 115.03, 116.25, 117.48, 118.68],
    [
      [70, 65, 62, 65, 70, 72],
      [72, 66, 62, 66, 72, 76],
      [76, 72, 69, 72, 76, 81],
      [81, 76, 73, 76, 81, 84],
      wave,
      wave,
      wave,
      wave,
    ],
  )
  for (const [at, to] of [
    [118.68, 119.84],
    [119.84, 121.02],
    [121.02, 122.25],
    [122.25, 123.45],
  ]) {
    phrase(
      "strings",
      at < 121 ? 48 : 49,
      run(at, to),
      at < 121 ? [86, 81, 77, 74, 77, 81] : [87, 81, 77, 73, 77, 81],
      to,
      at < 121 ? 0.51 : 0.42,
    )
  }
}

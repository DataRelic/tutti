import { type Phrase, run } from "./notation.ts"

// Horn in E, third chair. On the first and fourth quaver the pizzicato
// desks have a rest. Each pair of plucks falls *between* the main beats.
export function lake(phrase: Phrase) {
  phrase(
    "horn",
    50,
    [123.45, 123.955, 124.34, 124.765, 125.13, 125.46],
    [60, 57, 55, 53, 55, 57],
    125.9,
    0.86,
  )
  phrase(
    "horn",
    51,
    [125.9, 126.26, 126.67, 127.04, 127.4, 127.61, 127.8, 128.01],
    [60, 57, 55, 53, 55, 57, 55, 57],
    128.22,
    0.84,
  )
  phrase(
    "horn",
    52,
    [128.22, 128.616, 129.03, 129.462, 129.865, 130.307],
    [60, 57, 60, 62, 57, 62],
    130.77,
    0.96,
  )
  phrase("horn", 53, [130.77], [60], 133.69, 0.87)
  phrase("strings", 50, [123.86, 124.29, 125.07, 125.45], [69, 72, 69, 72], 125.9, 0.68, "pluck")
  phrase("strings", 51, [126.25, 126.63, 127.39, 127.835], [69, 72, 69, 72], 128.22, 0.69, "pluck")
  phrase("strings", 52, [128.59, 129.04, 129.83, 130.28], [69, 72, 69, 74], 130.77, 0.75, "pluck")
  phrase("strings", 53, [131.21, 131.67], [69, 72], 132.05, 0.68, "pluck")
  phrase("strings", 54, [133.16], [84], 137.675, 0.38)
  const pattern = [84, 81, 77, 72, 77, 81]
  const pulses = [
    123.45, 124.705, 125.9, 127.025, 128.22, 129.435, 130.77, 131.945, 133.16, 134.37, 135.52,
    136.72, 137.865,
  ]
  for (let i = 0; i < 12; i++) {
    const bar = 50 + Math.floor(i / 2)
    const pitches =
      i === 5 ? [86, 81, 77, 74, 77, 81] : i >= 10 ? [84, 80, 76, 71, 76, 80] : pattern
    const attacks = run(pulses[i], pulses[i + 1])
    phrase("flute", bar, attacks, pitches, pulses[i + 1], 0.36)
    phrase(
      "clarinet",
      bar,
      attacks,
      pitches.map((p) => p - 12),
      pulses[i + 1],
      0.31,
    )
  }

  // At E the cello, first bassoon and oboe sing one line in octaves.
  function cantabile(
    bar: number,
    attacks: number[],
    pitches: number[],
    end: number,
    level: number,
  ) {
    phrase("oboe", bar, attacks, pitches, end, level)
    const lower = pitches.map((p) => p - 12)
    phrase("bassoon", bar, attacks, lower, end, level * 0.91)
    phrase("cello", bar, attacks, lower, end, level)
  }
  cantabile(
    56,
    [137.925, 138.392, 138.765, 139.153, 139.552, 139.966],
    [71, 68, 66, 64, 66, 68],
    140.33,
    0.81,
  )
  cantabile(
    57,
    [140.33, 140.74, 141.125, 141.545, 141.935, 142.13, 142.34, 142.555],
    [71, 68, 66, 64, 66, 68, 66, 68],
    142.77,
    0.83,
  )
  cantabile(
    58,
    [142.77, 143.124, 143.545, 143.96, 144.399, 144.815],
    [71, 68, 71, 73, 68, 73],
    145.22,
    0.91,
  )
  cantabile(59, [145.22], [71], 147.14, 0.73)
  cantabile(60, [147.54, 147.995, 148.411, 148.86], [73, 68, 73, 71], 149.86, 0.8)
  cantabile(61, [150.04, 150.506, 150.944, 151.338], [73, 68, 73, 71], 152.31, 0.75)

  const knots = [
    137.865, 139.1, 140.33, 141.53, 142.76, 143.93, 145.21, 146.34, 147.54, 148.81, 150.04, 151.32,
    152.58, 153.875, 155.21,
  ]
  for (let i = 0; i < 14; i++) {
    const bar = 56 + Math.floor(i / 2)
    const pitches = [5, 8, 10, 12].includes(i) ? [85, 80, 76, 73, 76, 80] : [83, 80, 76, 71, 76, 80]
    phrase("strings", bar, run(knots[i], knots[i + 1]), pitches, knots[i + 1], i < 9 ? 0.52 : 0.39)
  }
  for (const [bar, first, second, third, fourth] of [
    [56, 138.34, 138.727, 139.511, 139.918],
    [57, 140.734, 141.122, 141.92, 142.34],
    [58, 143.14, 143.51, 144.36, 144.77],
    [59, 145.595, 146.01],
    [60, 147.982, 148.394],
    [61, 150.489, 150.918],
    [62, 152.94, 153.35],
  ]) {
    const top = bar > 59 ? 85 : 83
    phrase("flute", bar, [first, second], [80, top], second + 0.185, 0.6, "short")
    if (third)
      phrase(
        "flute",
        bar,
        [third, fourth],
        [80, bar === 58 ? 85 : 83],
        fourth + 0.18,
        0.58,
        "short",
      )
  }
  for (const [bar, at, end] of [
    [56, 137.865, 143.88],
    [59, 145.22, 147.2],
    [60, 148.91, 149.98],
    [61, 151.34, 152.54],
  ]) {
    phrase("timpani", bar, [at], [47], end, 0.39, "roll")
  }
  phrase("doubleBass", 56, [137.865], [35], 138.46, 0.63, "pluck")
  phrase("doubleBass", 57, [140.33], [35], 140.97, 0.56, "pluck")
  phrase("horn", 62, [152.585], [60], 155.215, 0.71)
  phrase("horn", 63, [155.215, 156.52], [56, 61], 157.78, 0.65)
}

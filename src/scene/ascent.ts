import { crest, exchange } from "../music/score.ts"
import type { Place } from "./direction.ts"
import { bell, clamp, cos, ease, interpolate, min, mix, sin } from "./math.ts"
export function reply(t: number) {
  return (
    ease(42.04, 42.54, t) -
    ease(44.54, 44.96, t) +
    ease(45.76, 46.18, t) -
    ease(47, 47.44, t) +
    ease(48.35, 48.8, t)
  )
}

// Shot positions are in fractions of the frame. Length is expressed in
// frame heights. Depth is independent so that a duet can cross in 3D.
// A movement has time, x, y, length, roll, pitch, swivel and depth.
const fluteSolo = [
  [19, -0.43, 0.67, 1.66, 119, -43, -28, 0.86],
  [19.76, 0.435, 0.486, 1.43, 108, -18, 18, 1.02],
  [22.08, 0.506, 0.422, 1.42, 102, -7, 4, 1.04],
  [24.55, 0.47, 0.44, 1.68, 111, -12, -12, 1.1],
  [26.03, 0.389, 0.464, 1.91, 102, -26, 19, 1.19],
  [27.14, 0.42, 0.465, 1.53, 105, -14, 25, 1.05],
  [28.39, 0.549, 0.223, 1.112, 97, 4, 13, 0.86],
  [29.31, 0.662, 0.069, 0.94, 89, 18, -16, 0.73],
  [30.11, 0.68, -0.46, 1.28, 84, 29, -35, 0.69],
]
const oboeSolo = [
  [28.85, 1.26, 0.94, 0.62, -12, -27, 34, 0.76],
  [29.91, 0.571, 0.386, 0.957, -52, -18, 4, 1.01],
  [32.26, 0.49, 0.397, 1.049, -51, -23, -17, 1.1],
  [34.52, 0.516, 0.39, 1.177, -57, -26, 17, 1.16],
  [36.02, 0.548, 0.374, 1.38, -62, -37, 33, 1.19],
  [37.1, 0.528, 0.387, 1.144, -53, -28, 3, 1.04],
  [38.42, 0.614, 0.334, 0.82, -42, -23, -17, 1.03],
  [exchange, 0.777, 0.39, 0.61, -28, -8, -6, 0.76],
]

export function ascent(t: number, aspect: number, add: Place) {
  const portrait = ease(1.43, 0.56, aspect)
  const small = clamp(aspect / 0.82, 0.56, 1)
  if (t < 30.11) {
    const a = interpolate(fluteSolo, t, 0.82)
    const [x, y, size, roll, pitch, turn, z] = a
    const scale = min(1, aspect / 1.49)
    const travel = portrait * (1 - 0.2 * ease(27.65, 29, t))
    add(
      "flute",
      "silver",
      [
        x + travel * (0.025 + 0.078 * ease(27.67, 28.42, t)),
        y - 0.034 * travel,
        mix(
          size * scale,
          0.704 *
            (1 + (size - 1.42) * 0.28) *
            min(1, aspect / 0.43) *
            (1 - 0.31 * ease(27.52, 28.66, t)),
          portrait,
        ),
        mix(roll, 149 + (roll - 106) * 0.52, travel),
        pitch * 0.91,
        turn,
        z,
      ],
      1 - 0.66 * ease(28.25, 29.22, t),
    )
  }
  if (t > 27.71 && t < 31.83) {
    const a = interpolate(
      [
        [27.71, -0.28, 0.88, 0.25, -64, 21, -40, 0.59],
        [28.47, 0.349, 0.525, 0.519, -34, 19, -18, 0.97],
        [29.23, 0.304, 0.439, 0.602, -18, 11, -7, 1.04],
        [29.91, 0.155, 0.39, 0.514, -6, 9, 16, 0.74],
        [30.97, -0.12, 0.496, 0.416, -18, 9, 22, 0.58],
        [31.83, -0.47, 0.61, 0.41, -27, 8, 34, 0.54],
      ],
      t,
    )
    a[2] *= small
    add("viola", "pickup", a, 0.95 - 0.6 * ease(29.3, 30.44, t))
  }
  if (t > 28.85 && t < exchange) {
    const a = interpolate(oboeSolo, t, 0.84)
    const [x, y, size, roll, pitch, turn, z] = a
    const travel = portrait * (1 - ease(38.6, exchange, t))
    add(
      "oboe",
      "reed",
      [
        x - 0.02 * travel,
        y - 0.018 * portrait,
        size * mix(1, 0.69, portrait),
        mix(roll, mix(-20 + (roll + 52) * 0.44, -14, ease(38.42, exchange, t)), portrait),
        pitch,
        turn,
        z,
      ],
      0.45 + 0.55 * ease(29.3, 29.96, t) - 0.48 * ease(38.36, exchange, t),
    )
  }
  if (t > 37.8 && t < 41.74) {
    const a = interpolate(
      [
        [37.8, -0.25, 0.84, 0.57, -6, 9, 25, 0.73],
        [38.56, 0.295, 0.468, 0.62, -22, 11, 12, 1.04],
        [39.08, 0.33, 0.458, 0.68, -28, 8, -11, 1.08],
        [39.96, 0.099, 0.96, 0.46, -42, 9, -23, 0.72],
        [41.74, -0.35, 1.22, 0.67, -38, 0, 9, 0.63],
      ],
      t,
    )
    a[0] -= 0.045 * portrait
    a[2] *= mix(1, 0.786, portrait)
    a[3] *= 1 - 0.53 * portrait
    add("bassoon", "bass", a, 0.94 - 0.79 * ease(39.3, 40.4, t))
  }

  // The calls shorten from a full bar to half a bar. Keep both players
  // in frame and move the light between them rather than cutting on each note.
  if (t >= exchange - 0.9 && t < 50.4) {
    const sw = reply(t)
    const roll = ease(46.5, 48.32, t),
      leave = ease(49.63, 50.39, t)
    const arrive = ease(exchange - 0.9, exchange, t)
    const s = mix(1, 0.69, portrait)
    const flute = 1 - sw
    add(
      "flute",
      "silver",
      [
        0.24 + flute * 0.075 - (1 - arrive) * 0.54 - leave * 0.49,
        0.39 +
          sw * 0.06 -
          roll * 0.192 -
          leave * 0.34 -
          0.029 * portrait -
          0.145 * 4 * arrive * (1 - arrive),
        s * (0.67 + 0.26 * flute - 0.34 * roll),
        mix(117 - 9 * flute, 157, portrait) + roll * (7 - portrait * 28),
        -16 + sw * 11,
        19 - 29 * sw,
        0.78 + 0.21 * flute,
      ],
      0.44 + 0.56 * flute,
    )
    if (t >= exchange)
      add(
        "oboe",
        "reed",
        [
          0.777 - sw * 0.072 + leave * 0.49 + 0.084 * roll,
          0.39 + sw * 0.003 - roll * 0.121 - leave * 0.3 - 0.018 * portrait,
          s * (0.61 + 0.221 * sw - 0.285 * roll),
          mix(-28 - 7 * sw, -14, portrait) - roll * 12,
          -8 - 12 * sw,
          -6 + 17 * sw,
          0.76 + 0.24 * sw,
        ],
        0.46 + 0.54 * sw,
      )
  }
  if (t >= 46.4 && t < 50.56) {
    const a = interpolate(
      [
        [46.4, 0.51, 1.52, 0.49, 0, 39, -12, 0.85],
        [47.34, 0.5, 0.602, 0.56, -4, 30, -15, 1.01],
        [48.62, 0.49, 0.536, 0.692, 1, 37, 11, 1.05],
        [49.61, 0.508, 0.47, 0.805, 3, 34, 21, 1.16],
        [50.11, 0.5, 0.826, 0.88, 1, 31, 2, 1.56],
        [50.43, 0.5, 1.88, 1.53, -12, 48, -7, 1.78],
        [51.3, 0.5, 2.4, 1.6, -14, 60, -15, 1.87],
      ],
      t,
      0.9,
    )
    a[2] *= min(1, aspect / 0.84)
    add("timpani", "roll", a)
  }
  if (t >= 50.055) strings(add, t, portrait)
}
function strings(add: Place, t: number, p: number) {
  const entry = ease(50.055, 50.57, t)
  const first = ease(50.3, 53.77, t)
  const listen = ease(57.46, 59.22, t) - ease(60.04, 61.12, t)
  const cello = ease(58.82, 61.96, t) - ease(64.29, 66.87, t)
  const widen = ease(63.83, 69.48, t)
  const last = ease(72.8, 75.84, t)
  const rise = bell(crest, 1.82, t)
  const s = mix(1, 0.73, p)
  const sway = t - 19
  const sweep = sin(sway * 0.72) * 0.04
  const x = 0.5 - 0.265 * cello + 0.09 * listen + 0.035 * sin(sway * 0.83)
  const y = 0.409 + 0.014 * cos(sway * 0.81) - 0.063 * (1 - entry) + 0.014 * rise
  const size =
    (0.691 +
      0.116 * first -
      0.187 * widen -
      0.266 * cello +
      0.136 * last -
      0.234 * listen +
      0.04 * rise) *
    (0.068 + 0.932 * entry)
  const fade = 1 - 0.55 * listen - 0.43 * cello
  const crowd = ease(70.5, 72.35, t) * (1 - ease(74.47, 75.9, t))
  const center = interpolate(
    [
      [49.77, -56, 37, 18],
      [50.26, -34, 17, -37],
      [52.5, -21, -8, -8],
      [55.52, -39, -18, 14],
      [57.66, -30, 4, -21],
      [60.34, -15, 6, -3],
      [63.39, -14, -9, 24],
      [66.03, -31, 10, -16],
      [69.87, -19, 7, -27],
      [72.74, -7, -9, -18],
      [75.52, -27, -14, 13],
      [78.7, -42, -22, 37],
    ],
    t,
    0.72,
  )
  const tilt = center[0]
  if (size > 0.006)
    add(
      "violin",
      "first",
      [
        x,
        y + p * 0.014,
        size * s,
        tilt * (1 - p * 0.45),
        center[1],
        center[2],
        1.23 + 0.085 * first - 0.21 * cello,
      ],
      fade,
    )

  const entrance = ease(50.06, 51.65, t)
  if (t >= 50.06 && t < 78.37) {
    const grow = 0.03 + 0.97 * entrance
    const wing = (1 - entrance) * 0.205
    // Right-hand cello enters with the first violins, then comes forward
    // for the lower octave. The endpin remains visible on its solo arc.
    add(
      "cello",
      "low",
      [
        0.79 + wing + sweep * 0.55 - 0.101 * cello + 0.07 * listen - 0.035 * widen,
        0.481 + 0.069 * first - 0.153 * cello + 0.023 * p * crowd,
        s * grow * (0.545 + 0.3 * cello - 0.083 * widen),
        14 + 13 * sweep - 20 * cello,
        4 + 10 * cos(sway * 0.44),
        -14 + 22 * sin(sway * 0.96),
        0.84 + 0.44 * cello,
      ],
      0.49 + 0.51 * cello - 0.16 * widen,
      -0.024,
    )
    add(
      "violin",
      "second",
      [
        0.175 - wing + 0.045 * widen + 0.5 * sweep - 0.35 * cello - 0.26 * listen,
        0.517 + 0.031 * sin(sway * 0.68) + 0.021 * p * crowd,
        s * grow * (0.515 - 0.08 * widen),
        -22 - 9 * cos(sway * 0.81),
        13,
        -5 + 19 * sin(0.85 * sway),
        0.91,
      ],
      0.6 - 0.19 * widen,
      0.02,
    )
  }
  if (t > 57.92 && t < 61.1) {
    const a = interpolate(
      [
        [57.92, -0.22, 0.87, 0.38, -44, 7, 21, 0.7],
        [58.91, 0.291, 0.474, 0.62, -29, 11, 12, 1.08],
        [59.65, 0.308, 0.47, 0.657, -21, 9, -12, 1.06],
        [60.21, 0.207, 0.484, 0.546, -13, 5, 5, 0.91],
        [60.76, -0.102, 0.927, 0.455, -42, -13, 28, 0.65],
        [61.1, -0.314, 1.22, 0.39, -34, -13, 28, 0.62],
      ],
      t,
    )
    a[0] -= (0.074 + 0.012 * ease(59.77, 60.27, t)) * p
    a[2] *= s
    a[3] *= 1 - 0.55 * p
    add("bassoon", "bass", a)
  }
  if (t > 50.1 && t < 76.76) {
    const inAir =
      ease(50.1, 52.2, t) *
      (1 - ease(56.8, 59.5, t) + ease(63.2, 65.6, t)) *
      (1 - ease(73.74, 76.2, t))
    for (const dir of [-1, 1]) {
      const above = 0.392 - 0.141 * widen - 0.052 * p - 0.025 * p * crowd - 0.024 * rise
      const centerX = 0.5 + dir * (above + 0.27 * (1 - inAir) + 0.023 * sin(sway * 0.55))
      const height = 0.153 + 0.009 * sin(sway * 0.54 + dir) - 0.009 * widen - 0.048 * p * crowd
      const length = (0.193 + 0.036 * widen - 0.031 * rise) * s * inAir * (1 - 0.39 * p * crowd)
      if (length > 0.005)
        add(
          "horn",
          dir < 0 ? "leftHorn" : "rightHorn",
          [
            centerX,
            height,
            length,
            -34 + dir * (9 + 6 * sin(sway * 0.95)),
            -27 + 8 * cos(sway),
            25 * dir,
            0.58,
          ],
          0.31 + 0.46 * widen - 0.16 * last,
          dir * 0.018,
        )
    }
  }
  if (t > 64.7 && t < 77.7 && p < 0.85) {
    const open = ease(64.7, 68, t) * (1 - ease(74.22, 77.7, t))
    for (const dir of [-1, 1]) {
      const along = 0.5 + dir * mix(0.68, 0.43, open)
      add(
        dir < 0 ? "viola" : "cello",
        dir < 0 ? "inner" : "outer",
        [
          along,
          0.641 + 0.047 * sin(sway * 0.6 + dir),
          s * (0.24 + 0.08 * open),
          dir * 21,
          8,
          dir * 22,
          0.705,
        ],
        0.36 + 0.14 * open,
        0.05 * dir,
      )
    }
  }
  if (t > 71.47 && t < 75.9) {
    const appear = ease(71.47, 72.79, t) * (1 - ease(74.42, 75.9, t))
    for (const dir of [-1, 1]) {
      const tilt = dir * 34
      add(
        "trumpet",
        dir > 0 ? "brass" : "brassLeft",
        [
          0.5 + dir * (0.366 - 0.066 * p + 0.35 * (1 - appear)),
          0.241 + 0.003 * p,
          (0.24 + 0.08 * rise) * s * (1 - 0.3 * p),
          tilt + dir * (t - 73) * 4,
          dir * 11,
          dir < 0 ? 162 : -18,
          0.86,
        ],
        0.88,
      )
    }
  }
}

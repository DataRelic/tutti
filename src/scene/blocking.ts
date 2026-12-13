import { calls, cascades } from "../music/falls.ts"
import { birdsong } from "../music/home.ts"
import type { Place, Role } from "./direction.ts"
import { bell, clamp, cos, ease, gate, interpolate, mix, sin } from "./math.ts"

// One identifier per physical model. A musician can move between shots
// without changing identity, including in the instant after a seek.
const desks = {
  silver: "flute",
  reed: "oboe",
  ebony: "clarinet",
  bass: "bassoon",
  first: "violin",
  second: "violin",
  pickup: "viola",
  low: "cello",
  deep: "doubleBass",
  leftHorn: "horn",
  rightHorn: "horn",
  thirdHorn: "horn",
  fourthHorn: "horn",
  brass: "trumpet",
  brassLeft: "trumpet",
  roll: "timpani",
} satisfies Record<string, Role>
type Desk = keyof typeof desks
type Mark = [
  x: number,
  y: number,
  size: number,
  roll: number,
  pitch: number,
  turn: number,
  focus: number,
]
type Track = [time: number, ...mark: Mark][]

function camera(t: number, aspect: number, add: Place) {
  const p = ease(1.47, 0.56, aspect)
  const slim = clamp(aspect / 0.53, 0.72, 1)
  function show(id: Desk, [x, y, size, roll, pitch, turn, focus]: Mark, phase = 0) {
    if (size < 0.002) return
    const role = desks[id]
    const angle =
      role === "flute"
        ? mix(roll, roll * 0.39 + 110, p * (1 - ease(214.5, 218.17, t)))
        : role === "clarinet" || role === "oboe"
          ? roll * (1 - 0.59 * p)
          : role === "bassoon"
            ? roll * (1 - 0.62 * p)
            : role === "trumpet" || role === "horn"
              ? roll
              : roll * (1 - 0.49 * p)
    const scale =
      role === "flute"
        ? mix(1, 0.565, p) * slim
        : role === "oboe" || role === "clarinet"
          ? mix(1, 0.683, p) * slim
          : role === "bassoon"
            ? mix(1, 0.75, p) * slim
            : role === "timpani" || role === "horn" || role === "trumpet"
              ? mix(1, 0.57, p) * slim
              : mix(1, 0.739, p) * slim
    const depth = 0.56 + 0.57 * focus + 0.078 * size
    const hero = role === "horn" && t > 121 && t < 159
    const framing = hero ? mix(0.831, 0.98, p) : 1
    add(
      role,
      id,
      [x, y - (hero ? 0.022 : 0), scale * size * framing, angle, pitch, turn, depth],
      clamp(focus),
      phase,
    )
  }
  function fly(id: Desk, keys: Track, phase = 0) {
    if (t < keys[0][0] || t > keys[keys.length - 1][0]) return
    show(id, interpolate(keys, t, 0.86) as Mark, phase)
  }
  return { show, fly, p }
}

export function early(t: number, aspect: number, add: Place) {
  const { fly, p } = camera(t, aspect, add)
  // From lake level, the silver tube rises, taking its reflection with it.
  fly("silver", [
    [-1, 0.53, 0.596, 0.97, 93, -1, -19, 0.72],
    [0.17, 0.482, 0.455, 1.254, 99, -13, 15, 1],
    [2.4, 0.455, 0.416, 1.33, 105, -16, 23, 1],
    [4.67, 0.525, 0.368, 1.48, 110, 4, -12, 1],
    [6.25, 0.509, 0.415, 1.502, 99, 15, -26, 1],
    [7.28, 0.456, 0.414, 1.34, 105, 6, -6, 1],
    [8.52, 0.332, 0.217, 0.869, 103, -6, 18, 0.53],
    [9.44, 0.218, 0.088, 0.68, 98, -16, 21, 0.29],
    [10.33, -0.286, -0.29, 0.58, 119, 23, 9, 0.06],
  ])
  fly("pickup", [
    [7.63, 1.22, 0.37, 0.31, 31, -12, 27, 0.56],
    [8.54, 0.675, 0.462, 0.569, 13, 9, 13, 1],
    [9.21, 0.663, 0.413, 0.63, 2, 11, -11, 1],
    [9.98, 0.812, 0.402, 0.446, 19, 6, -22, 0.57],
    [11.33, 1.29, 0.63, 0.36, 42, 19, -7, 0.16],
  ])
  fly("reed", [
    [9.02, -0.31, 0.86, 0.54, -11, -13, 35, 0.44],
    [10.03, 0.403, 0.415, 0.925, -49, -23, 14, 1],
    [12.4, 0.484, 0.378, 1.084, -54, -16, -7, 1],
    [14.82, 0.534, 0.43, 1.174, -63, -28, 23, 1],
    [16.4, 0.502, 0.396, 1.146, -49, -23, 7, 1],
    [17.37, 0.442, 0.42, 1.04, -58, -17, -24, 1],
    [18.5, 0.289 - p * 0.031, 0.315, 0.627, -37, -16, -9, 0.61],
    [19.25, 0.195, 0.121, 0.524, -42, -12, 7, 0.31],
    [19.91, -0.21, -0.51, 0.64, -52, -12, 17, 0.14],
  ])
  fly("bass", [
    [17.58, 1.32, 0.68, 0.36, 12, 16, 24, 0.34],
    [18.49, 0.649, 0.447, 0.72, 17, 8, -14, 1],
    [19.12, 0.577, 0.427, 0.79, 9, 12, -2, 1],
    [19.72, 0.91, 0.568, 0.396, 23, -8, 12, 0.51],
    [20.8, 1.33, 0.79, 0.41, 31, -9, 24, 0.22],
  ])
}

// Variations B, C and D. Two pairs of accented chords bracket two long
// climbs. The camera moves through the choir in the opposite direction
// the second time so that the two descending scales meet the water.
export function ravine(t: number, aspect: number, add: Place) {
  const { show, fly, p } = camera(t, aspect, add)
  const change = ease(95, 98.33, t)
  const second = t > 97.4
  const arch = second ? 1 : -1
  const a = second ? calls[2] : calls[0],
    b = second ? calls[3] : calls[1]
  const stamp = gate(a - 0.247, a + 1.415, 0.49, t) + gate(b - 0.28, b + 1.407, 0.48, t)
  const reply = gate(a + 1.081, b + 0.16, 0.443, t) + gate(b + 1.103, b + 2.812, 0.469, t)
  const rise = gate(87.84, 97.98, 2.1, t) + gate(108.4, 119.35, 2.28, t)
  const summit = bell(cascades[0], 1.27, t) + bell(cascades[1], 1.38, t)
  const tumbling = ease(91.44, 93.34, t) - ease(95.7, 98.17, t) + ease(111.9, 113.78, t)
  const close = ease(116.93, 121.96, t)
  const solo = gate(75.31, 83.17, 1.49, t) + gate(96.42, 103.89, 1.51, t)
  const opening = gate(a - 0.91, b + 3.09, 0.86, t)
  const poseFirst = interpolate(
    [
      [75.41, 0.4, 0.35, 0.47, -35, 7, 21],
      [77.83, 0.298, 0.41, 0.544, -22, 5, 21],
      [81.38, 0.255, 0.37, 0.515, -6, -9, -18],
      [82.89, 0.286, 0.56, 0.399, -24, 16, 7],
      [86.35, 0.221, 0.534, 0.424, -13, 8, -19],
      [88.45, 0.371, 0.431, 0.712, -27, -17, -21],
      [90.64, 0.541, 0.415, 0.834, -35, 6, 16],
      [91.845, 0.55, 0.396, 0.681, -19, 8, 24],
      [93.34, 0.504, 0.395, 0.61, -6, 1, -17],
      [96.02, 0.584, 0.413, 0.78, -31, -16, -28],
      [98.34, 0.738, 0.427, 0.46, 22, 18, -16],
      [101.95, 0.685, 0.373, 0.54, 14, 6, 21],
      [103.31, 0.756, 0.535, 0.382, 5, -12, 28],
      [106.21, 0.772, 0.541, 0.429, 19, -4, -1],
      [108.81, 0.59, 0.429, 0.7, 24, 16, -24],
      [110.79, 0.432, 0.404, 0.835, 16, 9, 17],
      [112.34, 0.453, 0.403, 0.68, -9, -14, 29],
      [113.86, 0.495, 0.4, 0.659, -21, -10, 5],
      [116.18, 0.505, 0.391, 0.872, -32, 12, -21],
      [118.84, 0.465, 0.397, 0.818, -33, 17, -8],
      [121.52, 0.498, 0.423, 0.712, -18, 8, 21],
      [123.37, 0.665, 0.441, 0.445, 12, 4, 19],
      [124.11, 0.69, 0.452, 0.42, 19, 6, 15],
    ],
    t,
    0.77,
  )
  const [x, y, length, roll, pitch, turn] = poseFirst
  const side = gate(a - 1.11, b + 3.183, 0.894, t)
  show("first", [
    mix(x, 0.244, side),
    mix(y, 0.596, side) + 0.013 * sin(t * 2),
    mix(length, 0.339 + 0.069 * stamp, side),
    mix(roll, -23, side),
    pitch,
    turn,
    1 - 0.43 * solo - 0.38 * opening - 0.38 * close,
  ])
  const violin = ease(87.62, 89.94, t) - ease(96.05, 98.34, t) + ease(108.11, 110.25, t)
  const retreat = ease(116.18, 119.85, t)
  const cx = mix(
    0.5 + (0.199 - 0.413 * change) * (1 + violin * 0.68) + 0.024 * sin(t * 0.9),
    0.876 - 0.031 * p,
    side,
  )
  show(
    "low",
    [
      cx + arch * retreat * 0.56,
      0.444 - 0.027 * solo + 0.088 * opening + 0.055 * violin - 0.04 * reply,
      mix(0.506 + 0.29 * solo - 0.079 * violin, 0.363 + 0.074 * reply, side) * (1 - retreat),
      12 - 29 * change + 9 * sin(t * 1.03),
      8 * cos(t),
      -22 * cos(t * 0.85),
      0.5 + 0.48 * solo + 0.27 * reply - 0.15 * violin,
    ],
    -0.019,
  )
  const bass = opening * (0.607 + 0.393 * reply)
  if (bass > 0.004) {
    show("bass", [
      0.648 - 0.038 * reply,
      0.405 + 0.039 * stamp,
      0.658 * bass + reply * 0.027,
      -13 + 4 * sin(2 * t),
      8,
      -16 * sin(t * 0.98),
      0.413 + 0.586 * reply,
    ])
  }
  for (const s of [-1, 1]) {
    const wing = s > 0
    const impact = gate(90.63, 97.67, 1.25, t) + gate(110.97, 118.88, 1.29, t)
    if (opening > 0) {
      const x = 0.282 - 0.621 * (1 - opening)
      const angle = wing ? 9 : 13
      show(wing ? "brass" : "brassLeft", [
        x + (wing ? 0.021 : -0.058),
        wing ? 0.325 : 0.126,
        (wing ? 0.436 + 0.122 * stamp : 0.264 + 0.048 * stamp) * opening * (1 - 0.19 * p),
        angle + stamp * 4,
        wing ? 6 : 11,
        wing ? -14 : 13,
        0.61 + 0.39 * stamp,
      ])
    } else if (impact > 0.007)
      show(wing ? "brass" : "brassLeft", [
        0.5 + s * (0.306 + 0.029 * rise - 0.033 * p + 0.34 * (1 - impact)),
        0.172 + 0.01 * sin(t + s),
        (0.24 + 0.08 * summit) * impact,
        s * (23 + 4 * summit),
        8 * s,
        wing ? -13 : 166,
        0.62 + 0.29 * summit,
      ])
    const doorway = gate(87.46, 97.78, 1.16, t) + gate(107.99, 119.27, 1.31, t)
    if (doorway > 0)
      show(
        wing ? "rightHorn" : "leftHorn",
        [
          0.5 + s * (0.404 - 0.014 * p),
          0.32 + 0.028 * rise - 0.031 * stamp,
          0.203 * doorway * (1 - 0.31 * p),
          -35 + s * 17,
          -28,
          17 * s,
          0.43 + 0.28 * summit,
        ],
        s * 0.016,
      )
  }
  const section = gate(87.62, 97.86, 1.56, t) + gate(108.21, 120.38, 1.51, t)
  if (section > 0) {
    show(
      "second",
      [
        0.5 + (0.269 - 0.53 * change) * -1,
        0.55 - 0.043 * tumbling,
        (0.428 - 0.048 * p) * section,
        -19 + 37 * change,
        11,
        -15 + 34 * change,
        0.64,
      ],
      0.027,
    )
    if (aspect > 1.15)
      show(
        "pickup",
        [
          0.5 + (0.416 - 0.832 * change) * -1,
          0.64 + 0.021 * cos(t),
          0.269 * section,
          -21 + 45 * change,
          13,
          22,
          0.39,
        ],
        0.035,
      )
  }
  // A low bass pluck marks the foot of each climb.
  if (p < 0.74)
    for (const start of [88, 108.54]) {
      const v = gate(start - 0.74, start + 1.51, 0.73, t)
      if (v > 0) show("deep", [0.5 - arch * 0.352, 1.25 - 0.733 * v, 0.422, 23 * arch, 5, 14, 0.67])
    }
  if (t < 82)
    fly(
      "second",
      [
        [75.46, 0.163, 0.61, 0.387, -29, 11, 16, 0.47],
        [77.76, 0.141, 0.656, 0.32, -29, 9, 3, 0.44],
        [79.76, -0.28, 0.834, 0.28, -46, 3, -14, 0.16],
      ],
      0.027,
    )
}

export function lakeside(t: number, aspect: number, add: Place) {
  const { fly, show, p } = camera(t, aspect, add)
  // The bell tilts into the light. The opposite bank belongs to the plucked
  // first violins, whose bow will cross back into frame with the long chord.
  fly("leftHorn", [
    [121.79, -0.469, 0.93, 0.39, -55, -33, 58, 0.26],
    [122.83, 0.1, 0.572, 0.424, -36, -23, 41, 0.78],
    [123.49, 0.348, 0.365, 0.688, -25, -33, 18, 1],
    [125.91, 0.384, 0.403, 0.726, -38, -18, 31, 1],
    [128.23, 0.339, 0.359, 0.738, -42, -26, 5, 1],
    [129.48, 0.326, 0.385, 0.792, -23, -29, -14, 1],
    [130.81, 0.393, 0.366, 0.741, -14, -32, 23, 1],
    [132.33, 0.469, 0.404, 0.711, -28, -36, 38, 1],
    [133.28, 0.182 - 0.062 * p, 0.57, 0.394, -41, -23, 23, 0.44],
    [134.56, -0.32, 0.82, 0.39, -33, -8, -18, 0.16],
  ])
  fly("first", [
    [124.11, 0.69, 0.452, 0.42, 19, 6, 15, 0.62],
    [125.913, 0.76, 0.411, 0.561, 24, 7, 9, 0.85],
    [128.19, 0.762, 0.45, 0.605, 12, -7, -13, 0.88],
    [129.45, 0.774, 0.438, 0.625, 4, -3, -19, 0.9],
    [130.87, 0.748, 0.392, 0.519, 8, 7, 21, 0.78],
    [132.06, 0.794, 0.456, 0.493, 17, 9, 24, 0.62],
    [133.16, 0.928 + 0.042 * p, 0.514, 0.367, 13, 7, 19, 0.47],
    [134.59, 1.25, 0.641, 0.256, 29, 5, -12, 0.34],
    [137.28, 1.456, 0.735, 0.285, 37, 8, -17, 0.16],
  ])
  fly("silver", [
    [132.039, -0.187, -0.45, 0.74, 132, 34, -8, 0.42],
    [133.24, 0.367 - 0.055 * p, 0.254 + 0.094 * p, 0.883, 104, -13, -7, 1],
    [135.22, 0.338, 0.317, 0.887, 107, -13, 8, 1],
    [136.36, 0.337, 0.328, 0.87, 109, 7, 22, 0.86],
    [137.98, 0.489, 0.151, 0.426, 94, 12, -16, 0.62],
    [140.34, 0.532, 0.132, 0.404, 96, 3, 12, 0.54],
    [143.5, 0.507, 0.123, 0.418, 99, -3, 27, 0.56],
    [145.22, 0.517, 0.142, 0.483, 94, -9, 12, 0.58],
    [148.41, 0.517, 0.137, 0.517, 99, -6, -7, 0.68],
    [151.01, 0.498, 0.159, 0.478, 103, -7, -14, 0.64],
    [153.39, 0.724, 0.201, 0.607, 92, 3, 8, 0.78],
    [154.54, 1.363, -0.074, 0.47, 78, -9, 12, 0.22],
  ])
  fly("ebony", [
    [132.18, 0.659, -0.39, 0.337, 21, -6, -26, 0.21],
    [133.214, 0.701, 0.379, 0.608, -20, -16, 11, 0.812],
    [135.46, 0.69, 0.416, 0.692, -36, -18, -9, 0.84],
    [136.63, 0.717, 0.387, 0.773, -32, -21, -17, 0.94],
    [137.47, 0.765, 0.386, 0.682, -31, -13, 28, 0.53],
    [138.388, 1.27, 0.117, 0.37, -17, 8, 24, 0.17],
  ])
  // Three timbres on the same line, low to high. Let the oboe have the
  // close view for the two little leaping questions in bars 60 and 61.
  const entry = ease(136.86, 138.02, t)
  const bow = gate(137.18, 145.95, 1.16, t)
  const question = gate(144.25, 153.3, 1.43, t)
  const depart = ease(152.19, 153.461, t)
  const q = bell(147.68, 0.54, t) + bell(150.15, 0.59, t)
  if (entry > 0 && depart < 1) {
    show("low", [
      0.245 + 0.007 * bow - 0.02 * question - (1 - entry) * 0.56 - depart * 0.72,
      0.431 + 0.027 * cos(t * 1.04) + 0.056 * question + 0.21 * (1 - entry),
      0.61 + 0.118 * bow - 0.101 * question,
      -17 + 8 * sin(t) + 6 * question,
      -8 + 14 * cos(t * 0.62),
      18 * sin(t * 1.04),
      0.69 + 0.31 * bow,
    ])
    show("bass", [
      0.817 + 0.18 * (1 - entry) - 0.022 * bow + 0.032 * question + depart * 0.6,
      0.416 + 0.023 * sin(t * 0.71) - 0.77 * (1 - entry) + 0.018 * question,
      0.649 - 0.071 * question,
      9 + 8 * sin(t * 0.87) + 3 * p,
      -4 + 11 * cos(t * 1.21),
      7 + 13 * sin(t),
      0.81 - 0.14 * question,
    ])
    show("reed", [
      0.498 + 0.027 * bow + 0.019 * question + 0.108 * (1 - entry) + 0.189 * depart,
      0.442 + 0.019 * sin(t * 1.27) + 0.76 * (1 - entry) + depart * 1.17 - 0.043 * q,
      0.566 + 0.255 * question + 0.041 * q,
      -31 - 5 * sin(t * 1.16) - 19 * question,
      -20 + 9 * sin(t * 1.3),
      -17 * cos(t * 0.96),
      0.78 + 0.22 * question,
    ])
    const beat = gate(137.32, 143.98, 0.783, t) + gate(144.56, 152.87, 0.674, t)
    if (beat > 0 && p < 0.72)
      show("roll", [0.084 - 0.244 * (1 - beat), 0.595, 0.202, 4, 36, 13, 0.4])
  }
  fly("leftHorn", [
    [151.885, -0.32, 0.799, 0.31, -8, -11, 32, 0.26],
    [152.61, 0.376, 0.432, 0.527, -22, -22, 19, 0.87],
    [153.86, 0.443, 0.401, 0.622, -38, -28, -6, 1],
    [155.22, 0.509, 0.387, 0.741, -41, -26, -21, 1],
    [156.5, 0.523, 0.384, 0.722, -27, -35, 7, 1],
    [157.78, 0.681, 0.345, 0.558, -17, -31, 21, 0.76],
    [158.66, 0.934, 0.265, 0.329, -18, -27, 34, 0.36],
    [159.771, 1.37, 0.132, 0.297, -9, -18, 44, 0.12],
  ])
}

export function orchard(t: number, aspect: number, add: Place) {
  const { fly, p, show } = camera(t, aspect, add)
  fly("first", [
    [156.936, -0.32, 0.943, 0.421, -61, -6, 37, 0.38],
    [158.253, 0.392, 0.45, 0.674, -27, -9, 18, 1],
    [159.738, 0.472, 0.409, 0.788, -11, 8, -9, 1],
    [161.117, 0.519, 0.398, 0.801, -19, 16, -24, 1],
    [162.47, 0.45, 0.414, 0.773, -26, -11, 17, 1],
    [163.75, 0.22, 0.517, 0.519, -19, 6, 26, 0.55],
    [165.01, 0.155, 0.596, 0.417, -23, 8, -13, 0.42],
    [167.642, 0.121 - 0.076 * p, 0.588, 0.321, -16, 7, 15, 0.35],
    [170.65, -0.345, 0.826, 0.24, -34, -13, 34, 0.16],
  ])
  fly(
    "second",
    [
      [157.92, 1.35, 0.96, 0.456, 41, -12, -29, 0.24],
      [159.35, 0.754, 0.499, 0.426, 22, 12, 17, 0.47],
      [161.653, 0.792, 0.509, 0.47, 13, 9, -14, 0.51],
      [163.27, 1.21, 0.737, 0.324, -2, 16, -27, 0.13],
    ],
    0.033,
  )
  // Hear the trill in two registers. The black wood and the silver flute
  // keep different sides of the screen when their answers grow shorter.
  fly("ebony", [
    [162.49, 1.25, 0.829, 0.65, -11, 3, 52, 0.24],
    [163.72, 0.592, 0.401, 0.947, -43, -15, 21, 1],
    [165.245, 0.557, 0.383, 1.017, -46, -24, -13, 1],
    [166.38, 0.575, 0.406, 1.13, -61, -23, -18, 1],
    [168.47, 0.494, 0.383, 1.176, -54, -21, 14, 1],
    [169.93, 0.529, 0.441, 0.92, -39, -13, 27, 1],
    [170.57, 0.79, 0.448, 0.63, -23, -9, 7, 0.45],
    [171.65, 1.29, 0.35, 0.416, -17, 12, -7, 0.2],
  ])
  fly("first", [
    [174.795, -0.21, 0.95, 0.38, -44, 7, 27, 0.21],
    [175.767, 0.177, 0.539, 0.396, -27, -14, 19, 0.46],
    [178.48, 0.115 - 0.063 * p, 0.532, 0.313, -19, 9, -12, 0.48],
    [180.26, 0.136, 0.631, 0.329, -9, 16, -18, 0.31],
    [182, -0.22, 0.829, 0.29, -39, 8, -27, 0.16],
  ])
  fly("ebony", [
    [174.728, 1.32, 0.631, 0.658, -12, 1, 44, 0.31],
    [175.737, 0.637, 0.386, 0.885, -36, -18, 13, 1],
    [177.321, 0.546, 0.423, 1.045, -53, -23, -13, 1],
    [178.488, 0.534, 0.396, 1.117, -61, -19, -25, 1],
    [180.318, 0.556, 0.416, 1.033, -41, -21, 2, 1],
    [181.602, 0.79, 0.382, 0.669, -28, -12, 17, 0.55],
    [183.294, 0.814, 0.421, 0.558, -17, -4, 23, 0.38],
    [184.318, 0.565, 0.407, 0.99, -54, -26, 17, 1],
    [185.514, 0.502, 0.394, 1.126, -56, -19, -17, 1],
    [186.265, 0.61, 0.387, 0.928, -41, -14, -23, 1],
    [186.94, 0.778, 0.422, 0.647, -27, -13, 12, 0.5],
    [187.618, 0.751, 0.409, 0.674, -31, -9, 17, 0.48],
    [188.313, 0.658, 0.399, 0.845, -47, -19, -8, 1],
    [189.061, 0.692, 0.39, 0.82, -42, -24, -9, 0.92],
    [189.651, 0.769, 0.412, 0.631, -24, -8, 7, 0.47],
    [190.446, 0.728, 0.44, 0.659, -21, -19, 18, 0.51],
    [190.995, 0.539, 0.421, 0.866, -42, -24, -12, 1],
    [191.737, 0.515, 0.374, 0.839, -47, -19, -23, 0.93],
    [192.341, 0.594, 0.284, 0.221, -52, -12, 16, 0.47],
    [192.764, 0.499, 0.365, 0, -68, 12, 47, 0],
  ])
  const trills = birdsong.reduce((a, at) => a + bell(at + 0.172, 0.239, t), 0)
  const close = gate(169.631, 176.477, 0.904, t)
  const division = gate(180.932, 184.929, 0.782, t) + gate(186.179, 191.84, 0.786, t)
  const lighter = gate(187.69, 188.997, 0.528, t) + gate(190.28, 191.71, 0.56, t)
  if (close + division > 0) {
    const appear = close + division
    show("silver", [
      0.315 + 0.132 * close + 0.044 * trills - 0.061 * lighter - 0.745 * (1 - appear),
      0.443 -
        0.057 * trills -
        0.073 * close +
        0.105 * lighter +
        0.019 * sin(t * 1.76) -
        0.37 * (1 - appear),
      (0.827 + 0.242 * close + 0.112 * trills - 0.173 * lighter) * (1 - 0.11 * p),
      103 + 9 * sin(t * 2.15) - 5 * trills + (1 - appear) * 21,
      -17 + 9 * cos(t * 1.8),
      18 * sin(t * 1.28),
      1 - 0.539 * lighter,
    ])
  }
  // A quietly answering horn sits below the trills.
  if (close > 0.03 && p < 0.89)
    show("rightHorn", [
      0.882 + 0.24 * (1 - close),
      0.54,
      0.244 + 0.063 * trills,
      -35 + 13 * trills,
      -19,
      -17,
      0.49 + 0.22 * trills,
    ])
}

export function homeward(t: number, aspect: number, add: Place) {
  const { show, fly, p } = camera(t, aspect, add)
  if (t < 211.31) {
    // The return grows upwards from the two plucking bass desks. The
    // second pair of horns opens out like the wings of the first bird.
    const enter = ease(193.718, 194.695, t)
    const open = ease(194.24, 197.29, t)
    const leave = ease(199.22, 201.15, t)
    const bloom = bell(197.64, 0.924, t)
    if (enter > 0 && leave < 1)
      for (const side of [-1, 1]) {
        const x = 0.5 + side * (0.126 + 0.018 * open + 0.042 * p + 0.429 * leave)
        const size = (0.294 + 0.056 * bloom) * enter * (1 - leave)
        show(
          side < 0 ? "leftHorn" : "rightHorn",
          [
            x,
            0.225 + 0.006 * p + 0.238 * (1 - enter) - 0.33 * leave,
            size,
            -31 + side * (12 + 13 * open),
            -29 + 3 * side,
            side * 27,
            0.86 + 0.14 * bloom,
          ],
          side * 0.008,
        )
        show(
          side < 0 ? "thirdHorn" : "fourthHorn",
          [
            0.5 +
              side *
                (0.293 +
                  0.061 * p +
                  (0.087 - 0.061 * p) * open +
                  0.142 * (1 - enter) +
                  0.25 * leave),
            0.204 - 0.032 * open - 0.084 * p + 0.005 * open * p - 0.31 * leave,
            (0.176 + 0.066 * bloom) * enter * (1 - leave) * (1 - 0.18 * p),
            -27 + 24 * side,
            -32,
            -side * 13,
            0.51 + 0.16 * open,
          ],
          side * 0.012,
        )
      }
    fly("low", [
      [193.741, -0.293, 1.26, 0.322, -41, -8, 32, 0.41],
      [194.62, 0.216, 0.56, 0.487, -14, -9, 16, 0.91],
      [197.05, 0.235, 0.569, 0.505, -7, 14, -14, 0.95],
      [198.48, 0.243, 0.561, 0.534, -16, 11, 19, 0.93],
      [199.72, 0.17, 0.583, 0.431, -22, 13, -8, 0.5],
      [200.31, -0.134, 0.851, 0.334, -39, -9, 17, 0.34],
      [201.168, -0.441, 1.095, 0.405, -31, -14, 29, 0.26],
    ])
    fly("deep", [
      [193.715, 1.212, 1.354, 0.374, 36, 7, -24, 0.48],
      [194.61, 0.774, 0.555, 0.537, 14, -7, -13, 0.92],
      [197.052, 0.761, 0.568, 0.588, 8, 2, 16, 1],
      [198.48, 0.763, 0.561, 0.58, 11, -11, -19, 1],
      [200.12, 0.799, 0.554, 0.528, 23, 11, -7, 0.67],
      [201.383, 1.355, 0.82, 0.427, 54, -8, 21, 0.26],
    ])
    fly("silver", [
      [199.294, -0.366, 0.169, 0.874, 126, -19, 42, 0.49],
      [200.213, 0.411, 0.351, 1.079, 111, -11, 11, 1],
      [201.638, 0.48, 0.384, 1.155, 99, -13, -18, 1],
      [202.923, 0.517, 0.433, 1.295, 101, 12, -29, 1],
      [204.333, 0.47, 0.397, 1.247, 113, 6, 14, 1],
      [205.455, 0.312, 0.221, 0.795, 101, -7, 22, 0.57],
      [206.563, -0.248, -0.186, 0.745, 128, 12, -17, 0.16],
    ])
    fly("bass", [
      [204.481, 1.268, 0.963, 0.551, 18, -8, -7, 0.35],
      [205.496, 0.621, 0.427, 0.648, 16, 9, 16, 1],
      [206.867, 0.507, 0.421, 0.673, -6, -2, -19, 1],
      [208.178, 0.497, 0.433, 0.735, -24, -14, 9, 1],
      [209.628, 0.496, 0.412, 0.713, -17, 2, 22, 1],
      [210.58, 0.503, 0.427, 0.681, 6, 11, -9, 1],
      [211.35, 0.777, 0.417, 0.44, 18, -6, -13, 0.57],
    ])
    for (const [id, s] of [
      ["reed", -1],
      ["ebony", 1],
    ] as const) {
      const on = gate(205.498, 211.311, 1.3, t)
      if (on > 0)
        show(id, [
          0.5 + s * (0.317 + 0.438 * (1 - on)),
          0.389 + 0.058 * sin(t + s),
          0.48 + 0.051 * on,
          21 * s,
          -17,
          12 * s,
          0.453 + 0.177 * on,
        ])
    }
  }
  if (t < 210.25) return
  // The star comes home. Arrange all eleven voices around a patch of
  // open air, the exact place where the sun will catch the final chord.
  const reveal = ease(215.98, 218.59, t)
  const enter = ease(210.25, 211.45, t)
  const swell = bell(221.965, 2.241, t)
  const release = ease(224.433, 227.632, t)
  const size = (1 + 0.114 * swell) * (1 - release)
  const spacing = 1 + 0.031 * swell - 0.148 * release
  const ring: [Desk, number, number, number, number, number, number][] = [
    ["silver", 0.5, 0.113, 0.455 - 0.086 * p, 92, -7, 4],
    ["ebony", 0.717, 0.208 + 0.017 * p, 0.347, -41, -22, 9],
    ["reed", 0.283, 0.208 + 0.017 * p, 0.348, 42, -18, -9],
    ["rightHorn", 0.89, 0.318, 0.208, -19, -23, -17],
    ["leftHorn", 0.11, 0.306, 0.204, -36, -23, 18],
    ["brass", 0.867 - 0.016 * p, 0.128 - 0.02 * p, 0.205 - 0.012 * p, 16, 6, -6],
    ["brassLeft", 0.133 + 0.016 * p, 0.128 - 0.02 * p, 0.205 - 0.012 * p, -16, -7, 163],
    ["bass", 0.811, 0.551, 0.349, -16, 8, -14],
    ["deep", 0.153, 0.563, 0.334, -2, -6, -23],
    ["low", 0.667, 0.61, 0.323, 9, 9, 17],
    ["pickup", 0.265, 0.637 + 0.074 * p, 0.214, 17, -8, 12],
    ["roll", 0.516, 0.651 + 0.021 * p, 0.178, 0, 31, -12],
    ["first", 0.379 - 0.042 * p, 0.587 - 0.066 * p, 0.285, -11, 7, -13],
  ]
  for (const [index, [id, x, y, length, tilt, pitch, swivel]] of ring.entries()) {
    if (t < 211.31 && id === "bass") continue
    const theta = Math.atan2(x - 0.5, 0.427 - y)
    const wind = sin(t * 0.673 + theta)
    const target: Mark = [
      0.5 + (x - 0.5) * spacing + 0.009 * wind,
      0.409 + (y - 0.409) * spacing + 0.009 * cos(t * 0.73 + theta),
      length * size * (1 - 0.226 * p),
      tilt + sin(t * 0.72 + theta) * 4,
      pitch + 5 * cos(t + 0.5 * index),
      swivel + 8 * sin(t * 0.67 + theta),
      0.86 + 0.125 * swell,
    ]
    const hold: Partial<Record<Desk, Mark>> = {
      first: [
        0.442 - 0.85 * (1 - enter),
        0.397 + 0.23 * (1 - enter),
        0.69 + 0.043 * sin(t * 1.41),
        -24 + 8 * sin(t),
        6,
        17 * cos(t),
        1,
      ],
      low: [0.751 + 0.62 * (1 - enter), 0.453, 0.531, 11, 12, -19, 0.74],
      leftHorn: [0.17 - 0.38 * (1 - enter), 0.266, 0.279, -18, -28, 17, 0.7],
      bass: [0.785 + 0.466 * ease(211.39, 213.665, t), 0.424, 0.438, 18, -8, -13, 0.55],
    }
    const from = hold[id] ?? [
      0.5 + sin(theta) * 0.75,
      0.428 - cos(theta) * 0.925,
      0.224,
      tilt * 1.52,
      pitch,
      swivel + 39,
      0.33,
    ]
    const u = hold[id]
      ? reveal
      : ease(216.432 + 0.35 * cos(theta * 3), 218.545 + 0.14 * sin(theta), t)
    if (!hold[id] && u <= 0.001) continue
    const pose = target.map((n, k) => mix(from[k], n, u)) as Mark
    if (hold[id] || u > 0) show(id, pose, 0.006 * sin(index * 18))
  }
}

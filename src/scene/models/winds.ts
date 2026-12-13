import { Group, type ShaderMaterial } from "three"
import { lastNote } from "../../music/score.ts"
import { ease, mix, PI, sin, TAU, type V3 } from "../math.ts"
import { finish, Workshop } from "./workshop.ts"

const { gold, silver, bore, ebony, ivory, red, darkMetal } = finish

// Six main fingers, plus the auxiliary lever. Represent the usual finger
// patterns in this register without simulating every mechanical linkage.
const fingering: Record<number, string> = {
  64: "1111100",
  66: "1110100",
  69: "1100000",
  81: "1100000",
  80: "1110001",
  82: "1001000",
  83: "1000000",
  84: "1000000",
  85: "0000000",
  87: "1111111",
  88: "1101100",
  90: "1010010",
  68: "1110001",
  70: "1001000",
  71: "1000000",
  72: "1001000",
  73: "0000000",
  75: "1111111",
  76: "1111100",
  78: "1110100",
}

function rail(
  w: Workshop,
  x: number,
  z: number,
  from: number,
  to: number,
  count: number,
  radius = 1.4,
) {
  w.rod([x, from, z], [x, to, z], radius, silver)
  for (let i = 0; i <= count; i++) {
    const y = mix(from, to, i / count)
    w.rod([x * 0.46, y, z * 0.45], [x, y, z], radius * 1.12, silver)
    w.rod([x, y - 3, z], [x, y + 3, z], radius * 1.33, silver)
    w.drop([x, y, z], [2.5, 2.1, 2.5], silver, 10)
    w.rod([x, y, z], [x, y, z + 2.7], 1.2, gold)
    w.block([x, y, z + 2.7], [0.51, 1.8, 0.14], darkMetal)
  }
}

function button(w: Workshop, x: number, y: number, z: number, r: number, pearl: boolean) {
  w.rod([x, y, z - 1.6], [x, y, z], r * 0.95, ivory, r, 24)
  w.rod([x, y, z], [x, y, z + 2], r, silver, r, 28)
  w.ring([x, y, z + 0.2], r, 0.48, gold, 0, 24)
  w.ring([x, y, z + 2], r * 0.94, 0.7, silver, 0, 28)
  w.drop([x, y, z + 2], [r, r, 1.6], silver, 22)
  if (pearl) {
    w.drop([x, y, z + 3.1], [r * 0.6, r * 0.6, 0.8], silver, 14)
    w.ring([x, y, z + 3.72], r * 0.39, 0.56, silver, 0, 18)
    w.rod([x, y, z + 3.5], [x, y, z + 4.08], r * 0.32, bore, r * 0.32, 18)
  }
}

// A pad pivots about its hinge. Its seat and chimney stay fixed on the tube.
type Reed = "flute" | "oboe" | "clarinet"

function keywork(w: Workshop, body: Group, material: ShaderMaterial, player: Reed) {
  const oboe = player === "oboe"
  const clarinet = player === "clarinet"
  const keys: { arm: Group; index: number; direction: number }[] = []
  const layout = clarinet
    ? [
        [145, 6, -1],
        [115, 6, -1],
        [88, 7, 0],
        [59, 7.4, 1],
        [31, 7.6, 2],
        [-25, 8, 3],
        [-57, 8.4, 4],
        [-91, 8.3, 5],
        [-126, 9, 6],
        [-165, 9, -1],
        [-201, 10, -1],
      ]
    : oboe
      ? [
          [237, 4, -1],
          [190, 4, -1],
          [136, 7, 0],
          [118, 4, -1],
          [102, 7, 1],
          [83, 4, -1],
          [65, 7, 2],
          [4, 8, 3],
          [-15, 5, -1],
          [-32, 8, 4],
          [-48, 4, -1],
          [-67, 8, 5],
          [-132, 8.5, 6],
          [-172, 6, -1],
          [-209, 9, -1],
          [-253, 9, -1],
        ]
      : [
          [-16, 7, 0],
          [-38, 8, -1],
          [-58, 9, 1],
          [-79, 9, -1],
          [-99, 9.3, 2],
          [-121, 9, 2],
          [-147, 9.5, -1],
          [-171, 9.8, 3],
          [-195, 9.8, 4],
          [-219, 9.8, 5],
          [-246, 9, -1],
          [-272, 9, -1],
          [-302, 9, -1],
        ]
  for (const [j, [y, r, finger]] of layout.entries()) {
    const arm = new Group()
    const side = clarinet ? (y > 0 ? -1 : 1) : oboe ? (y > 60 || y < -125 ? -1 : 1) : -1
    const off = clarinet
      ? j === 0 || j === 9
        ? -8
        : 0
      : oboe
        ? y < -100
          ? j % 2 === 0
            ? -12
            : 11
          : 0
        : j === 5 || j === 4
          ? 5
          : 0
    const hinge = clarinet ? side * 18 : oboe ? side * (y < 0 ? 17 : 15) : -14
    const base = clarinet ? (y < 0 ? 17 : 15.5) : oboe ? (y < 0 ? 14.8 : 13.2) : 12.1
    const z = base + (oboe && off ? -2.3 : 1.8)
    w.rod(
      [off, y, z - 6],
      [off, y, z + 0.5],
      r * 0.86,
      oboe || clarinet ? ebony : silver,
      r * 0.86,
      20,
    )
    w.rod([off, y, z + 0.5], [off, y, z + 0.82], r * 0.7, bore, r * 0.7, 20)
    w.ring([off, y, z + 0.63], r * 0.8, 0.7, oboe || clarinet ? ebony : silver, 0, 20)
    const plate = finger !== -1 ? new Workshop() : w
    const top = z + 3
    if (clarinet && finger >= 0 && finger < 6) {
      // The Boehm rings leave a clear open finger hole through the centre.
      plate.ring([off, y, top + 2], r * 0.93, 1.31, silver, 0, 24)
      plate.ring([off, y, top + 2.6], r * 0.75, 0.58, gold, 0, 24)
      w.rod([off, y, z], [off, y, z + 1.79], r * 0.736, bore, r * 0.736, 22)
    } else
      button(plate, off, y, top, r, finger !== -1 && finger < 6 && (oboe || (j > 0 && j !== 5)))
    const path: V3[] = [
      [hinge, y, 11],
      [hinge * 0.9, y, top + 2.5],
      [off + r * side, y, top + 3],
      [off + side * r * 0.54, y, top + 3.1],
    ]
    plate.pipe(path, 1.27, silver, false, 8)
    if (finger !== -1) {
      const cup = plate.mesh(material)
      cup.position.set(-hinge, -y, -11)
      arm.add(cup)
      arm.position.set(hinge, y, 11)
      body.add(arm)
      keys.push({ arm, index: finger, direction: side })
    }
  }
  return (t: number) => {
    const curr = lastNote(player, t + 0.04)
    const prev = curr ? lastNote(player, curr.at - 0.001) : undefined
    const u = curr ? ease(curr.at - 0.04, curr.at + 0.037, t) : 0
    const a = prev && curr && curr.at - prev.until < 0.2 ? fingering[prev.pitch] : ""
    const b = curr && t < curr.until ? fingering[curr.pitch] : ""
    const trill = curr?.touch === "trill" && t > curr.at && t < curr.until
    for (const { arm, index, direction } of keys) {
      const held =
        trill && index === (clarinet ? 1 : 0)
          ? 0.5 + 0.5 * sin(TAU * 8.46 * (t - curr.at))
          : mix(Number(a?.[index] === "1"), Number(b?.[index] === "1"), u)
      arm.rotation.y = direction * (0.305 * (1 - held) + 0.014)
    }
  }
}

function levers(w: Workshop, x: number, y: number, z: number, length: number, angle: number) {
  w.pipe(
    [
      [x * 0.55, y + length, 8],
      [x * 0.86, y + length * 0.4, z * 0.85],
      [x, y, z],
    ],
    1.3,
    silver,
  )
  w.drop([x, y, z], [3.6, 9, 1.86], silver, 16, [0.16, 0, angle])
}

function flute(w: Workshop) {
  // Head, main tube, tenons and open foot.
  w.turn(
    [
      [-332, 11.7],
      [-328, 11.7],
      [-322, 11.35],
      [-231, 11.35],
      [-228, 12.25],
      [-226, 11.8],
      [78, 11.8],
      [81, 12.65],
      [114, 12.65],
      [118, 11.6],
      [314, 10.65],
      [326, 10.8],
    ],
    silver,
  )
  w.turn(
    [
      [-332, 10],
      [-312, 10],
      [-288, 9],
    ],
    bore,
  )
  w.turn(
    [
      [-332, 10],
      [-332.7, 10.7],
      [-332.2, 11.7],
      [-330, 12.4],
      [-329, 11.7],
    ],
    gold,
  )
  for (const y of [-328, -229, -225, 82, 86, 111, 116, 320, 324]) {
    const radius = y >= 320 ? 11.2 : y > 80 ? 12.9 : 12
    w.ring([0, y, 0], radius, 0.88, gold)
    w.ring([0, y + 1.6, 0], radius, 0.59, silver)
  }
  w.turn(
    [
      [320, 10.8],
      [325, 12.8],
      [329, 12.8],
      [331, 11.5],
      [332, 8],
      [332, 0],
    ],
    gold,
  )
  // Lip plate with an inset oval and rolled, gold-plated edge.
  w.drop([0, 256, 7.4], [15.4, 28.3, 8.2], gold, 34)
  w.drop([0, 256, 8.3], [15.1, 27.7, 8], silver, 34)
  w.drop([0, 256, 15.95], [6.1, 8.3, 1.05], gold, 26)
  w.drop([0, 256, 16.79], [5.3, 7.55, 0.5], bore, 26)
  rail(w, -14, 11, 30, -224, 5, 1.95)
  rail(w, -15, 6, 40, -54, 2, 1.1)
  rail(w, -18, 8, -62, -220, 3, 1.26)
  rail(w, -14, 10, -236, -314, 2, 1.5)
  for (const y of [2, -72, -102, -145, -191, -246]) {
    w.rod([-14, y - 4, 11], [-14, y + 3, 11], 2.42, gold)
  }
  for (const [x, y, length] of [
    [15, -75, -12],
    [15, -171, -21],
    [-16, -119, 38],
    [-19, -238, -38],
    [16, -249, -30],
  ]) {
    levers(w, x, y, 14, length, 0.27)
  }
  w.rod([-12, -267, 16], [-12, -248, 16], 3.1, gold)
  w.drop([3, -48, -14], [8, 16, 2], silver)
  w.pipe(
    [
      [0, -28, -8],
      [0, -30, -16],
      [3, -48, -14],
    ],
    2,
    silver,
  )
}

function oboe(w: Workshop) {
  w.turn(
    [
      [-332, 18],
      [-331, 22],
      [-329, 25],
      [-326, 26.8],
      [-321, 28.2],
      [-316, 28],
      [-311, 26.6],
      [-306, 23.2],
      [-299, 21],
      [-275, 19.5],
      [-205, 16],
      [-202, 16.5],
      [-196, 15.5],
      [-3, 14.2],
      [11, 14.3],
      [14, 14.9],
      [21, 14.9],
      [22, 13.3],
      [247, 12.6],
      [253, 13.6],
      [256, 13.15],
      [263, 15.05],
      [268, 15.6],
      [273, 14.3],
      [277, 9.4],
      [280, 7],
      [280, 0],
    ],
    ebony,
  )
  w.turn(
    [
      [-332, 18.3],
      [-322, 16.5],
      [-297, 13],
      [-285, 0],
    ],
    bore,
  )
  for (const [y, r] of [
    [-327, 26.3],
    [-322, 28.24],
    [-320, 28.44],
    [-209, 16.4],
    [-205, 16.6],
    [15, 15.1],
    [20, 15.3],
    [252, 13.3],
    [274, 13.4],
  ]) {
    w.ring([0, y, 0], r, 0.85, y === -322 || y === -205 || y === 15 ? silver : gold)
  }
  w.rod([0, -206, 0], [0, -199, 0], 16.2, silver)
  w.rod([0, 15, 0], [0, 20, 0], 14.9, silver)
  // Bell decoration.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    w.drop([Math.sin(a) * 3.9, -288 + Math.cos(a) * 3.9, 20.56], [0.46, 2.74, 0.56], gold, 8, [
      0,
      0,
      -a,
    ])
  }
  w.ring([0, -288, 20.46], 7, 0.32, gold, 0)
  w.rod([0, 279, 0], [0, 297, 0], 3.16, gold, 2.6)
  w.rod([0, 290, 0], [0, 305, 0], 3.7, red, 2.96)
  for (let i = 0; i < 12; i++)
    w.ring([0, 291 + i, 0], 3.55 - i * 0.045, 0.32, i % 4 ? red : gold, PI / 2, 14)
  for (const side of [-1, 1]) {
    w.rod([0, 304, 0], [0, 335, 0], 2.9, ivory, 4.6, 16)
      .scale(1, 1, 0.44)
      .translate(0, 0, 0.4 * side)
  }
  rail(w, -15, 11, 196, 26, 4)
  rail(w, 15, 10, 222, 21, 5)
  rail(w, -17, 8, 100, -129, 5)
  rail(w, 17, 11, 6, -218, 5)
  rail(w, 21, 6, -16, -191, 3, 1.2)
  rail(w, -8, 15, -97, -240, 3, 1.21)
  rail(w, 1, 16, -135, -266, 3, 1.12)
  rail(w, 2, 14, 243, 202, 2, 1)
  for (const [x, y, z, offset, angle] of [
    [23, 159, 12, 25, 0.03],
    [-20, 63, 12, 30, 0.25],
    [18, 57, 14, -20, -1.23],
    [26, 35, 13, -44, -0.67],
    [32, 27, 9, -37, -0.42],
    [-24, 26, 13, 35, 0.29],
    [23, -64, 12, -30, 0.68],
    [-19, -81, 14, -21, 0.89],
    [-27, -91, 9, -31, 1.04],
    [-26, -104, 10, -27, 0.82],
  ])
    levers(w, x, y, z, offset, angle)
  for (const y of [159, 151, 110, 93, 33, -29, -80, -99, -138]) {
    const x = y > 0 ? 15 : 17
    w.pipe(
      [
        [-x, y, 11],
        [-x * 0.65, y + 1, 19],
        [0, y, 20],
        [x * 0.7, y - 1, 18],
        [x, y, 11],
      ],
      0.9,
      silver,
      false,
      10,
    )
  }
}

function clarinet(w: Workshop) {
  // Flared grenadilla bell, cylindrical joints and a slightly convex barrel.
  w.turn(
    [
      [-338, 36],
      [-336, 41],
      [-332, 42.4],
      [-326, 41],
      [-317, 35.6],
      [-306, 30],
      [-292, 25.8],
      [-274, 23.1],
      [-245, 20.2],
      [-231, 20.2],
      [-225, 18],
      [-218, 17.4],
      [-14, 16.3],
      [-13, 17.7],
      [-5, 17.7],
      [-3, 16],
      [177, 15.2],
      [179, 17.5],
      [186, 17.5],
      [189, 16.8],
      [204, 18.3],
      [222, 18.8],
      [238, 17.5],
      [246, 17.1],
      [249, 15.5],
      [251, 13.4],
    ],
    ebony,
  )
  w.turn(
    [
      [-338, 37],
      [-333, 35],
      [-310, 25],
      [-292, 20],
      [-271, 13],
      [-270, 0],
    ],
    bore,
  )
  for (const [y, r, d] of [
    [-334, 42.4, 2.4],
    [-326, 41.5, 1.3],
    [-236, 20.3, 1.76],
    [-227, 19.5, 1.9],
    [-11, 17.75, 2],
    [-5, 17.78, 1.4],
    [183, 17.7, 2.8],
    [244, 17.44, 2.57],
  ]) {
    w.ring([0, y, 0], r, d, silver)
    w.ring([0, y + d, 0], r + 0.4, 0.68, gold)
  }
  // Flat reed and sloping beak. Two twin-screw bands grip the reed.
  const beak = w.turn(
    [
      [248, 14],
      [267, 14.4],
      [284, 13.8],
      [299, 13],
      [320, 10.8],
      [336, 8.1],
      [337, 0],
    ],
    ebony,
  )
  const pos = beak.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i),
      ratio = ease(276, 339, pos.getY(i))
    pos.setZ(i, z * (1 - ratio * 0.66) - ratio * 7.9)
  }
  beak.computeVertexNormals()
  w.block([0, 302, -12.97], [13, 67, 1.88], finish.spruce).rotateX(0.022).translate(0, 0, -6.69)
  for (const y of [265, 281]) {
    w.rod([0, y - 3, 0], [0, y + 3, 0], 15.55, gold, 15.47, 36)
    w.ring([0, y + 3, 0], 15.56, 0.84, gold)
    w.rod([-9, y, 16], [12, y, 16], 2.65, silver)
    w.drop([13, y, 16], [2.5, 5.6, 3.8], gold)
  }
  w.block([0, 273, 15], [9, 17, 1.6], gold)
  w.ring([0, 273, 16], 3.7, 0.76, ebony, 0)
  for (const side of [-1, 1]) {
    rail(w, 18 * side, 10, 125, 18, 3)
    rail(w, 18 * side, 11, -22, -194, 4)
  }
  rail(w, 24, 7, 143, -72, 5, 1.1)
  for (const [x, y, z, offset, angle] of [
    [-16, 138, 14, -30, 0.44],
    [21, 109, 16, 34, -0.03],
    [26, 81, 12, -30, 0.44],
    [24, 56, 17, -22, 0.49],
    [19, 28, 21, -22, 0.37],
    [-22, -73, 14, -58, -0.52],
    [-29, -79, 13, -53, -0.42],
    [-24, -98, 21, -102, 0.24],
    [24, -102, 13, -48, -0.41],
    [25, -121, 17, -71, -0.25],
    [31, -123, 15, -58, -0.18],
    [26, -137, 14, -59, 0.24],
  ])
    levers(w, x, y, z, offset, angle)
  for (const y of [-144, -171, -211])
    w.pipe(
      [
        [-19, y, 8],
        [-16, y, 16],
        [7, y - 4, 21],
        [17, y - 5, 15],
        [20, y - 5, 11],
      ],
      1.35,
      silver,
    )
  // Small lyre on the bell.
  for (const s of [-1, 1]) {
    w.pipe(
      [
        [0, -290, 25],
        [s * 7, -284, 24],
        [s * 5, -273, 23.8],
        [s * 8, -271, 23.7],
      ],
      0.71,
      gold,
    )
    w.rod([s * 2, -289, 25], [s * 2, -274, 24], 0.39, gold)
  }
  w.rod([-6, -275, 24], [6, -275, 24], 0.76, gold)
}
export function windModel(player: Reed, material: ShaderMaterial) {
  const w = new Workshop()
  const group = new Group()
  if (player === "oboe") oboe(w)
  else if (player === "clarinet") clarinet(w)
  else flute(w)
  const move = keywork(w, group, material, player)
  group.add(w.mesh(material))
  return { group, move }
}

import { Group, Mesh, type ShaderMaterial } from "three"
import { accent, lastNote } from "../../music/score.ts"
import { rollPhase, mallet as strike } from "../gesture.ts"
import { cos, ease, PI, sin, TAU, type V3 } from "../math.ts"
import { finish, Workshop } from "./workshop.ts"

const { brass, gold, darkMetal, silver, bore, maple, ebony, ivory, copper, parchment } = finish

function fixed(w: Workshop, material: ShaderMaterial) {
  const group = new Group()
  group.add(w.mesh(material))
  return { group, move: (_t: number) => {} }
}

export function bassoonModel(material: ShaderMaterial) {
  const w = new Workshop()
  // Parallel bores meet in the boot. The silver bocal hooks back to the reed.
  w.turn(
    [
      [-282, 14],
      [175, 16],
      [226, 17.4],
      [260, 18.3],
      [282, 19.5],
      [310, 24],
      [318, 26],
    ],
    maple,
  ).translate(-13, 0, 0)
  w.turn(
    [
      [317, 26],
      [323, 26],
      [325, 23],
      [326, 18],
      [319, 17],
    ],
    ivory,
  ).translate(-13, 0, 0)
  w.turn(
    [
      [310, 0],
      [317, 18],
      [319, 18],
    ],
    bore,
  ).translate(-13, 0, 0)
  w.rod([14, -251, 0], [14, 96, 0], 14.6, maple, 10, 26)
  w.block([0, -251, 0], [40, 129, 25], maple)
  for (const x of [-13, 14]) {
    w.rod([x, -314, 0], [x, -183, 0], 15, maple, 15, 20)
    w.rod([x, -323, 0], [x, -298, 0], 16, silver)
    w.rod([x, -191, 0], [x, -183, 0], 16, silver)
  }
  w.block([0, -310, 0], [30, 25, 32], silver)
  w.block([0, -187, 0], [30, 8, 32], silver)
  for (const y of [185, 260]) w.ring([-13, y, 0], y === 185 ? 16.8 : 18.9, 1.3, silver)
  w.rod([14, 94, 0], [14, 106, 0], 10, silver, 7)
  w.pipe(
    [
      [14, 106, 0],
      [17, 147, 1],
      [42, 165, 3],
      [75, 158, 5],
      [109, 144, 6],
      [133, 151, 7],
    ],
    3.2,
    silver,
  )
  w.rod([130, 150, 7], [155, 167, 8], 3.7, ivory, 5.3)
  w.rod([131, 151, 7], [139, 157, 7], 4.6, gold)
  for (const [x, y, length] of [
    [-25, 0, 146],
    [-6, -68, 241],
    [25, -98, 192],
    [17, -234, 142],
  ]) {
    w.rod([x, y - length / 2, 13], [x, y + length / 2, 13], 1.6, silver)
    for (let i = 0; i < 5; i++) {
      const at = y - length / 2 + (i * length) / 4
      const dx = x + (x > 0 ? -12 : 11)
      w.rod([x, at, 13], [dx, at + 5, 18], 1.3, silver)
      w.drop([dx, at + 5, 18], [6.4, 6.6, 2.1], silver, 12)
      w.drop([x, at, 13], [2.5, 2.5, 2.5], silver, 8)
      if (i === 2) w.drop([dx, at + 5, 20], [2.6, 2.6, 0.7], bore, 8)
    }
  }
  return fixed(w, material)
}

// The flared bell and its rolled edge are one uninterrupted shell.
function bell(w: Workshop, x: number, y: number, radius: number, height: number, turn: number) {
  const profile: [number, number][] = []
  for (let i = 0; i <= 36; i++) {
    const u = i / 36,
      r = 0.077 + 0.08 * u + 0.84 * u ** 3
    profile.push([height * (1 - (1 - u) ** 1.85), radius * r])
  }
  w.turn(profile, brass, 48).rotateZ(turn).translate(x, y, 0)
  w.ring([0, height, 0], radius, 0.012 * radius, brass, PI / 2, 48)
    .rotateZ(turn)
    .translate(x, y, 0)
}

export function hornModel(material: ShaderMaterial) {
  const paddles = new Group()
  const w = new Workshop()
  bell(w, 164, 54, 149, 262, PI)
  const spiral: V3[] = []
  for (let i = 0; i < 88; i++) {
    const angle = (i / 87) * PI * 3.47,
      radius = 158 - (29 * i) / 87
    spiral.push([6 + radius * cos(angle), 54 + radius * sin(angle), -i * 0.24])
  }
  w.pipe(spiral, 11.3, brass, false, 140, 12)
  w.pipe(
    [
      [-12, -74, -22],
      [46, -55, -28],
      [72, 75, -25],
      [43, 118, -19],
      [0, 131, -14],
      [-68, 131, -13],
      [-129, 95, -5],
      [-236, 3, 5],
    ],
    6.5,
    brass,
  )
  w.rod([-244, -4, 5], [-222, 15, 5], 11, silver, 4.7, 18)
  w.rod([-255, -13, 5], [-243, -3, 5], 15.5, silver, 11, 20)
  w.pipe(
    [
      [-93, 90, 8],
      [-142, 79, 9],
      [-151, 28, 8],
      [-110, -44, 7],
      [-59, -56, 8],
      [66, 10, 9],
      [118, 69, 8],
      [131, 132, 9],
      [68, 185, 10],
      [23, 121, 15],
    ],
    6.3,
    brass,
    false,
    114,
    10,
  )
  w.pipe(
    [
      [23, 121, 15],
      [116, 136, 18],
      [126, 61, 23],
      [88, 29, 25],
      [40, 46, 15],
      [83, 104, 10],
      [132, 31, 9],
      [112, -14, 8],
      [-12, -71, 7],
      [-68, -24, -4],
    ],
    6.5,
    brass,
    false,
    96,
    10,
  )
  for (let i = 0; i < 4; i++) {
    const x = -86 + i * 28,
      y = 85 + i * 14
    const l = [99, 109, 69, 121][i]
    w.pipe(
      [
        [x - 8, y, 13],
        [x + l * 0.42 - 9, y - l, 14],
        [x + l * 0.46 + 1, y - l - 9, 15],
        [x + l * 0.46 + 14, y - l, 15],
        [x + 10, y, 14],
      ],
      5.8,
      brass,
      false,
      33,
      10,
    )
    for (const k of [-1, 1]) {
      w.rod([x + 22 + k * 9, y - 53, 14], [x + 25 + k * 9, y - 60, 14], 6.6, silver)
    }
    w.rod([x, y, -3], [x, y, 30], 14, brass, 14, 18)
    w.rod([x, y, 29], [x, y, 33], 12.2, silver, 12.2, 20)
    w.ring([x, y, 32.7], 11.4, 1.23, brass, 0, 20)
    w.drop([x, y, 33], [5.3, 5.3, 1.9], brass, 14)
    if (i < 3) {
      const lever = new Workshop()
      lever.rod([0, 0, 0], [-29, 59, 9], 2.7, silver)
      lever.drop([-29, 59, 9], [7.7, 19, 3.8], brass, 14, [0, 0, 0.4])
      lever.drop([-29, 59, 12], [5.3, 15.8, 1.9], silver, 14, [0, 0, 0.4])
      const paddle = lever.mesh(material)
      paddle.position.set(x, y + 6, 3)
      paddles.add(paddle)
    }
  }
  w.rod([-111, 106, 10], [-4, 158, 10], 3.66, silver)
  w.rod([-54, -65, 8], [96, 13, 8], 3.1, brass)
  const { group } = fixed(w, material)
  group.add(paddles)
  // Preserve the mechanical stop when a player changes harmonic without
  // changing valves. A new combination takes a fraction of a beat to settle.
  const combinations: Record<number, number> = {
    53: 1,
    55: 0,
    56: 6,
    57: 3,
    59: 2,
    60: 1,
    61: 2,
    62: 0,
    63: 3,
    64: 2,
    66: 1,
    68: 2,
  }
  const move = (t: number) => {
    const note = lastNote("horn", t + 0.06)
    const previous = note && lastNote("horn", note.at - 0.001)
    const k = note ? ease(note.at - 0.06, note.at + 0.03, t) : 0
    const a =
      note && previous && previous.until >= note.at - 0.15 ? combinations[previous.pitch] : 0
    const b = note && note.until > t ? combinations[note.pitch] : 0
    paddles.children.forEach((v, i) => {
      const mask = 1 << i
      v.rotation.x = -0.24 * ((a & mask ? 1 - k : 0) + (b & mask ? k : 0))
    })
  }
  return { group, move }
}

export function trumpetModel(material: ShaderMaterial) {
  const w = new Workshop()
  bell(w, 52, -87, 89, 222, -PI / 2)
  w.pipe(
    [
      [62, -87, 0],
      [-132, -87, 0],
      [-173, -66, 0],
      [-165, -32, 0],
      [-129, -21, 0],
      [4, -21, 0],
    ],
    8.2,
    brass,
    false,
    56,
  )
  w.pipe(
    [
      [-229, 40, -9],
      [98, 40, -9],
      [139, 21, -9],
      [144, -14, -9],
      [119, -45, -9],
      [0, -45, -9],
    ],
    7,
    brass,
    false,
    64,
  )
  w.rod([-228, 40, -9], [-197, 40, -9], 7.9, silver)
  w.rod([-255, 40, -9], [-226, 40, -9], 14, silver, 4.9, 20)
  w.rod([-260, 40, -9], [-255, 40, -9], 16, silver, 16, 24)
  for (let i = 0; i < 3; i++) {
    const x = -71 + i * 29
    w.rod([x, -81, 5], [x, 60, 5], 11.7, brass)
    w.rod([x, -54, 5], [x, 41, 5], 12.45, silver)
    w.rod([x, 60, 5], [x, 83, 5], 3.9, silver)
    w.rod([x, 82, 5], [x, 86, 5], 11.1, brass)
    w.drop([x, 86, 5], [10.5, 3, 10.5], ivory)
    for (const y of [-81, -78, 57, 61]) w.ring([x, y, 5], 11.7, 1, brass)
  }
  w.pipe(
    [
      [-74, 6, 5],
      [-159, 6, 12],
      [-163, -21, 12],
      [-68, -23, 10],
    ],
    6,
    brass,
  )
  w.pipe(
    [
      [-24, 9, 7],
      [78, 10, 12],
      [88, -12, 14],
      [-9, -15, 14],
    ],
    6.5,
    brass,
  )
  w.ring([74, 31, 11], 17, 3, brass, 0)
  return fixed(w, material)
}

export function drumModel(material: ShaderMaterial) {
  const w = new Workshop()
  const group = new Group()
  // Kettle, counterhoop, rods, spider and pedal.
  w.turn(
    [
      [-166, 0],
      [-165, 41],
      [-156, 82],
      [-141, 112],
      [-114, 146],
      [-70, 177],
      [-13, 193],
      [39, 200],
      [63, 200],
    ],
    copper,
    56,
  )
  w.rod([0, 44, 0], [0, 64, 0], 205, darkMetal, 205, 64)
  w.rod([0, 63, 0], [0, 70, 0], 198, parchment, 198, 64)
  w.ring([0, 67, 0], 203, 4.2, gold, PI / 2, 60)
  w.ring([0, 40, 0], 205, 3.5, silver, PI / 2, 60)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8,
      x = sin(a),
      z = cos(a)
    w.rod([215 * x, -10, 215 * z], [215 * x, 59, 215 * z], 5, silver)
    w.rod([193 * x, 51, 193 * z], [216 * x, 51, 216 * z], 8, darkMetal)
    w.rod([215 * x, 58, 215 * z], [215 * x, 67, 215 * z], 7, gold)
    w.pipe(
      [
        [215 * x, 13, 215 * z],
        [211 * x, -60, 211 * z],
        [190 * x, -117, 190 * z],
        [130 * x, -166, 130 * z],
        [37 * x, -200, 37 * z],
      ],
      7,
      darkMetal,
      false,
      26,
    )
    w.drop([215 * x, 0, 215 * z], [11, 24, 11], darkMetal, 12)
  }
  w.rod([0, -238, 0], [0, -164, 0], 31, darkMetal)
  w.rod([0, -218, 0], [0, -201, 0], 45, gold)
  for (let i = 0; i < 3; i++) {
    const x = sin((TAU * i) / 3),
      z = cos((TAU * i) / 3)
    w.rod([0, -224, 0], [150 * x, -245, 150 * z], 9, ebony)
    w.rod([150 * x - 7, -250, 150 * z], [150 * x + 7, -250, 150 * z], 18, darkMetal)
  }
  group.add(w.mesh(material))
  const mallet = new Workshop()
  mallet.rod([0, 0, 0], [0, 184, 0], 3.58, ivory, 5.2)
  mallet.rod([0, 142, 0], [0, 184, 0], 5.3, ebony)
  mallet.drop([0, 0, 0], [14, 16, 14], parchment, 18)
  mallet.ring([0, 19, 0], 4, 1.4, gold)
  const g = mallet.build()
  const pair = [new Mesh(g, material), new Mesh(g, material)]
  group.add(...pair)
  function move(t: number) {
    const phase = TAU * rollPhase(t)
    pair.forEach((head, i) => {
      const { x, y, z, angle } = strike(t, i ? 1 : -1)
      head.rotation.set(0.07, 0, angle, "ZXY")
      head.position.set(x, y, z)
    })
    material.uniforms.power.value = Math.abs(sin(phase)) * 0.38 + accent("timpani", t)
  }
  return { group, move }
}

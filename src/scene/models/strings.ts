import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  Path,
  type ShaderMaterial,
  Shape,
  Vector2,
} from "three"
import { stroke } from "../gesture.ts"
import { cos, PI, sin, type V3 } from "../math.ts"
import { finish, Workshop } from "./workshop.ts"

const { maple, spruce, ebony, bore, gold, ivory, silver, string, red, darkMetal } = finish

// A half-mould, from the neck block to the end button. The returns at
// the four corners keep the waist distinct even at a glancing angle.
type Bowed = "violin" | "viola" | "cello" | "doubleBass"
function outline(bass: boolean, viola: boolean) {
  const p = new Path()
  p.moveTo(0, 61)
  if (bass) {
    // The sloping viol shoulders make the high positions reachable.
    p.bezierCurveTo(24, 61, 23, 48, 42, 37)
    p.bezierCurveTo(74, 19, 78, 11, 78, -14)
    p.bezierCurveTo(78, -31, 68, -41, 77, -54)
  } else if (viola) {
    // Fuller shoulders, a rounder upper bout and a second line of purfling.
    p.bezierCurveTo(53, 61, 89, 49, 89, 7)
    p.bezierCurveTo(89, -22, 73, -39, 81, -54)
  } else {
    p.bezierCurveTo(44, 61, 83, 42, 83, 2)
    p.bezierCurveTo(83, -23, 67, -40, 77, -54)
  }
  p.bezierCurveTo(57, -49, 53, -73, 54, -91)
  p.bezierCurveTo(55, -115, 65, -139, 87, -135)
  p.bezierCurveTo(79, -152, 104, -160, 104, -202)
  if (bass) p.bezierCurveTo(104, -278, 77, -295, 0, -295)
  else if (viola) p.bezierCurveTo(104, -267, 69, -295, 0, -295)
  else p.bezierCurveTo(104, -267, 58, -295, 0, -295)
  const pts = p.getPoints(24)
  for (let i = 1; i < pts.length; i++) pts[i].y = Math.min(pts[i].y, pts[i - 1].y - 0.085)
  return pts
}
function arch(x: number, y: number) {
  const section = Math.max(0.001, 1 - ((y + 117) / 178) ** 2)
  const width = (103 - 0.081 * (y + 100) - 48 * Math.exp(-(((y + 87) / 52) ** 2))) * section ** 0.4
  return 20 + 16 * section ** 1.15 * Math.max(0, 1 - (x / width) ** 2) ** 2.1
}

function belly(w: Workshop, back: boolean, contour: Vector2[], viola: boolean) {
  const vertices: number[] = [],
    indices: number[] = []
  const n = 34
  for (const [j, point] of contour.entries()) {
    for (let i = 0; i <= n; i++) {
      const x = point.x * ((2 * i) / n - 1)
      vertices.push(x, point.y, (back ? -1 : 1) * arch(x, point.y))
      if (j > 0 && i > 0) {
        const a = j * (n + 1) + i
        indices.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  const normals = []
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i],
      y = vertices[i + 1]
    const dx = arch(x - 0.5, y) - arch(x + 0.5, y)
    const dy = arch(x, y - 0.5) - arch(x, y + 0.5)
    normals.push(dx, dy, back ? -1 : 1)
  }
  g.setAttribute("normal", new Float32BufferAttribute(normals, 3))
  return w.add(g, viola ? finish.amberPlate : finish.plate)
}

// Follow the arch with the edge inlay instead of scaling a copy of the mould.
function border(edge: Vector2[], offset: number, level: number): V3[] {
  return edge.map(({ x, y }, i) => {
    const before = edge[(i + edge.length - 1) % edge.length],
      after = edge[(i + 1) % edge.length]
    const normal = new Vector2(after.y - before.y, before.x - after.x).normalize()
    return [x + offset * normal.x, y + offset * normal.y, level]
  })
}

function corpus(w: Workshop, role: Bowed) {
  const bass = role === "doubleBass",
    viola = role === "viola"
  const contour = outline(bass, viola)
  const edge = contour.concat(
    contour
      .slice(1, -1)
      .reverse()
      .map((v) => new Vector2(-v.x, v.y)),
  )
  const thickness = bass ? 42 : role === "cello" ? 32 : viola ? 19 : 16
  const side = new Shape(edge)
  w.carving(side, 2 * thickness - 2, 1.3, maple)
    .translate(0, 117, -thickness + 1)
    .scale(0.968, 0.984, 1)
    .translate(0, -117, 16 - thickness)
  for (const sign of [1, -1]) {
    const d = sign < 0 ? 2 * (16 - thickness) : 0
    w.carving(side, 2.1, 1.26, maple).translate(0, 0, d + (sign > 0 ? 16.36 : -18.46))
    belly(w, sign < 0, contour, viola).translate(0, 0, d)
    w.pipe(border(edge, 0.2, sign * 18.6 + d), 1.25, spruce, true, 260, 6)
    w.pipe(border(edge, 4.25, sign * 20.32 + d), 1.06, bore, true, 255, 6)
    w.pipe(border(edge, 4.25, sign * 20.94 + d), 0.54, spruce, true, 255, 5)
    if (viola) {
      const inlay = border(edge, 8, 0).map(([x, y]): V3 => [x, y, sign * (arch(x, y) + 0.41) + d])
      w.pipe(inlay, 1.08, bore, true, 255, 6)
      w.pipe(
        inlay.map(([x, y, z]) => [x, y, z + sign * 0.8]),
        0.49,
        spruce,
        true,
        255,
        5,
      )
    }
  }
  for (const sign of [-1, 1]) {
    const soundHole = new Shape()
    soundHole.moveTo(22, -97)
    soundHole.bezierCurveTo(16, -89, 28, -85, 32, -95)
    soundHole.bezierCurveTo(42, -111, 33, -142, 47, -158)
    soundHole.bezierCurveTo(54, -165, 62, -157, 57, -151)
    soundHole.bezierCurveTo(51, -146, 47, -153, 50, -157)
    soundHole.bezierCurveTo(43, -152, 45, -138, 45, -134)
    soundHole.lineTo(50, -129)
    soundHole.lineTo(44, -130)
    soundHole.bezierCurveTo(43, -112, 41, -100, 33, -91)
    soundHole.bezierCurveTo(29, -86, 20, -82, 16, -89)
    soundHole.bezierCurveTo(12, -96, 18, -102, 22, -97)
    const hole = w.carving(soundHole, 0.5, 0.5, bore)
    const positions = hole.attributes.position
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        y = positions.getY(i)
      positions.setXYZ(i, sign * x, y, arch(x, y) + 1 + positions.getZ(i))
    }
    hole.computeVertexNormals()
  }
}

function fingerboard(w: Workshop, bass: boolean) {
  // The neck rises towards the bridge. The board projects freely above
  // the top plate, with a slight radius across its width.
  w.rod([0, 47, 13], [0, 196, 10], 15, spruce, 11.3, 24)
  w.rod([0, 39, -6], [0, 74, 7], 13, maple, 10, 24)
  w.drop([0, 62, 7], [15, 12, 16], spruce)
  const board = new Shape()
  board.moveTo(-21.5, -78)
  board.lineTo(-11.8, 197)
  board.lineTo(11.8, 197)
  board.lineTo(21.5, -78)
  board.quadraticCurveTo(0, -81, -21.5, -78)
  const wood = w.carving(board, 5.4, 1.1, ebony)
  const pos = wood.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, pos.getZ(i) + 17.5 + (197 - y) * 0.115 - 0.009 * x * x)
  }
  wood.computeVertexNormals()
  w.rod([-12, 197, 24], [12, 197, 24], 2.2, ebony, 2.2, 18)
  w.rod([0, 196, 10], [0, 263, -10], 12.4, maple, 12, 18)
  w.pipe(
    [
      [0, 195, 19],
      [0, 218, 14],
      [0, 245, 0],
      [0, 258, -3],
    ],
    6,
    bore,
  )
  for (let i = 0; i < 4; i++) {
    const s = i < 2 ? -1 : 1
    const order = [0, 2, 3, 1][i]
    const y = 207 + order * 14.8,
      z = 18 - 0.31 * (y - 192)
    if (bass) {
      // Brass worm gears with flattened tuning keys.
      w.rod([-14 * s, y, z], [16 * s, y, z], 4, gold)
      w.rod([14 * s, y, z], [17 * s, y, z], 8.4, gold, 8.4, 22)
      w.rod([17 * s, y, z], [19 * s, y, z], 4.6, darkMetal)
      w.rod([17 * s, y - 6, z], [31 * s, y - 9, z - 2], 2.65, gold)
      w.drop([32 * s, y - 9, z - 2], [7, 10, 3.8], gold, 16, [0.34 * i, 0.13, 0.28])
    } else {
      w.rod([-16 * s, y, z], [28 * s, y, z], 3.7, ebony, 4.7, 16)
      w.rod([19 * s, y, z], [21 * s, y, z], 5.2, gold)
      w.drop([34 * s, y, z], [12.4, 10.5, 4.9], ebony, 24, [0.38 * i + 0.11, 0, 0])
      w.drop([46 * s, y, z], [1.35, 2.4, 2.2], gold)
    }
    w.rod([3.5 * (i - 1.5), y, z + 3.8], [5.3 * (i - 1.5), 197, 26], 0.56, string)
  }

  // Scroll and the carved volutes on either cheek.
  w.drop([0, 273, -3], [15, 21, 21.5], maple, 30)
  w.pipe(
    [
      [0, 244, -15],
      [0, 263, -22],
      [0, 284, -19],
      [0, 292, -6],
      [0, 286, 9],
      [0, 275, 14],
    ],
    5.8,
    maple,
  )
  for (const s of [-1, 1]) {
    const spiral: V3[] = []
    for (let i = 0; i <= 42; i++) {
      const theta = -2.05 + (10.55 * i) / 42
      const r = 22.5 - i * 0.485
      spiral.push([s * (8 + i * 0.245), 273 + sin(theta) * r, -2 + cos(theta) * r])
    }
    w.pipe(spiral, 4.25, maple, false, 68)
    w.pipe(
      spiral.map(([x, y, z]) => [x + 3.95 * s, y, z]),
      0.74,
      spruce,
      false,
      68,
      6,
    )
    w.drop([s * 19, 273, -2], [3, 4.1, 4.1], maple)
  }
}

function fittings(w: Workshop, cello: boolean, bass: boolean) {
  // Feet, heart, kidneys and curved top of the maple bridge.
  const path = new Shape()
  path.moveTo(-20, 63)
  path.quadraticCurveTo(0, 68, 20, 63)
  path.lineTo(20, 57)
  path.bezierCurveTo(7, 63, 7, 48, 17, 51)
  path.lineTo(18, 45)
  path.lineTo(19, 35)
  path.lineTo(22, 35)
  path.lineTo(22, 31)
  path.lineTo(11, 31)
  path.lineTo(11, 35)
  path.bezierCurveTo(20, 45, -20, 45, -11, 35)
  path.lineTo(-11, 31)
  path.lineTo(-22, 31)
  path.lineTo(-22, 35)
  path.lineTo(-19, 35)
  path.lineTo(-18, 45)
  path.lineTo(-17, 51)
  path.bezierCurveTo(-7, 48, -7, 63, -20, 57)
  path.closePath()
  const heart = new Path()
  heart.moveTo(0, 51)
  heart.bezierCurveTo(-13, 61, -4, 62, 0, 58)
  heart.bezierCurveTo(4, 62, 13, 61, 0, 51)
  path.holes.push(heart)
  w.carving(path, 2.3, 0.65, spruce)
    .rotateX(PI / 2)
    .translate(0, -132, 0)

  const tail = new Shape()
  tail.moveTo(-20, -182)
  tail.quadraticCurveTo(0, -178, 20, -182)
  tail.bezierCurveTo(23, -211, 7, -223, 11, -271)
  tail.quadraticCurveTo(0, -277, -11, -271)
  tail.bezierCurveTo(-7, -223, -23, -211, -20, -182)
  w.carving(tail, 6, 1.8, ebony).rotateX(0.21).translate(0, -6, 86)
  w.rod([-21, -188, 54], [21, -188, 54], 1.3, gold)
  w.pipe(
    [
      [-6, -271, 30],
      [-5, -295, 18],
      [0, -297, 4],
      [5, -295, 18],
      [6, -271, 30],
    ],
    1.8,
    ebony,
  )
  w.rod([0, -290, 0], [0, -300, 0], 5.7, ebony)
  for (let i = 0; i < 4; i++) {
    const s = i - 1.5
    const z = 66.38 - 1.13 * s * s
    w.rod([11 * s, -185, 54], [11 * s, -133, z], 0.61 - i * 0.07, string)
    if (i === 1 || i === 2) {
      // Give the vibrating length intermediate vertices for a pluck.
      const points: V3[] = [
        [11 * s, -133, z],
        [5.3 * s, 197, 26],
      ]
      w.pipe(points, 0.66 - i * 0.08, string, false, 22, 10)
    } else w.rod([11 * s, -133, z], [5.3 * s, 197, 26], 0.66 - i * 0.08, string)
    w.rod([11 * s, -197, 53], [11 * s, -171, 57], 1, i === 0 ? red : ebony)
    w.rod([11 * s, -200, 51], [11 * s, -200, 57], 2.05, silver)
    w.drop([11 * s, -200, 57], [2.5, 2.5, 1.27], gold)
  }
  if (bass) {
    w.rod([0, -290, -10], [0, -315, -10], 7, ebony, 5.1)
    w.rod([0, -313, -10], [0, -371, -10], 2.82, silver)
    w.rod([0, -363, -10], [0, -375, -10], 4.3, ebony, 7.3)
    w.rod([0, -311, -10], [11, -311, -10], 1.9, gold)
    w.drop([11, -311, -10], [2, 4, 3], gold)
    return
  }
  if (cello) {
    w.rod([0, -300, -2], [0, -416, -2], 2.4, silver)
    w.rod([0, -404, -2], [0, -418, -2], 2.2, ebony, 5.6)
    return
  }
  const rest = new Shape()
  rest.moveTo(-73, -224)
  rest.bezierCurveTo(-85, -226, -77, -251, -62, -266)
  rest.bezierCurveTo(-37, -290, -6, -297, 7, -285)
  rest.bezierCurveTo(16, -273, -11, -275, -16, -245)
  rest.bezierCurveTo(-18, -220, -44, -210, -73, -224)
  const cup = w.carving(rest, 6, 4, ebony)
  const pos = cup.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, pos.getZ(i) + 0.0045 * (x + 43) ** 2 + 0.005 * (y + 253) ** 2)
  }
  cup.computeVertexNormals()
  cup.rotateX(0.18).translate(0, -6, 80)
  for (const v of [-26, -7]) {
    const y = v === -26 ? -288 : -295
    w.rod([v, y - 2, 27], [v, y - 2, -19], 2, silver)
    w.block([v, y, -18], [8, 11, 3], ebony)
    w.drop([v, y + 7, 27], [5, 11, 5], ebony)
  }
}

function stringBody(role: Bowed) {
  const w = new Workshop()
  const bass = role === "doubleBass"
  corpus(w, role)
  fingerboard(w, bass)
  fittings(w, role === "cello" || bass, bass)
  if (role === "viola") {
    const vine: V3[] = [
      [0, -211, 50],
      [-6, -219, 48],
      [0, -231, 45.9],
      [6, -219, 48],
    ]
    w.pipe(vine, 0.94, gold, true, 24, 7)
    w.drop([0, -219, 48], [2.5, 4.4, 1.37], ivory)
  }
  return w.build()
}

export function bow() {
  const w = new Workshop()
  w.pipe(
    [
      [-365, 0, 19],
      [-284, 0, 17],
      [-12, 0, 12],
      [184, 0, 12.5],
      [298, 0, 15],
      [351, 0, 23],
    ],
    3.06,
    maple,
    false,
    68,
    14,
  )
  w.block([-308, 0, 10], [47, 11, 17], ebony)
  w.block([-287, 0, 6], [9, 11.5, 11.5], silver)
  w.rod([-336, 0, 18], [-257, 0, 16], 5.35, ebony)
  w.rod([-258, 0, 16], [-219, 0, 15], 4.6, silver)
  w.rod([-368, 0, 19], [-350, 0, 18.75], 5.5, silver)
  for (const s of [-1, 1]) {
    w.drop([-310, 5.7 * s, 10], [3.3, 0.8, 3.3], ivory)
  }
  for (let i = 0; i < 6; i++)
    w.rod([-224 - 6 * i, 0, 15 + i * 0.16], [-225 - 6 * i, 0, 15 + i * 0.16], 4.75, gold)
  w.block([27, 0, 0], [630, 8, 1.2], ivory)
  w.rod([-287, 3.8, 0], [341, 3.8, 0], 0.72, string)
  const tip = new Shape()
  tip.moveTo(328, 17)
  tip.lineTo(348, 24)
  tip.lineTo(347, 8)
  tip.lineTo(353, 1)
  tip.lineTo(326, 0)
  tip.quadraticCurveTo(341, 11, 328, 17)
  w.carving(tip, 6, 1.5, maple)
    .rotateX(PI / 2)
    .translate(0, 3, 0)
  return w.build()
}

const shared = new Map<string, BufferGeometry>()
function wMesh(kind: Bowed | "bow", material: ShaderMaterial) {
  let g = shared.get(kind)
  if (!g) {
    g = kind === "bow" ? bow() : stringBody(kind)
    shared.set(kind, g)
  }
  return new Mesh(g, material)
}

export function bowedModel(material: ShaderMaterial, role: Bowed) {
  const group = new Group()
  const body = wMesh(role, material)
  const stick = wMesh("bow", material)
  const bearing = new Group()
  bearing.add(stick)
  group.add(body, bearing)
  if (role === "viola") body.scale.x = 1.061
  if (role === "cello") body.scale.x = 1.09
  if (role === "doubleBass") body.scale.x = 1.13
  const move = (t: number) => {
    const { along, y, z, cross, tilt, roll, bow, pluck } = stroke(t, role)
    bearing.visible = bow
    material.uniforms.pluck.value = pluck
    bearing.position.set(0, y, z)
    bearing.rotation.set(tilt, cross, roll)
    stick.position.x = along
  }
  return { group, move }
}

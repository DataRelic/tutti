import {
  BoxGeometry,
  type BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  Quaternion,
  type ShaderMaterial,
  type Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { PI, type V3 } from "../math.ts"

// Dimensions are in local millimetres. Positive Y points towards the reed
// or scroll. The front plate of each instrument faces positive Z.
export const finish = {
  silver: 0,
  gold: 1,
  ebony: 2,
  maple: 3,
  spruce: 4,
  bore: 5,
  ivory: 6,
  darkMetal: 7,
  copper: 8,
  parchment: 9,
  red: 10,
  string: 11,
  plate: 12,
  brass: 13,
  amberPlate: 14,
} as const

const up = new Vector3(0, 1, 0)
export class Workshop {
  private pieces: BufferGeometry[] = []

  add(g: BufferGeometry, surface: number) {
    // All parts with the same motion share one draw call.
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    g.deleteAttribute("uv")
    g.setAttribute(
      "surface",
      new Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(surface), 1),
    )
    this.pieces.push(g)
    return g
  }

  rod(start: V3, end: V3, radius: number, surface: number, topRadius = radius, sides = 12) {
    const dir = new Vector3(...end).sub(new Vector3(...start))
    const g = new CylinderGeometry(topRadius, radius, dir.length(), sides)
    const center = dir
      .clone()
      .multiplyScalar(0.5)
      .add(new Vector3(...start))
    g.applyQuaternion(new Quaternion().setFromUnitVectors(up, dir.normalize()))
    g.translate(center.x, center.y, center.z)
    return this.add(g, surface)
  }

  turn(profile: [number, number][], surface: number, segments = 48) {
    const g = new LatheGeometry(
      profile.map(([y, r]) => new Vector2(r, y)),
      segments,
    )
    return this.add(g, surface)
  }

  drop(center: V3, size: V3, surface: number, precision = 16, angles: V3 = [0, 0, 0]) {
    const g = new SphereGeometry(1, precision, Math.ceil(precision * 0.6))
    g.scale(...size).applyQuaternion(new Quaternion().setFromEuler(new Euler(...angles)))
    return this.add(g.translate(...center), surface)
  }

  block(center: V3, size: V3, surface: number) {
    return this.add(new BoxGeometry(...size).translate(...center), surface)
  }

  ring(center: V3, radius: number, wire: number, surface: number, tilt = PI / 2, count = 36) {
    const g = new TorusGeometry(radius, wire, 8, count).rotateX(tilt)
    return this.add(g.translate(...center), surface)
  }

  pipe(
    points: V3[],
    radius: number,
    surface: number,
    closed = false,
    samples = Math.max(12, points.length * 3),
    sides = 9,
  ) {
    const path = new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      closed,
    )
    return this.add(new TubeGeometry(path, samples, radius, sides, closed), surface)
  }

  carving(path: Shape, depth: number, edge: number, surface: number) {
    const g = new ExtrudeGeometry(path, {
      depth,
      bevelThickness: edge,
      bevelSize: edge,
      bevelSegments: 3,
      bevelEnabled: edge > 0,
      curveSegments: 12,
    })
    return this.add(g, surface)
  }

  build() {
    const merged = mergeGeometries(this.pieces)
    for (const g of this.pieces) g.dispose()
    this.pieces.length = 0
    return merged
  }

  mesh(material: ShaderMaterial) {
    return new Mesh(this.build(), material)
  }
}

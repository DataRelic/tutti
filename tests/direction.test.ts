import assert from "node:assert/strict"
import test from "node:test"
import { Euler, PerspectiveCamera, Vector3 } from "three"
import { duration, leadIn, returnOfHorns } from "../src/music/score.ts"
import { arrange, baton, lens, nominal, project, reply, voice } from "../src/scene/direction.ts"
import type { V3 } from "../src/scene/math.ts"

const formats = [0.425, 0.5625, 0.75, 1, 1.33, 1.6, 16 / 9, 2.4]
test("every frame has finite, uniquely identified instruments across aspect ratios", () => {
  const roles = new Map<string, string>()
  for (const ratio of formats)
    for (let frame = 0; frame <= duration * 24; frame++) {
      const poses = arrange(frame / 24 - leadIn, ratio)
      assert.equal(new Set(poses.map((p) => p.id)).size, poses.length)
      for (const a of poses) {
        if (!roles.has(a.id)) roles.set(a.id, a.role)
        assert.equal(a.role, roles.get(a.id))
        assert.ok(
          [a.x, a.y, a.length, a.depth, a.tilt, a.pitch, a.swivel, a.power, a.focus].every(
            Number.isFinite,
          ),
        )
        assert.ok(a.length >= 0 && a.depth > 0)
        const point = project(a, [0, nominal[a.role] * 0.5, 35], 1000 * ratio, 1000)
        assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y))
      }
    }
})
test("projected spark origins follow the same lens and rotation as the instruments", () => {
  const width = 1440,
    height = 900
  const camera = new PerspectiveCamera(30, width / height, 100, 9000)
  camera.position.z = lens * 1000
  camera.updateMatrixWorld()
  const touch: V3 = [3, -110, 71]
  for (const t of [
    3.7, 11.02, 16, 20.54, 23.5, 29.3, 31.25, 36, 43.72, 54.1, 64.11, 72.9, 87.6, 90.01, 103.82,
    118, 126.4, 141.02, 166.1, 170.8, 193.1, 195.36, 206, 221.3,
  ]) {
    for (const p of arrange(t, width / height)) {
      const world = 1000 / p.depth
      const position = new Vector3(...touch)
        .multiplyScalar((p.length * world) / nominal[p.role])
        .applyEuler(new Euler(p.pitch, p.swivel, p.tilt, "ZXY"))
        .add(
          new Vector3(
            (p.x - 0.5) * world * camera.aspect,
            (0.5 - p.y) * world,
            1000 * lens * (1 - 1 / p.depth),
          ),
        )
        .project(camera)
      const q = project(p, touch, width, height)
      assert.ok(Math.abs(((position.x + 1) * width) / 2 - q.x) < 0.001)
      assert.ok(Math.abs(((1 - position.y) * height) / 2 - q.y) < 0.001)
    }
  }
})
test("the named voice is visible at each entry and the duet keeps its sides", () => {
  for (const calm of [false, true])
    for (const ratio of formats) {
      for (const [t, id] of [
        [0.98, "silver"],
        [9.18, "pickup"],
        [11.12, "reed"],
        [18.88, "bass"],
        [19.98, "silver"],
        [28.45, "pickup"],
        [30.12, "reed"],
        [38.59, "bass"],
        [39.85, "silver"],
        [42.59, "reed"],
        [44.99, "silver"],
        [46.24, "reed"],
        [47.43, "roll"],
        [50.56, "first"],
        [59.02, "bass"],
        [60.74, "low"],
        [66.1, "first"],
        [72.75, "brass"],
        [78.4, "low"],
        [83.28, "brass"],
        [84.67, "bass"],
        [92.33, "first"],
        [112.8, "first"],
        [127.6, "leftHorn"],
        [135, "ebony"],
        [140.6, "low"],
        [147.75, "reed"],
        [154.1, "leftHorn"],
        [161, "first"],
        [165.6, "ebony"],
        [171.5, "silver"],
        [178, "ebony"],
        [188.7, "ebony"],
        [197.13, "deep"],
        [203, "silver"],
        [207, "bass"],
        [215, "first"],
        [221.3, "roll"],
      ] as const) {
        const a = arrange(t, ratio, calm).find((p) => p.id === id)
        assert.ok(
          a && a.x > 0.045 && a.x < 0.955 && a.y > 0.05 && a.y < 0.81,
          `${id} at ${t} in ${ratio}`,
        )
      }
      for (const t of [40.72, 43.3, 45.24, 46.44, 47.75, 49]) {
        const poses = arrange(t, ratio, calm)
        assert.ok(poses.some((p) => p.role === "flute" && p.x < 0.5))
        assert.ok(poses.some((p) => p.role === "oboe" && p.x > 0.5))
        assert.ok([0, 1].includes(reply(t)))
      }
    }
})
test("seeking is independent of play history and reduced motion locks the camera", () => {
  for (const time of [36.455, 52.32, 88.233, 125.3, 171.23, 193.8, 219.22]) {
    const expected = arrange(time, 1.6)
    arrange(12.88, 1.6)
    arrange(221.56, 1.6)
    assert.deepEqual(arrange(time, 1.6), expected)
  }
  const shots = (time: number) =>
    arrange(time, 0.55, true).map((a) => [a.x, a.y, a.length, a.pitch, a.swivel])
  assert.deepEqual(shots(1.03), shots(7.67))
  assert.deepEqual(shots(51.12), shots(57.26))
  assert.deepEqual(shots(125.34), shots(130.2))
  assert.deepEqual(shots(186.99), shots(190.98))
  assert.notDeepEqual(arrange(1.03, 0.55), arrange(7.67, 0.55))
})

test("each incoming lead is in the shot on the attack in both camera modes", () => {
  for (const calm of [false, true])
    for (const ratio of formats) {
      for (const [t, player] of baton) {
        if (!player) continue
        const cast = arrange(t, ratio, calm)
        assert.ok(
          cast.some(
            (a) =>
              voice(a.role) === player &&
              a.length > 0.05 &&
              a.x > 0 &&
              a.x < 1 &&
              a.y > 0 &&
              a.y < 0.83,
          ),
          `${player} missing at ${t} in ${ratio}${calm ? " (still)" : ""}`,
        )
      }
      assert.equal(arrange(193.1, ratio, calm).length, 0)
      const horns = arrange(returnOfHorns + 0.7, ratio, calm).filter((a) => a.role === "horn")
      assert.equal(horns.length, 4)
      const tutti = new Set(arrange(221.74, ratio, calm).map((a) => a.role))
      assert.deepEqual(tutti, new Set(Object.keys(nominal)))
      assert.equal(arrange(duration - leadIn, ratio, calm).length, 0)
    }
})

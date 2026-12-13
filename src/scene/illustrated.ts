import { decodeImage } from "../ui/dom.ts"
import { fit, penFor } from "./canvas.ts"
import { nominal, type Pose, project } from "./direction.ts"
import { mallet, stroke } from "./gesture.ts"
import { clamp, cos, DEG, mix, type Point, sin } from "./math.ts"
import { type Part, portrait, prints } from "./prints.ts"

// Low-power path. All silhouettes come from the same workshop meshes.
// The bow, sticks, notes and light still sample the live performance.
type Views = [HTMLImageElement, ...HTMLCanvasElement[]]
const art = new Map<Part, Views>()
for (const name of Object.keys(prints) as Part[]) {
  const img = new Image()
  img.src = portrait(name)
  art.set(name, [img])
}

// Small instruments can lose whole strings between samples as they turn.
// Cache successively smaller views for wide shots and keep the original
// for close-ups. This also works where canvas ignores imageSmoothingQuality.
function plate(name: Part, pixelsPerUnit: number) {
  const views = art.get(name)
  if (!views) throw new Error(`Missing instrument view for ${name}`)
  const ratio = prints[name][4] / pixelsPerUnit
  const level = clamp(Math.floor(Math.log2(ratio) + 0.2), 0, 5)
  while (views.length <= level) {
    const source = views[views.length - 1]
    const half = document.createElement("canvas")
    half.width = Math.ceil(source.width / 2)
    half.height = Math.ceil(source.height / 2)
    const pen = half.getContext("2d")
    if (!pen) return source
    pen.imageSmoothingQuality = "high"
    pen.drawImage(source, 0, 0, half.width, half.height)
    views.push(half)
  }
  return views[level]
}

export function illustrated(canvas: HTMLCanvasElement) {
  let p = penFor(canvas)
  let w = 1000
  function resize(width: number, height: number, ratio: number) {
    p = fit(canvas, width, height, ratio)
    p.imageSmoothingQuality = "low"
    w = (1000 * width) / height
  }
  function view(name: Part, scale: number) {
    return plate(name, (scale * canvas.height) / 1000)
  }
  function place(name: Part, scale: number) {
    const [left, top, width, height] = prints[name]
    p.drawImage(view(name, scale), left, -top, width, height)
  }
  function stick(a: Pose, t: number, scale: number) {
    const { along, y, z, cross, tilt, roll, bow } = stroke(t, a.role)
    if (!bow) return
    // Local X axis of the bow after its three bearing rotations.
    const dx = cos(cross) * cos(roll)
    const dy = cos(tilt) * sin(roll) + sin(tilt) * sin(cross) * cos(roll)
    const dz = sin(tilt) * sin(roll) - cos(tilt) * sin(cross) * cos(roll)
    const tip = (x: number) => project(a, [x * dx, y + x * dy, z + x * dz], w, 1000)
    const left = tip(along - 378),
      right = tip(along + 378)
    p.save()
    p.translate(left.x, left.y)
    p.rotate(Math.atan2(right.y - left.y, right.x - left.x))
    p.scale(Math.hypot(right.x - left.x, right.y - left.y) / 756, scale)
    p.translate(378, 0)
    place("stick", scale)
    p.restore()
  }
  function sticks(a: Pose, t: number, scale: number) {
    for (const side of [-1, 1]) {
      const { x, y, z, angle } = mallet(t, side)
      const head = project(a, [x, y, z], w, 1000)
      const end = project(a, [x - 184 * sin(angle), y + 184 * cos(angle), z + 8], w, 1000)
      p.save()
      p.translate(head.x, head.y)
      p.rotate(Math.atan2(end.x - head.x, head.y - end.y))
      p.scale(scale, Math.hypot(head.x - end.x, head.y - end.y) / 184)
      place("mallet", scale)
      p.restore()
    }
  }

  function wind(name: "oboe" | "flute" | "bassoon" | "clarinet", a: Pose, scale: number) {
    const artboard = view(name, scale)
    const [left, top, width, height, , pitch] = prints[name]
    const first = project(a, [0, 335, 0], w, 1000)
    const last = project(a, [0, -335, 0], w, 1000)
    const dx = last.x - first.x,
      dy = last.y - first.y
    const toSide: Point = { x: dy / Math.hypot(dx, dy), y: -dx / Math.hypot(dx, dy) }
    // Perspective grows measurably from one end of the tube to the
    // other in close-up. Reproject along the bore to retain that depth.
    const samples = name === "bassoon" ? 3 : 10
    const span = artboard.height / samples
    const heightScale = 1 / cos(pitch * DEG)
    for (let i = 0; i < samples; i++) {
      const start = (top - (i / samples) * height) * heightScale
      const end = start - (height / samples) * heightScale
      const from = project(a, [0, start, 0], w, 1000),
        to = project(a, [0, end, 0], w, 1000)
      const magnify = scale / (1 - ((start + end) * 0.5 * scale * sin(a.pitch)) / 1866)
      const length = Math.hypot(to.x - from.x, to.y - from.y)
      p.save()
      p.transform(toSide.x, toSide.y, -toSide.y, toSide.x, from.x, from.y)
      // Overlap by one output pixel. Its size in the source changes
      // with the zoom and the resolution of the selected picture.
      if (length === 0) continue
      const bleed = i ? Math.min(length * 0.12, 1000 / canvas.height) : 0
      const overlap = (span * bleed) / length
      p.drawImage(
        artboard,
        0,
        i * span - overlap,
        artboard.width,
        span + overlap,
        left * magnify,
        -bleed,
        width * magnify,
        length + bleed + 0.36,
      )
      p.restore()
    }
  }

  function draw(poses: Pose[], t: number) {
    p.clearRect(0, 0, w, 1000)
    const sorted = poses.slice().sort((a, b) => a.depth - b.depth)
    for (const a of sorted) {
      const name = a.role
      const scale = (1000 * a.length) / nominal[a.role]
      const solo =
        name === "violin" || name === "viola" || name === "cello" || name === "doubleBass"
      p.globalAlpha = mix(0.737, 1, clamp(a.focus))
      if (name === "oboe" || name === "flute" || name === "bassoon" || name === "clarinet") {
        wind(name, a, scale)
        continue
      }
      p.save()
      if (solo) {
        const at = project(a, [0, -112, 65], w, 1000)
        const pitch = prints[name][5] * DEG,
          swivel = prints[name][6] * DEG
        p.translate(at.x, at.y)
        p.rotate(-a.tilt)
        p.scale(scale * cos(a.swivel), scale * cos(a.pitch))
        p.translate(-65 * sin(swivel), -112 * cos(pitch) - 65 * cos(swivel) * sin(pitch))
      } else {
        p.translate(a.x * w, a.y * 1000)
        p.rotate(-a.tilt)
        p.scale(name === "trumpet" && cos(a.swivel) < 0 ? -scale : scale, scale)
      }
      place(name, scale)
      p.restore()
      if (solo) stick(a, t + a.phase, scale)
      if (name === "timpani") sticks(a, t, scale)
    }
    p.globalAlpha = 1
  }
  return {
    resize,
    draw,
    warm: () =>
      Promise.all(
        Array.from(art, async ([part, [photo]]) => {
          await decodeImage(photo)
          // Prepare views down to roughly 200 pixels per instrument
          // before the performance, away from the first bow stroke.
          plate(part, 0.32)
        }),
      ),
  }
}

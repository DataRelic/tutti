import type { Pose } from "./direction.ts"
import { cos, PI, type Point, sin, TAU } from "./math.ts"

export type Pen = CanvasRenderingContext2D
export interface Frame {
  t: number
  w: number
  h: number
  cssHeight: number
  pen: Pen
  poses: Pose[]
  calm: boolean
  lean: number
  detail: number
}
export function penFor(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext("2d")
  if (!pen) throw new Error("Canvas unavailable")
  return pen
}
export function fit(canvas: HTMLCanvasElement, width: number, height: number, ratio: number) {
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const pen = penFor(canvas)
  pen.setTransform(((canvas.width / width) * height) / 1000, 0, 0, canvas.height / 1000, 0, 0)
  return pen
}

export function paint(pen: Pen, color: string | CanvasGradient, width = 1) {
  pen.lineWidth = width
  pen.strokeStyle = color
  pen.stroke()
}

export const colors = {
  pearl: "245,254,255",
  ice: "108,233,255",
  amber: "255,161,39",
  honey: "255,210,90",
  pink: "255,105,82",
  azure: "20,130,255",
  sun: "255,243,162",
  rose: "255,131,166",
}

export function tint(color: string, opacity: number) {
  return `rgba(${color},${opacity})`
}
const sprites = new Map<string, HTMLCanvasElement>()
function sprite(color: string, shard: boolean) {
  const key = color + (shard ? "+" : "o")
  let stamp = sprites.get(key)
  if (stamp) return stamp
  stamp = document.createElement("canvas")
  const radius = shard ? 52 : 112
  stamp.width = stamp.height = radius * 2
  const p = stamp.getContext("2d") as Pen
  p.translate(radius, radius)
  const ramp = p.createRadialGradient(0, 0, 0, 0, 0, radius)
  ramp.addColorStop(0, tint(color, 1))
  ramp.addColorStop(0.12, tint(color, 0.78))
  ramp.addColorStop(0.34, tint(color, 0.42))
  ramp.addColorStop(0.62, tint(color, 0.12))
  ramp.addColorStop(1, tint(color, 0))
  p.fillStyle = ramp
  p.fillRect(-radius, -radius, 2 * radius, 2 * radius)
  if (shard) {
    p.fillStyle = "#ffffed"
    p.beginPath()
    p.moveTo(0, -radius)
    for (let i = 0; i < 4; i++) {
      p.quadraticCurveTo(2, -2, radius, 0)
      p.rotate(PI * 0.5)
    }
    p.fill()
  }
  sprites.set(key, stamp)
  return stamp
}
export function glow(
  pen: Pen,
  x: number,
  y: number,
  radius: number,
  color: string,
  opacity: number,
  star = false,
) {
  if (radius <= 0.1 || opacity <= 0.002) return
  const old = pen.globalAlpha
  pen.globalAlpha = old * Math.min(opacity, 1)
  pen.drawImage(sprite(color, star), x - radius, y - radius, radius * 2, radius * 2)
  pen.globalAlpha = old
}

export function glint(
  pen: Pen,
  x: number,
  y: number,
  r: number,
  color: string,
  amount = 1,
  angle = 0,
) {
  if (r < 0.1 || amount <= 0.002) return
  pen.save()
  pen.translate(x, y)
  pen.rotate(angle)
  glow(pen, 0, 0, r * 2.7, color, 0.42 * amount)
  glow(pen, 0, 0, r, color, amount, true)
  pen.rotate(PI * 0.25)
  glow(pen, 0, 0, r * 0.44, color, amount * 0.74, true)
  pen.restore()
}
export function disk(pen: Pen, center: Point, r: number, color: string) {
  if (r < 0.01) return
  pen.fillStyle = color
  pen.beginPath()
  pen.arc(center.x, center.y, r, 0, TAU)
  pen.fill()
}

export function flare(pen: Pen, x: number, y: number, radius: number, alpha: number, t: number) {
  if (alpha < 0.001) return
  pen.save()
  pen.globalCompositeOperation = "lighter"
  pen.globalAlpha *= Math.min(1, alpha)
  glow(pen, x, y, radius, colors.amber, 0.8)
  glow(pen, x, y, radius * 0.38, colors.honey, 0.92)
  pen.translate(x, y)
  pen.rotate(-0.05 + 0.042 * sin(t * 1.1))
  pen.scale(1, 0.033)
  glow(pen, 0, 0, radius * 1.75, colors.sun, 0.78)
  pen.restore()
}

export function beams(
  pen: Pen,
  center: Point,
  r: number,
  t: number,
  alpha: number,
  amount: number,
) {
  if (alpha < 0.001) return
  pen.save()
  pen.translate(center.x, center.y)
  pen.globalCompositeOperation = "lighter"
  const gradient = pen.createRadialGradient(0, 0, 0, 0, 0, r)
  gradient.addColorStop(0, "#ffcf6f")
  gradient.addColorStop(0.25, "#ffbe5a96")
  gradient.addColorStop(0.8, "#ffb03d10")
  gradient.addColorStop(1, "#ffaa3100")
  pen.fillStyle = gradient
  for (let i = 0; i < amount; i++) {
    const theta = (i * TAU) / amount + 0.053 * sin(t * 0.4 + i * 21) + t * 0.03
    const width = 0.028 + 0.035 * (0.5 + 0.5 * cos(i * 13 + t * 0.7))
    pen.globalAlpha = alpha * (0.53 + 0.42 * sin(theta * 7 + t * 0.85))
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.lineTo(cos(theta - width) * r, sin(theta - width) * r)
    pen.lineTo(cos(theta + width) * r, sin(theta + width) * r)
    pen.fill()
  }
  pen.restore()
}

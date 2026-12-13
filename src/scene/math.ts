export const { PI, sin, cos, exp, max, min, abs } = Math
export const TAU = 2 * PI
export const DEG = PI / 180
export const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v))
export const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const linear = (a: number, b: number, t: number) => clamp((t - a) / (b - a))
export function ease(a: number, b: number, t: number) {
  const x = linear(a, b, t)
  return x * x * (3 - 2 * x)
}
export const bell = (center: number, width: number, t: number) =>
  exp(-(((t - center) / width) ** 2))
export const gate = (on: number, off: number, fade: number, t: number) =>
  ease(on, on + fade, t) * (1 - ease(off - fade, off, t))

// Repeatable, including on the very first frame after a seek.
export function hash(n: number) {
  let bits = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b)
  bits = Math.imul(bits ^ (bits >>> 16), 0xc2b2ae35)
  return ((bits ^ (bits >>> 13)) >>> 0) / 4294967296
}

export function interpolate(knots: number[][], t: number, smooth = 1) {
  const next = knots.findIndex((k) => k[0] > t)
  if (next === 0) return knots[0].slice(1)
  if (next === -1) return knots[knots.length - 1].slice(1)
  const a = knots[next - 1],
    b = knots[next]
  const u = mix(linear(a[0], b[0], t), ease(a[0], b[0], t), smooth)
  return a.slice(1).map((value, i) => mix(value, b[i + 1], u))
}
export type V3 = [number, number, number]
export type Point = { x: number; y: number }

import type { Role } from "./direction.ts"

export type Part = Role | "stick" | "mallet"
// Dimensions in workshop units. All plates have their pivot at the origin.
// [left, top, width, height, samples per unit, photograph pitch, swivel]
export const prints: Record<Part, [number, number, number, number, number, number, number]> = {
  flute: [-33, 342, 66, 684, 3.8, -5, 9],
  clarinet: [-58, 347, 116, 694, 3.5, -11, 12],
  doubleBass: [-145, 315, 290, 711, 2.1, -5, -11],
  oboe: [-49, 338, 98, 676, 3.2, -14, 5],
  violin: [-124, 315, 248, 630, 2.4, -5, -9],
  viola: [-132, 315, 264, 630, 2.4, -7, 11],
  cello: [-132, 315, 264, 744, 1.9, -4, 12],
  horn: [-290, 238, 630, 540, 0.95, -30, 18],
  trumpet: [-280, 130, 590, 340, 1.19, 7, -14],
  bassoon: [-50, 340, 222, 681, 2.1, 3, 2],
  timpani: [-236, 211, 472, 580, 2.32, 34, 0],
  stick: [-378, 24, 756, 36, 2.8, -37, 0],
  mallet: [-18, 197, 36, 220, 3.4, 0, 0],
}

const files = import.meta.glob<string>("./plates/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
})

export const portrait = (name: Part) => files[`./plates/${name}.webp`]

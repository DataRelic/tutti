import aloft from "../../artwork/aloft.webp"
import cirrus from "../../artwork/cirrus.webp"
import daybreak from "../../artwork/daybreak.webp"
import falls from "../../artwork/falls.webp"
import steepFalls from "../../artwork/falls-tall.webp"
import firstLight from "../../artwork/firstlight.webp"
import glade from "../../artwork/glade.webp"
import canopy from "../../artwork/glade-tall.webp"
import home from "../../artwork/home.webp"
import lake from "../../artwork/lake.webp"
import meadow from "../../artwork/poppies.webp"
import { crest, downbeat, returnOfHorns } from "../music/score.ts"
import { decodeImage } from "../ui/dom.ts"
import { beams, colors, disk, type Frame, flare, glow, type Pen } from "./canvas.ts"
import { bell, clamp, ease, gate, hash, max, min, mix, sin, TAU } from "./math.ts"
import { rapids, water } from "./water.ts"

function plate(url: string) {
  const img = new Image()
  img.src = url
  return img
}
const air = plate(aloft),
  ridge = plate(daybreak),
  blush = plate(cirrus),
  field = plate(meadow),
  night = plate(firstLight),
  crag = plate(falls),
  cliff = plate(steepFalls),
  pool = plate(lake),
  trees = plate(glade),
  flowers = plate(canopy),
  valley = plate(home)

export function paintings() {
  return Promise.all(
    [air, ridge, blush, field, night, crag, cliff, pool, trees, flowers, valley].map(decodeImage),
  )
}

function cloud(p: Pen, x: number, y: number, width: number, alpha: number, mirrored = false) {
  if (alpha < 0.008) return
  p.save()
  p.globalAlpha *= alpha
  p.translate(x, y)
  if (mirrored) p.scale(-1, 1)
  p.drawImage(blush, -width * 0.25, -width * 0.22, width, (width * blush.height) / blush.width)
  p.restore()
}

function ascent(f: Frame) {
  const { pen: p, w, h, t, calm } = f
  const motion = calm ? 0 : 1,
    drift = (t - 19) * motion
  const opening = ease(19, 21.1, t)
  const change = ease(46.27, 50.25, t)
  const release = ease(49.84, 52.44, t)
  const pullback = ease(70.5, 78.7, t)
  const parallax = 0.84 * gate(27.7, 39.53, 1.67, t)
  if (change < 1) {
    const scale =
      1 + motion * (0.145 + 0.11 * (1 - opening) + 0.075 * sin(drift * 0.4) - 0.046 * change)
    const rh = max(h, w / 1.82) * scale
    const rw = max(w, rh * 1.78)
    const x = (w - rw) * (0.46 + 0.22 * sin(0.23 * drift - 1.6) + 0.14 * parallax * motion)
    const y = (h - rh) * (0.59 + 0.14 * sin(0.7 + drift * 0.36))
    p.drawImage(air, x, y, rw, rh)
    const morning = p.createLinearGradient(0, 0, w, h * 0.64)
    morning.addColorStop(0, "#16025a52")
    morning.addColorStop(0.7, "#ff708967")
    morning.addColorStop(1, "#ffd06361")
    p.fillStyle = morning
    p.globalAlpha = 0.07 + 0.85 * parallax
    p.fillRect(0, 0, w, h)
    p.globalAlpha = 1
    glow(p, 0.06 * w, 0.66 * h, max(0.61 * w, 550), colors.pink, 0.38 * parallax)
    p.save()
    p.globalCompositeOperation = "lighter"
    glow(p, w, 0.53 * h, max(w * 0.5, 700), colors.amber, 0.2 + 0.18 * parallax)
    p.restore()
  }

  if (change > 0) {
    p.save()
    p.globalAlpha = change
    const zoom =
      1 +
      (0.094 + 0.145 * (1 - release) + 0.039 * sin(1 + drift * 0.41) - 0.041 * pullback) * motion
    const rw = max(w, h * 1.74) * zoom,
      rh = max(h, rw / 1.81)
    const x = w * 0.5 - rw * 0.5 + (w - rw) * 0.104 * sin(0.2 * drift + 0.33)
    const y = (h - rh) * (0.62 + 0.16 * sin(0.26 * drift))
    p.drawImage(ridge, x, y, rw, rh)
    const center = {
      x: x + rw * 0.503,
      y: y + rh * 0.679 - (0.092 * release + 0.115 * ease(53, 73, t)) * h,
    }
    const burst = bell(downbeat + 0.15, 0.67, t) + bell(crest, 0.88, t)
    const light = clamp(0.19 + 0.26 * ease(50, 72, t) + 0.45 * burst)
    beams(p, center, w * 0.6 + 700, drift, change * (0.078 + 0.11 * burst), 37)
    glow(p, center.x, center.y, 380 + light * 266, colors.amber, 0.28)
    p.globalCompositeOperation = "lighter"
    glow(p, center.x, center.y, 220 + light * 193, colors.amber, 0.59)
    glow(p, center.x, center.y, 114 + light * 50, colors.honey, 0.9)
    const r = 5 + 32 * release + 46 * ease(54, 74, t)
    disk(p, center, r, "#fff9ce")
    p.restore()
    flare(p, center.x, center.y, 330, light * 0.95 * change, drift)
  }

  // Four accented chords come from below the two soloists. The light
  // reaches the cloud tops before the orchestra breaks through.
  if (!calm && t >= 44.72 && t < downbeat) {
    const center = { x: w / 2, y: 724 - change * 74 }
    const light =
      bell(44.94, 0.36, t) * 0.31 +
      bell(46.16, 0.43, t) * 0.47 +
      bell(47.43, 0.45, t) * 0.63 +
      bell(48.83, 0.61, t) * 0.9
    const pulse = light * gate(44.72, downbeat, 0.12, t)
    beams(p, center, 880, drift, 0.115 * pulse, 19)
    p.save()
    p.globalCompositeOperation = "lighter"
    glow(p, center.x, center.y, 406, colors.amber, 0.6 * pulse)
    flare(p, center.x, center.y, 548, pulse, t)
    p.restore()
  }
  const size = max(w, 1240)
  const clearing = motion * ease(49.74, 52.94, t)
  const mist = 1 - ease(51, 59, t)
  if (mist > 0) {
    cloud(
      p,
      w * 0.09 + size * (0.07 * sin(0.18 * drift) - 0.5 * clearing),
      h * (0.75 + 0.043 * sin(drift * 0.27)),
      0.704 * size,
      0.84 * mist,
    )
    cloud(
      p,
      w * 0.92 + size * (0.07 * sin(0.22 * drift + 1) + 0.52 * clearing),
      h * 0.746,
      0.64 * size,
      0.83 * mist,
      true,
    )
    const parting = gate(45.77, 53.35, 2.6, t) * motion
    if (parting > 0) {
      const vx = 0.2 + 0.68 * clearing
      cloud(p, w * 0.5 - vx * size, 0.55 * h, 1.06 * size, parting * 0.71)
      cloud(p, w * 0.5 + vx * size, 0.63 * h, 1.21 * size, parting * 0.76, true)
    }
  }
}

type View = { x: number; y: number; width: number; height: number }
// Use the full extents of the painted sets to make room for the camera.
// An alternate view of each tall landscape keeps both banks in shot.
function view(
  f: Frame,
  img: HTMLImageElement,
  zoom: number,
  track: number,
  tilt: number,
  wide = false,
): View {
  const ratio = img.width / img.height
  const { w, h } = f
  const aspect = w / h
  const fit = wide ? clamp(aspect, ratio * 0.746, ratio * 1.29) : ratio
  const width = max(w, h * fit) * zoom
  const height = max(h, w / fit) * zoom
  return { x: (w - width) * track, y: (h - height) * tilt, width, height }
}

function layer(p: Pen, plate: HTMLImageElement, frame: View, amount: number) {
  if (amount <= 0) return
  p.globalAlpha = amount
  p.drawImage(plate, frame.x, frame.y, frame.width, frame.height)
  p.globalAlpha = 1
}

function lakeshore(f: Frame, late: boolean) {
  const t = f.calm ? 0 : f.t - (late ? 123 : 0)
  const up = f.calm ? 0 : late ? ease(144, 157.8, f.t) : ease(13.45, 19.94, t)
  const zoom = (late ? 1.137 : 1.168) + 0.041 * sin(0.366 * t) + up * 0.147
  const track = 0.509 + 0.172 * sin(t * 0.223)
  const tilt = (late ? 0.495 : 0.53) + 0.213 * sin(t * 0.293 + 0.76) - up * 0.435
  const img = late ? pool : night
  const box = view(f, img, zoom, track, clamp(tilt, 0.02, 0.99), true)
  const line = box.y + box.height * (late ? 0.626 : 0.706)
  return { img, box, line }
}
export function reflection(f: Frame, figures: HTMLCanvasElement) {
  const { t } = f
  const late = t > 100
  const strength = late ? gate(118.39, 159.44, 4.41, t) : 1 - ease(14.98, 19.38, t)
  if (strength <= 0) return
  const { line } = lakeshore(f, late)
  water(f, figures, line, strength, late)
}

export function sky(f: Frame) {
  const { pen: p, w, h, t, calm } = f
  const moving = calm ? 0 : 1
  const drift = calm ? 0 : t
  const tall = w / h < 0.907
  const prelude = 1 - ease(15.95, 19.67, t)
  const fall = ease(75.21, 78.93, t)
  const widening = ease(118.37, 122.97, t)
  const bloom = ease(154.19, 158.55, t)
  const finale = ease(193.23, 195.27, t)
  if (prelude < 1 && fall < 1) ascent(f)
  if (prelude > 0) {
    const { img, box } = lakeshore(f, false)
    layer(p, img, box, prelude)
    p.save()
    const first = p.createLinearGradient(0, 0, 0, h * 0.71)
    first.addColorStop(0, "#03104178")
    first.addColorStop(1, "#3037ab00")
    p.globalAlpha = prelude * (1 - ease(0, 14.4, t))
    p.fillStyle = first
    p.fillRect(0, 0, w, h)
    p.restore()
    const lift = gate(14.92, 20.78, 1.97, t) * moving
    if (lift > 0.003) {
      const move = ease(14.94, 20.83, t)
      const span = max(w, 1370)
      cloud(
        p,
        span * (-0.239 + move * 0.399),
        (-0.02 + move * 0.857) * h,
        span * 0.872,
        lift * 0.87,
      )
      cloud(
        p,
        w + (0.156 - move * 0.167) * span,
        (move * 1.12 - 0.29) * h,
        span * 1.22,
        lift * 0.98,
        true,
      )
    }
  }
  if (fall > 0 && widening < 1) {
    const u = t - 78
    const visit = gate(78.13, 88.62, 3.8, t) + gate(97.42, 108.92, 3.35, t)
    const descent = ease(87.46, 97.18, t) - ease(97.26, 108.88, t) + ease(108.88, 119, t)
    const zoom =
      1 +
      moving *
        (0.032 + visit * 0.223 + 0.11 * (1 - fall) + 0.058 * descent + 0.016 * sin(drift * 0.709))
    const track = 0.49 + moving * (0.385 * visit * sin(u * 0.175 + 1) + 0.065 * sin(drift * 0.418))
    const tilt = 0.49 + moving * ((descent - 0.5) * 0.51 + 0.067 * sin(u * 0.338))
    const painting = tall ? cliff : crag
    const box = view(f, painting, zoom, track, tilt, true)
    layer(p, painting, box, fall)
    rapids(f, box, tall, fall * (1 - widening))
  }
  if (widening > 0 && bloom < 1) {
    const { img, box } = lakeshore(f, true)
    layer(p, img, box, widening)
  }
  if (bloom > 0 && finale < 1) {
    const zoom =
      1 +
      moving * (0.081 + 0.062 * sin((drift - 158) * 0.344) + 0.112 * gate(162.25, 170.73, 2.52, t))
    const img = tall ? flowers : trees
    const box = view(
      f,
      img,
      zoom,
      0.514 + 0.25 * sin((drift - 161) * 0.204),
      0.26 + 0.174 * sin((drift - 156) * 0.395),
      true,
    )
    layer(p, img, box, bloom)
    const spot = { x: w * 0.175 + sin(drift * 0.319) * w * 0.09, y: -15 }
    beams(p, spot, w * 0.71 + 518, drift * 0.51, 0.047 * bloom, 24)
    glow(p, spot.x, spot.y, min(w * 0.411, 450), colors.honey, 0.264 * bloom)
  }
  if (finale > 0) {
    const draw = ease(193, 218, t) * moving
    const rise = bell(221.85, 2.86, t)
    const zoom = 1 + 0.137 * (1 - draw) * moving + 0.028 * rise * moving
    const box = view(f, valley, zoom, 0.5, 0.452, true)
    layer(p, valley, box, finale)
    // Keep the vanishing point behind the note flower even on the tallest screens.
    const center = { x: w * 0.5, y: 452 }
    const impact = bell(returnOfHorns + 0.31, 0.91, t)
    const strength = 0.38 + 0.25 * ease(213, 218.5, t) + 0.37 * rise
    const size =
      (mix(39, 64, ease(214.34, 222.1, t)) + 12 * rise + impact * 8) * min(1, f.lean + 0.064)
    p.save()
    p.globalAlpha = finale
    beams(p, center, w * 0.62 + 510, drift * 0.75, finale * (0.045 + strength * 0.085), 39)
    glow(p, center.x, center.y, 611, colors.amber, 0.29)
    p.globalCompositeOperation = "lighter"
    glow(p, center.x, center.y, (224 + 111 * rise) * min(1, f.lean), colors.amber, 0.5)
    glow(p, center.x, center.y, (123 + 34 * rise) * min(1, f.lean), colors.honey, 0.58)
    disk(p, center, size * ease(193.86, 194.64, t), "#fff8cb")
    p.restore()
    flare(p, center.x, center.y, 311 + 81 * rise, strength * finale * 0.68, drift)
  }
  const shade = p.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, "#06144534")
  shade.addColorStop(0.22, "#05175200")
  shade.addColorStop(0.63, "#041b4300")
  shade.addColorStop(0.86, "#03183775")
  shade.addColorStop(1, "#07163e66")
  p.fillStyle = shade
  p.fillRect(0, 0, w, h)
}

export function foreground(f: Frame) {
  const { pen: p, t, w, h, calm } = f
  const u = ease(downbeat - 0.03, 52.46, t) * (1 - ease(75.16, 77.98, t)) + ease(207, 218.31, t)
  if (u > 0) {
    const retreat = ease(54, 60, t) - ease(65, 72, t) * 0.7
    const swing = calm ? 0 : sin((t - 19) * 0.42) * 0.014
    const rw = w * (1.15 + swing + 0.036 * retreat)
    const rh = min(530, max(317, rw * 0.248))
    const y =
      h -
      rh *
        (0.57 -
          0.29 * retreat +
          0.25 * ease(74, 78, t) -
          0.22 * ease(204, 214, t) +
          0.34 * ease(222.77, 228.63, t) +
          swing) *
        u +
      4
    p.drawImage(field, (w - rw) * 0.5 + rw * swing * 1.39, y, rw, rh)
  }
  if (!calm) {
    const blow =
      gate(49.82, 56.28, 1.04, t) +
      0.74 * gate(70.57, 78.52, 1.67, t) +
      0.84 * gate(218.27, 228.85, 3.54, t)
    for (let i = 0; i < 58 * f.detail && blow > 0; i++) {
      const seed = i * 17 + 142
      const spin = hash(seed) * TAU
      const v = ((t + 7 * hash(seed + 1)) * (0.112 + 0.11 * hash(seed + 4))) % 1
      const x = w * (hash(seed + 7) * 1.45 - 0.29) + v * w * 0.26 + 62 * sin(spin + v * 5)
      const y = h * (1.055 - v * 1.17 + 0.083 * sin(v * 8 + spin))
      const size = (5 + hash(seed + 6) ** 3 * 22) * f.lean
      p.save()
      p.globalAlpha = blow * (0.86 - 0.48 * bell(0.47, 0.23, v)) * gate(0, 1, 0.1, v)
      p.translate(x, y)
      p.rotate(spin + t * 1.18)
      p.scale(size, size * (0.21 + 0.53 * sin(spin + v * 22)))
      p.fillStyle = i % 4 ? "#f23e15" : "#ffba30"
      p.beginPath()
      p.moveTo(-1, 0)
      p.quadraticCurveTo(-0.7, -1.1, 0.94, -0.44)
      p.bezierCurveTo(1.47, 0.72, 0.01, 1.62, -1, 0)
      p.fill()
      p.fillStyle = "#ffe76c9a"
      p.beginPath()
      p.moveTo(-1, 0)
      p.quadraticCurveTo(-0.4, -1.01, 1, -0.38)
      p.quadraticCurveTo(0.12, -0.33, -1, 0)
      p.fill()
      p.restore()
    }
  }
}

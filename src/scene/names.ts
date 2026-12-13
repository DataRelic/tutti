import { crest, downbeat, exchange, release, rest, returnOfHorns } from "../music/score.ts"
import { colors, type Frame, glow, type Pen } from "./canvas.ts"
import { reply } from "./direction.ts"
import { clamp, ease, gate, min } from "./math.ts"

// Leave a little air at the end of long solos. The shorter connecting
// phrases have a head start so there is time to read the name.
export const program = [
  {
    at: -0.06,
    off: 7.94,
    name: "Flute",
    description: "A silver flute sings six notes over a still lake.",
  },
  { at: 8.08, off: 9.84, name: "Viola", description: "Three answering notes on the viola." },
  { at: 9.84, off: 16.98, name: "Oboe", description: "The oboe plays the tune an octave lower." },
  {
    at: 17.81,
    off: 19.44,
    name: "Bassoon",
    description: "The bassoon leads the melody up into the clouds.",
  },

  {
    at: 19.48,
    off: 26.78,
    name: "Flute",
    description: "A silver flute plays the theme above the clouds.",
  },
  { at: 28.11, off: 29.81, name: "Viola", description: "A viola echoes three notes." },
  {
    at: 29.81,
    off: 37.46,
    name: "Oboe",
    description: "The oboe answers with the same tune an octave lower.",
  },
  {
    at: 38.01,
    off: exchange - 0.06,
    name: "Bassoon",
    description: "Three notes on the bassoon lead back to the flute.",
  },
  {
    at: exchange - 0.06,
    off: 47.24,
    name: "Flute and oboe",
    description: "Flute on the left, oboe on the right. Their calls get shorter.",
  },
  {
    at: 47.24,
    off: downbeat,
    name: "Timpani",
    description: "A timpani roll builds under the last two calls.",
  },
  {
    at: downbeat,
    off: 57.52,
    name: "Violins",
    extra: "The strings enter",
    description: "The violins carry the tune as the strings sweep in. The sun breaks through.",
  },
  {
    at: 58.63,
    off: 60.33,
    name: "Bassoon",
    description: "The bassoon returns for three low notes.",
  },
  {
    at: 60.33,
    off: 65.25,
    name: "Cellos",
    extra: "With the violins",
    description: "Listen for the cellos playing the same melody lower down.",
  },
  {
    at: 65.25,
    off: 71.98,
    name: "Violins",
    extra: "With horns",
    description: "The violins climb higher, with horns swelling behind them.",
  },
  {
    at: crest,
    off: 77.49,
    name: "Full orchestra",
    extra: "Trumpets join",
    description: "Trumpets join the full orchestra. The violins tumble down in a cascade of notes.",
  },
  {
    at: 77.56,
    off: 82.55,
    name: "Cellos",
    extra: "Violins answer",
    description: "The cellos take long steps down. A pair of violin notes follows each step.",
  },
  {
    at: 82.62,
    off: 87.97,
    name: "Trumpets and bassoons",
    description: "Two bright trumpet calls. Lower, softer bassoons answer each one.",
  },
  { at: 87.99, off: 92.75, name: "Violins", description: "The violins gather speed and climb." },
  {
    at: 93.29,
    off: 97.74,
    name: "Full orchestra",
    extra: "Strings in waves",
    description: "The orchestra surges. The strings tumble over one another.",
  },
  {
    at: 98.19,
    off: 103.09,
    name: "Cellos",
    extra: "Violins answer",
    description: "The long steps and their little replies return in a lower key.",
  },
  {
    at: 103.19,
    off: 108.43,
    name: "Trumpets and bassoons",
    description: "The trumpets call again. The bassoons answer softly.",
  },
  { at: 108.49, off: 113.51, name: "Violins", description: "The strings make one more climb." },
  {
    at: 113.69,
    off: 117.94,
    name: "Full orchestra",
    description: "A great chord opens over the falls.",
  },
  {
    at: 118.1,
    off: 122.95,
    name: "Violins",
    extra: "Growing softer",
    description: "The rushing violins soften as the brass dies away.",
  },
  {
    at: 123.19,
    off: 132.68,
    name: "Horn",
    extra: "With plucked violins",
    description:
      "A single horn carries the tune. Plucked violin strings send ripples across the lake.",
  },
  {
    at: 132.96,
    off: 137.81,
    name: "Flute and clarinet",
    description:
      "The horn falls quiet. Flute on the left and clarinet on the right keep the ripples going.",
  },
  {
    at: 137.85,
    off: 144.82,
    name: "Cellos",
    extra: "With oboe and bassoon",
    description:
      "Cellos, bassoon and oboe sing the same melody. Two bright flute notes skip above them.",
  },
  {
    at: 145.13,
    off: 151.99,
    name: "Oboe",
    extra: "With cellos and bassoon",
    description: "Two little leaps on the oboe over the lower voices.",
  },
  {
    at: 152.42,
    off: 157.79,
    name: "Horn",
    description: "One horn stands out as the others fall quiet.",
  },
  {
    at: 158.05,
    off: 163.37,
    name: "Violins",
    description: "The violins play the opening tune very softly.",
  },
  {
    at: 163.51,
    off: 169.75,
    name: "Clarinet",
    description: "A solo clarinet floats up to a long trill.",
  },
  {
    at: 170.22,
    off: 175.38,
    name: "Flute",
    extra: "Four trills",
    description: "Four flute trills sound like birdsong above the horns.",
  },
  {
    at: 175.49,
    off: 181.21,
    name: "Clarinet",
    description: "The round, low clarinet voice returns.",
  },
  { at: 181.37, off: 184.22, name: "Flute", description: "Two more flute calls." },
  {
    at: 184.22,
    off: 186.75,
    name: "Clarinet",
    description: "The clarinet holds a trembling note.",
  },
  {
    at: 186.75,
    off: 192.3,
    name: "Flute and clarinet",
    description: "Left, flute. Right, clarinet. The trills alternate, then stop.",
  },
  {
    at: 194.47,
    off: 199.97,
    name: "Horns",
    extra: "Cellos and double bass",
    description: "Four horns return. Cellos and double basses pluck three low notes.",
  },
  {
    at: 200.03,
    off: 205.37,
    name: "Flute",
    description: "The first flute brings the melody home, almost in a whisper.",
  },
  {
    at: 205.37,
    off: 211.17,
    name: "Bassoon",
    description: "The bassoon answers, two octaves below the flute.",
  },
  {
    at: 211.21,
    off: 217.26,
    name: "Violins",
    extra: "With lower strings",
    description: "Two broad chords in the strings. The tempo slows.",
  },
  {
    at: 218.14,
    off: 222.97,
    name: "Full orchestra",
    description: "All the instruments hold one last chord, growing together then fading.",
  },
]
export function description(t: number) {
  if (t >= rest && t < returnOfHorns) return "A bar of silence."
  if (t >= release) return "The last chord rings away."
  return program.findLast((c) => c.at <= t)?.description ?? ""
}

function flourish(p: Pen, half: number, size: number, distance: number, amount: number) {
  const gap = size * 0.39 + half
  for (const s of [-1, 1]) {
    p.save()
    p.scale(s, 1)
    p.translate(gap + size * 0.14 * (1 - amount), 0)
    const w = distance * (0.72 + 0.28 * amount)
    const line = p.createLinearGradient(0, 0, w, 0)
    line.addColorStop(0, "#ffda88")
    line.addColorStop(1, "#ffda8800")
    p.fillStyle = line
    p.fillRect(0, -0.8, w, 1.6)
    const side = size * 0.12
    glow(p, 0, 0, side * 3.1, colors.amber, 0.41)
    p.fillStyle = "#ffdf91"
    p.beginPath()
    p.moveTo(0, -side)
    p.quadraticCurveTo(side * 0.13, -side * 0.19, side * 0.88, 0)
    p.quadraticCurveTo(side * 0.13, side * 0.19, 0, side)
    p.quadraticCurveTo(-side * 0.13, side * 0.19, -side * 0.88, 0)
    p.quadraticCurveTo(-side * 0.13, -side * 0.19, 0, -side)
    p.fill()
    p.restore()
  }
}
function write(f: Frame, x: number, name: string, strength: number, alpha: number, extra?: string) {
  const { pen: p, w, calm } = f
  const duet = x !== 0.5
  const size =
    min(
      68,
      w *
        (duet
          ? name.length >= 8
            ? 0.076
            : 0.092
          : name.length > 14
            ? 0.089
            : name.length > 10
              ? 0.108
              : 0.134),
    ) *
    (0.74 + 0.26 * strength)
  const y = 827 + (calm ? 0 : 12 * (1 - alpha)) + 16 * (extra ? 1 : 0)
  p.save()
  p.translate(w * x, y)
  p.globalAlpha = alpha * (0.58 + 0.42 * strength)
  p.fillStyle = strength > 0.55 ? "#fff7dd" : "#e6f4ff"
  p.font = `italic 460 ${size}px Fraunces, Georgia, serif`
  p.textBaseline = "alphabetic"
  p.textAlign = "center"
  const half = p.measureText(name).width * 0.5
  const room = min(size * 1.72, w * (duet ? 0.208 : 0.47) - half - size * 0.37)
  if (room > 3 && strength > 0.004) {
    p.save()
    p.globalAlpha *= strength
    flourish(p, half, size, room, alpha)
    p.restore()
  }
  p.shadowColor = "#05162bd9"
  p.shadowOffsetY = 2
  p.shadowBlur = 6
  p.fillText(name, 0, 0.33 * size)
  if (extra) {
    const top = min(
      (w * 0.93) / (extra.length * 0.89),
      Math.max(clamp(size * 0.32, 15, 22), min(30, 10400 / f.cssHeight)),
    )
    p.font = `650 ${top}px 'DM Sans',sans-serif`
    p.fillStyle = "#ffe19c"
    const letters = extra.toUpperCase().split("")
    const advances = letters.map((c) => p.measureText(c).width + top * 0.18)
    let offset = -advances.reduce((a, b) => a + b, 0) / 2
    letters.forEach((c, i) => {
      p.fillText(c, offset + advances[i] * 0.5, -size * 0.689)
      offset += advances[i]
    })
  }
  p.restore()
}

export function captions(f: Frame, inset = 0) {
  const { t, pen: p, w, h } = f
  const cue = program.find((c) => t > c.at && t < c.off)
  if (!cue) return
  const length = cue.off - cue.at
  const alpha = gate(cue.at, cue.off, length < 3 ? 0.163 : length < 5 ? 0.31 : 0.515, t)
  p.save()
  const shade = p.createLinearGradient(0, 600, 0, 1000)
  shade.addColorStop(0, "#01173500")
  shade.addColorStop(0.35, "#07203d32")
  shade.addColorStop(0.58, "#0517358f")
  shade.addColorStop(1, "#03163325")
  p.globalAlpha = alpha
  p.fillStyle = shade
  p.fillRect(0, 600, w, h - 600)
  p.restore()
  p.save()
  if (inset > 96) p.translate(0, 96 - inset)
  if (cue.name === "Flute and oboe") {
    const right = reply(t)
    write(f, 0.263, "Flute", 1 - right, alpha)
    write(f, 0.737, "Oboe", right, alpha)
  } else if (cue.name === "Trumpets and bassoons") {
    const right =
      gate(83.94, 85.635, 0.39, t) +
      ease(86.52, 86.94, t) -
      ease(87.98, 88.36, t) +
      gate(104.44, 106.18, 0.39, t) +
      ease(107.07, 107.47, t)
    write(f, 0.251, "Trumpets", 1 - right, alpha)
    write(f, 0.716, "Bassoons", right, alpha)
  } else if (cue.at === 186.75) {
    const right = ease(188.08, 188.51, t) - ease(189.31, 189.74, t) + ease(190.7, 191.15, t)
    write(f, 0.243, "Flute", 1 - right, alpha)
    write(f, 0.715, "Clarinet", right, alpha)
  } else if (cue.name === "Flute and clarinet") {
    write(f, 0.278, "Flute", 1, alpha)
    write(f, 0.719, "Clarinet", 1, alpha)
  } else write(f, 0.5, cue.name, 1, alpha, cue.extra)
  p.restore()
}

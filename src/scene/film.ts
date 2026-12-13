import { leadIn } from "../music/score.ts"
import { element } from "../ui/dom.ts"
import { type Frame, fit, penFor } from "./canvas.ts"
import { fireworks, sunrise } from "./celebration.ts"
import { arrange, type Pose } from "./direction.ts"
import { clamp, min } from "./math.ts"
import { captions } from "./names.ts"
import { foreground, paintings, reflection, sky } from "./scenery.ts"
import { birdsInBloom, fallingBlossoms, swallows } from "./swallow.ts"
import { lightsBehind, theTune } from "./voices.ts"
import { stringLights } from "./water.ts"

interface Orchestra {
  resize(w: number, h: number, ratio: number): void
  warm(): Promise<unknown>
  draw(poses: Pose[], t: number): void
}

type Mode = "auto" | "3d" | "canvas"
function accelerated(gl: WebGL2RenderingContext) {
  const debug = gl.getExtension("WEBGL_debug_renderer_info")
  const kind = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
  return !/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver|lavapipe/i.test(
    kind,
  )
}

export async function makeStage(calm: MediaQueryList, mode: Mode = "auto") {
  const bg = element<HTMLCanvasElement>("#sky")
  const fg = element<HTMLCanvasElement>("#light")
  let figures = element<HTMLCanvasElement>("#instruments")
  const frame: Frame = {
    pen: penFor(bg),
    poses: [],
    w: 1000,
    h: 1000,
    cssHeight: innerHeight,
    t: 0,
    calm: calm.matches,
    lean: 1,
    detail: 1,
  }
  let back = frame.pen,
    front = penFor(fg)
  let orchestra: Orchestra
  let illustrated = false
  let dimensions: [number, number, number] = [innerWidth, innerHeight, devicePixelRatio]

  function resize(width = innerWidth, height = innerHeight, ratio = devicePixelRatio) {
    dimensions = [width, height, ratio]
    const aspect = width / height
    frame.w = 1000 * aspect
    frame.cssHeight = height
    frame.lean = clamp(Math.sqrt(aspect / 1.49), 0.63, 1.22)
    const budget = Math.sqrt((illustrated ? 1_310_000 : 2_900_000) / (width * height))
    const dpr = min(budget, ratio, 2)
    back = fit(bg, width, height, min(1.5, dpr))
    front = fit(fg, width, height, dpr)
    // Give narrow keys and moving strings a few extra samples on small
    // screens. The pixel budget still caps work on larger displays.
    orchestra.resize(width, height, min(budget, Math.max(illustrated ? 1.5 : 1.25, dpr)))
  }
  let captionSpace = 0
  function draw(mediaTime: number, inset = 0) {
    captionSpace = inset
    const t = mediaTime - leadIn
    frame.t = t
    frame.calm = calm.matches
    frame.poses = arrange(t, frame.w / 1000, frame.calm)
    frame.pen = back
    sky(frame)
    lightsBehind(frame)
    fireworks(frame)
    swallows(frame)
    fallingBlossoms(frame)
    orchestra.draw(frame.poses, t)
    reflection(frame, figures)
    frame.pen = front
    front.clearRect(0, 0, frame.w, 1000)
    stringLights(frame)
    theTune(frame)
    sunrise(frame)
    birdsInBloom(frame)
    foreground(frame)
    captions(frame, captionSpace)
  }

  async function paper() {
    const replacement = figures.cloneNode(false) as HTMLCanvasElement
    const cast = (await import("./illustrated.ts")).illustrated(replacement)
    await cast.warm()
    figures.replaceWith(replacement)
    figures = replacement
    illustrated = true
    frame.detail = 0.71
    orchestra = cast
    resize(...dimensions)
    draw(frame.t + leadIn, captionSpace)
  }
  async function setup() {
    const gl =
      mode === "canvas"
        ? null
        : figures.getContext("webgl2", {
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          })
    if (!gl || (mode === "auto" && !accelerated(gl))) {
      gl?.getExtension("WEBGL_lose_context")?.loseContext()
      await paper()
      return
    }
    try {
      orchestra = (await import("./orchestra.ts")).sculpt(figures, gl)
      resize()
      await orchestra.warm()
      if (gl.isContextLost()) await paper()
      else figures.addEventListener("webglcontextlost", paper, { once: true })
    } catch (error) {
      if (mode === "3d") throw error
      await paper()
    }
  }
  // Allow the canvas font stacks to fall back even if a typeface fails.
  const type = Promise.allSettled([
    document.fonts.load("italic 460 48px Fraunces"),
    document.fonts.load('650 16px "DM Sans"'),
  ])
  await Promise.all([paintings(), type])
  await setup()
  draw(0)
  return { draw, resize }
}

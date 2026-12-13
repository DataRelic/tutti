import { duration, leadIn } from "./music/score.ts"
import { makeStage } from "./scene/film.ts"
import { clamp } from "./scene/math.ts"
import { description } from "./scene/names.ts"
import { listeningCues } from "./ui/captions.ts"
import { cover } from "./ui/cover.ts"
import { element } from "./ui/dom.ts"
import { clock, programNotes } from "./ui/program.ts"

const root = document.documentElement
const screen = element("main")
const body = document.body
const audio = element<HTMLAudioElement>("audio")
const card = element("#title-card")
const brand = element<HTMLButtonElement>(".brand")
const start = element<HTMLButtonElement>("#start")
const startText = element("#start span")
const program = element<HTMLDialogElement>("dialog")
const openProgram = programNotes(program)
const transport = element("#transport")
const toggle = element("#toggle")
const mute = element("#sound-button")
const fullscreen = element("#full-button")
const timeline = element<HTMLInputElement>("input[type=range]")
const elapsed = element("#elapsed")
const live = element("#description")
const notice = element(".notice")
const calm = matchMedia("(prefers-reduced-motion: reduce)")
const art = cover(element("#sparks"), element(".title-art img"), calm)
const words = listeningCues(() => {
  reveal()
  update(audio.currentTime, true)
})

type Stage = Awaited<ReturnType<typeof makeStage>>
let stage: Stage | undefined
let preparing = false
let requested: number | undefined
let scrubbing = false,
  resumeAfterScrub = false,
  resumeAfterNotes = false
let frame = 0,
  hideTimer = 0,
  loadingTimer = 0,
  lastTime = -1
let pointer = "mouse"
const performing = () => body.dataset.state === "performance"
function report(message = "") {
  notice.hidden = !message
  notice.textContent = message
}
function symbol(el: HTMLElement, key: string, label?: string, shortcut?: string) {
  el.querySelector("use")?.setAttribute("href", `#${key}`)
  if (label) {
    el.setAttribute("aria-label", label)
    el.title = shortcut ? `${label} (${shortcut})` : label
  }
}
function controls() {
  const suspended = audio.paused && !resumeAfterScrub
  symbol(toggle, suspended ? "play" : "pause", suspended ? "Play" : "Pause", "Space")
  symbol(mute, audio.muted ? "mute" : "sound", audio.muted ? "Unmute" : "Mute", "M")
  const full = document.fullscreenElement
  symbol(fullscreen, full ? "shrink" : "expand", full ? "Exit fullscreen" : "Enter fullscreen", "F")
}
function chrome(show: boolean) {
  if (body.classList.contains("awake") === show) return
  body.classList.toggle("awake", show)
  if (words.enabled) update(audio.currentTime, true)
}
function hide() {
  if (!performing() || audio.paused || scrubbing || program.open) return
  chrome(false)
}
function hideAfterIdle() {
  // Give someone aiming at a small control a few extra seconds. A mouse
  // parked on the timeline should still leave the performance unobstructed.
  if (pointer === "mouse" && screen.querySelector(".chrome button:hover, #transport:hover")) {
    hideTimer = window.setTimeout(hide, 4000)
  } else hide()
}
function reveal() {
  if (!performing()) return
  clearTimeout(hideTimer)
  chrome(true)
  if (!audio.paused && !scrubbing) hideTimer = window.setTimeout(hideAfterIdle, 2350)
}
function update(t: number, force = false) {
  if (!stage || !performing() || (!force && t === lastTime)) return
  const time = clamp(t, 0, duration)
  stage.draw(time, words.update(time, force))
  if (force || Math.floor(time) !== Math.floor(lastTime)) {
    elapsed.textContent = clock(time)
    timeline.setAttribute("aria-valuetext", `${elapsed.textContent} of ${clock(duration)}`)
  }
  if (!scrubbing) timeline.value = String(time)
  timeline.style.setProperty("--value", `${String((time / duration) * 100)}%`)
  const phrase = description(time - leadIn)
  if (phrase !== live.textContent) live.textContent = phrase
  lastTime = time
}

// Every frame, including a paused resize or a backward seek, is a pure
// sample at the media time. Animation frame count never drives the score.
function tick() {
  frame = 0
  if (!performing()) return
  update(audio.currentTime)
  if (!audio.paused && !document.hidden) frame = requestAnimationFrame(tick)
}
function drawSoon() {
  if (!frame && performing()) frame = requestAnimationFrame(tick)
}
function resize() {
  const { clientWidth: w, clientHeight: h } = screen
  if (!w || !h) return
  if (stage) {
    stage.resize(w, h, devicePixelRatio)
    update(audio.currentTime, true)
  }
  if (!performing()) art.resize()
}
function restoreTitle(ended: boolean) {
  if (!audio.paused) audio.pause()
  const refocus =
    transport.contains(document.activeElement) ||
    document.activeElement === brand ||
    document.activeElement === words.button
  body.dataset.state = ended ? "ended" : "title"
  body.classList.remove("awake")
  brand.disabled = true
  brand.setAttribute("aria-label", "Tutti")
  brand.removeAttribute("title")
  card.inert = false
  words.button.hidden = true
  transport.hidden = true
  live.textContent = ""
  lastTime = -1
  symbol(start, ended ? "again" : "play")
  startText.textContent = ended ? "Play again" : "Play performance"
  art.awaken()
  if (refocus) start.focus({ preventScroll: true })
}
function playbackError() {
  clearTimeout(loadingTimer)
  requested = undefined
  start.removeAttribute("aria-busy")
  restoreTitle(false)
  report("The performance couldn’t load. Check your connection and press play to retry.")
}
async function prepare() {
  if (preparing || stage) return
  preparing = true
  try {
    stage = await makeStage(calm)
    resize()
    if (requested !== undefined && !program.open) begin(requested)
  } catch (error) {
    console.error(error)
    playbackError()
  } finally {
    preparing = false
  }
}
function play() {
  report()
  void audio.play().catch((error: Error) => {
    if (error.name === "AbortError") return
    if (error.name === "NotAllowedError") {
      reveal()
      report("Press play to hear the performance.")
    } else playbackError()
  })
}
function begin(at: number) {
  if (audio.error) audio.load()
  if (!stage) {
    report()
    requested = at
    start.setAttribute("aria-busy", "true")
    startText.textContent = "Preparing…"
    // A very early click can precede shader compilation. Give the media
    // element the gesture now, then start from the requested time when ready.
    void audio.play().catch(() => {})
    audio.pause()
    void prepare()
    return
  }
  requested = undefined
  start.removeAttribute("aria-busy")
  const transition = !performing()
  body.dataset.state = "performance"
  card.inert = true
  brand.disabled = false
  brand.setAttribute("aria-label", "Tutti · Return to title")
  brand.title = "Return to title"
  words.button.hidden = false
  transport.hidden = false
  art.stop()
  audio.currentTime = at
  play()
  controls()
  if (transition) hide()
  else reveal()
  update(at, true)
  drawSoon()
}
function togglePlay() {
  if (!performing()) begin(0)
  else if (audio.paused) play()
  else audio.pause()
}
function seek(time: number) {
  if (!performing()) return
  const t = clamp(time, 0, duration)
  audio.currentTime = t
  drawSoon()
  reveal()
}
function finishScrub() {
  if (!scrubbing) return
  scrubbing = false
  const resume = resumeAfterScrub
  resumeAfterScrub = false
  if (audio.currentTime >= duration - 0.005) restoreTitle(true)
  else if (resume && !program.open) play()
  controls()
  reveal()
}

timeline.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary) return
  scrubbing = true
  resumeAfterScrub = !audio.paused
  audio.pause()
  reveal()
})
timeline.addEventListener("input", () => seek(timeline.valueAsNumber))
window.addEventListener("pointerup", finishScrub)
window.addEventListener("pointercancel", finishScrub)
window.addEventListener("blur", finishScrub)
start.addEventListener("click", () => begin(0))
brand.addEventListener("click", () => restoreTitle(false))
toggle.addEventListener("click", togglePlay)
element("#restart").addEventListener("click", () => begin(0))
mute.addEventListener("click", () => {
  audio.muted = !audio.muted
  reveal()
})
if (!document.fullscreenEnabled) fullscreen.hidden = true
async function expand() {
  if (!document.fullscreenEnabled) return
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await root.requestFullscreen()
  } catch {
    report("Fullscreen is unavailable in this browser.")
  }
}
fullscreen.addEventListener("click", expand)
document.addEventListener("fullscreenchange", () => {
  controls()
  resize()
  reveal()
})
audio.addEventListener("volumechange", controls)
audio.addEventListener("play", () => {
  controls()
  drawSoon()
})
audio.addEventListener("pause", () => {
  // A tap during setup primes the media element. Its queued pause can
  // arrive after playback has already started, especially on touch devices.
  if (!audio.paused) return
  controls()
  reveal()
  drawSoon()
})
audio.addEventListener("seeking", drawSoon)
audio.addEventListener("seeked", drawSoon)
audio.addEventListener("waiting", () => {
  clearTimeout(loadingTimer)
  loadingTimer = window.setTimeout(() => {
    if (performing() && !audio.paused && audio.readyState < 3) report("Loading music…")
  }, 530)
})
audio.addEventListener("playing", () => {
  if (audio.paused) return
  clearTimeout(loadingTimer)
  report()
  drawSoon()
  if (body.classList.contains("awake")) reveal()
})
audio.addEventListener("ended", () => {
  if (performing() && !scrubbing && audio.ended) restoreTitle(true)
})
audio.addEventListener("error", () => {
  if (performing()) playbackError()
})

element("#info").addEventListener("click", () => {
  resumeAfterNotes = !audio.paused
  audio.pause()
  openProgram(performing() ? audio.currentTime : undefined)
})
element("#dismiss").addEventListener("click", () => program.close())
program.addEventListener("click", (event) => {
  if (event.target !== program) return
  const box = program.getBoundingClientRect()
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    program.close()
})
program.addEventListener("close", () => {
  if (requested !== undefined && stage) {
    begin(requested)
    return
  }
  if (resumeAfterNotes) {
    resumeAfterNotes = false
    play()
    reveal()
  }
})
for (const button of program.querySelectorAll<HTMLButtonElement>("[data-at]")) {
  button.addEventListener("click", () => {
    resumeAfterNotes = false
    program.close()
    begin(Number(button.dataset.at))
  })
}
screen.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") {
    pointer = "mouse"
    reveal()
  }
})
screen.addEventListener("pointerdown", (e) => {
  pointer = e.pointerType
})
screen.addEventListener("click", (e) => {
  if (!performing() || program.open || e.target !== screen) return
  if (pointer === "mouse") togglePlay()
  else if (body.classList.contains("awake")) hide()
  else reveal()
})
screen.addEventListener("focusin", reveal)
document.addEventListener("keydown", (event) => {
  if (program.open || event.altKey || event.ctrlKey || event.metaKey) return
  const key = event.key.toLowerCase()
  if (key === "tab") {
    reveal()
    return
  }
  if (
    key === " " &&
    event.target instanceof HTMLButtonElement &&
    event.target.matches(":focus-visible") &&
    (!performing() || body.classList.contains("awake"))
  )
    return
  if (event.repeat && [" ", "k", "m", "f", "c"].includes(key)) return
  switch (key) {
    case " ":
    case "k":
      togglePlay()
      break
    case "c":
      if (!performing()) return
      words.button.click()
      break
    case "m":
      mute.click()
      break
    case "f":
      void expand()
      break
    case "arrowleft":
    case "arrowright":
      if (!performing()) return
      seek(audio.currentTime + (key === "arrowleft" ? -1 : 1) * (event.shiftKey ? 0.25 : 5))
      break
    case "home":
      if (!performing()) return
      seek(0)
      break
    case "end":
      if (!performing()) return
      seek(duration)
      break
    case "escape":
      hide()
      return
    default:
      return
  }
  event.preventDefault()
  reveal()
})

new ResizeObserver(resize).observe(screen)
window.addEventListener("resize", resize)
calm.addEventListener("change", resize)
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    drawSoon()
    if (!performing()) art.awaken()
  }
})
controls()
void prepare()

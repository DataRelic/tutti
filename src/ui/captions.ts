import { element } from "./dom.ts"

// Keep the browser’s WebVTT parser and paint the words ourselves. An audio
// element has no visible text plane. Seeking should change both the words
// and the musicians on the very same frame, even when playback is paused.
export function listeningCues(refresh: () => void) {
  const media = element<HTMLTrackElement>("audio track")
  const button = element<HTMLButtonElement>("#captions-button")
  const line = element("#listening-cue")
  let cues: VTTCue[] = []
  let enabled = false
  let active: VTTCue | undefined
  let space = 0
  let dirty = true

  media.addEventListener("load", () => {
    cues = Array.from(media.track.cues ?? []) as VTTCue[]
    if (enabled) refresh()
  })
  media.addEventListener("error", () => {
    button.disabled = true
    button.title = "Listening captions unavailable"
    button.setAttribute("aria-label", button.title)
    if (enabled) {
      enabled = false
      button.setAttribute("aria-pressed", "false")
      refresh()
    }
  })
  media.track.mode = "hidden"
  button.addEventListener("click", () => {
    enabled = !enabled
    button.setAttribute("aria-pressed", String(enabled))
    refresh()
  })
  function update(time: number, force: boolean) {
    const cue = enabled ? cues.findLast((c) => c.startTime <= time && time < c.endTime) : undefined
    if (cue !== active) {
      active = cue
      line.textContent = cue?.text.replace(/^\[|\]$/g, "") ?? ""
      line.hidden = !cue
      dirty = true
    }
    if (!cue) return 0
    // Allow room for the name to sit just above the subtitle. Short
    // landscape windows use the opposite edge of the picture instead.
    if (dirty || force) {
      const top = line.getBoundingClientRect().top
      space = top > innerHeight * 0.5 ? 1000 * (1 - top / innerHeight) : 0
      dirty = false
    }
    return space
  }
  return {
    button,
    update,
    get enabled() {
      return enabled
    },
  }
}

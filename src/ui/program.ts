import type { Role } from "../scene/direction.ts"
import { portrait } from "../scene/prints.ts"
import { element } from "./dom.ts"

// Leave a little of the preceding phrase so the next voice is easy to pick out.
const portraits: [Role, string, number, string][] = [
  ["flute", "Flute", 0, "The long silver tube sings the first six notes, high and clear."],
  ["oboe", "Oboe", 10.28, "A slim black body and a tiny reed. Listen for a buzz in the tune."],
  [
    "clarinet",
    "Clarinet",
    164.04,
    "Find the flared black bell. A rounded sound rises to a long trill.",
  ],
  ["bassoon", "Bassoon", 205.76, "The tall red woodwind answers the flute two octaves lower."],
  ["violin", "Violin", 50.27, "Follow the bow as the high strings sweep into the sunlight."],
  [
    "viola",
    "Viola",
    8.65,
    "A little larger than a violin. Catch three warm notes as the flute pauses.",
  ],
  ["cello", "Cello", 60.6, "Watch the long spike below the body. Hear the tune under the violins."],
  [
    "doubleBass",
    "Double bass",
    194.95,
    "Look for sloping shoulders on the right. Three low plucks ring under the horns.",
  ],
  [
    "horn",
    "Horn",
    123.72,
    "A curl of golden tubing. One mellow voice carries the tune over the lake.",
  ],
  [
    "trumpet",
    "Trumpet",
    83.1,
    "Two bright calls from the left. The bassoons reply from the right.",
  ],
  [
    "timpani",
    "Timpani",
    47.5,
    "Two beaters take turns on a copper drum. The roll swells into the sunrise.",
  ],
]

export function clock(t: number) {
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`
}

export function programNotes(book: HTMLDialogElement) {
  const tabs = Array.from(book.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  const panels = tabs.map((tab) => element(`#${tab.getAttribute("aria-controls")}`))
  // The introduction scrolls on smaller screens. Let Tab reach the text
  // before the first button and cursor keys scroll it without seeking.
  for (const panel of panels) panel.tabIndex = 0
  const passages = Array.from(book.querySelectorAll<HTMLButtonElement>(".chapters button"))
  const template = element<HTMLTemplateElement>("#portrait")
  const gallery = element("#players fieldset")
  for (const [role, title, at, cue] of portraits) {
    const row = template.content.cloneNode(true) as DocumentFragment
    const button = row.querySelector("button")
    const head = row.querySelector("strong")
    const cueText = row.querySelector(".listen span")
    const image = row.querySelector(".portrait")
    const time = row.querySelector("time")
    if (!button || !head || !cueText || !image || !time) throw Error("Missing instrument portrait")
    button.dataset.at = String(at)
    head.textContent = title
    cueText.textContent = cue
    time.textContent = clock(at)
    const photo = new Image()
    photo.loading = "lazy"
    photo.alt = ""
    photo.dataset.role = role
    photo.src = portrait(role)
    image.append(photo)
    gallery.append(row)
  }
  function select(index: number) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index))
      tab.tabIndex = i === index ? 0 : -1
      panels[i].hidden = i !== index
    })
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i))
    tab.addEventListener("keydown", (event) => {
      const { key } = event
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return
      const next =
        key === "Home"
          ? 0
          : key === "End"
            ? tabs.length - 1
            : (i + tabs.length + (key === "ArrowLeft" ? -1 : 1)) % tabs.length
      event.preventDefault()
      select(next)
      tabs[next].focus()
    })
  })

  return (at?: number) => {
    book.querySelector("[aria-current]")?.removeAttribute("aria-current")
    select(0)
    book.showModal()
    for (const panel of panels) panel.scrollTop = 0
    if (at === undefined) return
    const current = passages.findLast((button) => Number(button.dataset.at) <= at)
    current?.setAttribute("aria-current", "true")
    current?.scrollIntoView({ block: "center" })
  }
}

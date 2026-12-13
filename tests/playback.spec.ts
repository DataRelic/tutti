import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"
import { type PreviewServer, preview } from "vite"

let server: PreviewServer
let url: string

test.beforeAll(async () => {
  server = await preview({ preview: { port: 0 }, logLevel: "error" })
  const local = server.resolvedUrls?.local[0]
  if (!local) throw Error("The preview didn't start")
  url = local
})
test.afterAll(async () => {
  await server?.close()
})
test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([])
})

const music = (page: Page) => page.locator("audio")
const time = (page: Page) => music(page).evaluate((a: HTMLAudioElement) => a.currentTime)
const lead = (page: Page) => page.locator("#description")
const paused = (page: Page, value = true) => expect(music(page)).toHaveJSProperty("paused", value)
const state = (page: Page, value: string) =>
  expect(page.locator("body")).toHaveAttribute("data-state", value)
const play = async (page: Page) => {
  await page.locator("#start").click()
  await state(page, "performance")
  await paused(page, false)
}
async function point(page: Page, at: number) {
  await page.getByRole("slider").fill(String(at))
  await expect.poll(() => time(page)).toBeCloseTo(at, 1)
  await expect(music(page)).toHaveJSProperty("seeking", false)
}

test("a click before the paintings arrive starts a self-contained performance", async ({
  page,
}) => {
  const { promise, resolve } = Promise.withResolvers<void>()
  const foreign = new Set<string>()
  page.on("request", (request) => {
    if (!request.url().startsWith(url) && /^https?:/.test(request.url()))
      foreign.add(new URL(request.url()).origin)
  })
  await page.route(/cirrus[^/]*\.webp$/, async (route) => {
    await promise
    await route.continue()
  })
  await page.goto(url, { waitUntil: "domcontentloaded" })
  await paused(page)
  await state(page, "title")
  await page.locator("#start").click()
  await expect(page.locator("#start")).toHaveAttribute("aria-busy", "true")
  resolve()
  await state(page, "performance")
  await paused(page, false)
  await expect(music(page)).toHaveJSProperty("muted", false)
  await expect(lead(page)).toContainText("flute")
  await expect(page.locator("footer")).toHaveCSS("opacity", "0")
  await page.mouse.move(350, 210)
  await expect(page.locator("footer")).toHaveCSS("opacity", "1")
  await expect(page.locator("footer")).toHaveCSS("opacity", "0")
  expect([...foreign]).toEqual([])
})

test("pause, seek backwards, rotate and restart all sample the audio clock", async ({ page }) => {
  await page.goto(url)
  await page.keyboard.press("m")
  await expect(music(page)).toHaveJSProperty("muted", true)
  await play(page)
  await expect(lead(page)).toContainText("flute")
  await page.mouse.click(442, 349)
  await paused(page)
  await point(page, 63.25)
  await expect(lead(page)).toContainText("cellos")
  const at = await time(page)
  const frame = () => page.locator("#light").evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const still = await frame()
  await point(page, 13)
  await expect(lead(page)).toContainText("oboe")
  expect(await frame()).not.toBe(still)
  await point(page, 63.25)
  await expect(lead(page)).toContainText("cellos")
  expect(await frame()).toBe(still)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(() => page.locator("#light").evaluate((c: HTMLCanvasElement) => c.height > c.width))
    .toBe(true)
  expect(await frame()).not.toBe(still)
  expect(await time(page)).toBe(at)
  await page.keyboard.press("ArrowRight")
  await expect.poll(() => time(page)).toBeCloseTo(68.25, 1)
  await page.keyboard.press("Shift+ArrowLeft")
  await expect.poll(() => time(page)).toBeCloseTo(68, 1)
  await page.keyboard.press("Home")
  await expect.poll(() => time(page)).toBeCloseTo(0, 1)
  await paused(page)
  await page.keyboard.press("Space")
  await paused(page, false)
  await page.locator("#sound-button").click()
  await expect(music(page)).toHaveJSProperty("muted", false)
  await page.keyboard.press("k")
  await paused(page)
  await point(page, 74.2)
  await expect(lead(page)).toContainText("Trumpets")
  await page.locator("#restart").click()
  await paused(page, false)
  await expect.poll(() => time(page)).toBeLessThan(2)
})

test("the program observes pause, resumes playing and jumps to a phrase", async ({ page }) => {
  await page.goto(url)
  const book = page.getByRole("button", { name: "Program notes", exact: true })
  const dialog = page.getByRole("dialog")
  await book.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole("tab", { name: "Credits" }).click()
  await expect(dialog.getByText("Czech National Symphony Orchestra")).toBeVisible()
  await dialog.getByRole("tab", { name: "Passages" }).click()
  await dialog.getByRole("button", { name: /The oboe answers/ }).click()
  await expect(dialog).toBeHidden()
  await paused(page, false)
  await expect(lead(page)).toContainText("oboe")
  await page.mouse.move(1150, 660)
  await book.click()
  await paused(page)
  await page.keyboard.press("Escape")
  await paused(page, false)
  await page.keyboard.press("k")
  await paused(page)
  await book.click()
  await page.locator("#dismiss").click()
  await paused(page)
  await book.click()
  await dialog.getByRole("button", { name: /From drum roll to strings/ }).click()
  await paused(page, false)
  await expect(lead(page)).toContainText("timpani")
  await expect(lead(page)).toContainText("violins")
})

test("the slider remembers play state and the last note leads to a replay", async ({ page }) => {
  await page.goto(url)
  await play(page)
  await page.mouse.move(500, 400)
  const rail = page.getByRole("slider")
  const box = await rail.boundingBox()
  if (!box) throw Error("Missing progress slider")
  const x = (fraction: number) => box.x + fraction * box.width
  const y = box.y + box.height / 2
  await page.mouse.move(x(0.35), y)
  await page.mouse.down()
  await paused(page)
  await page.mouse.move(x(0.55), y, { steps: 4 })
  await expect(lead(page)).toContainText("horn")
  await page.mouse.up()
  await paused(page, false)
  await page.locator("#toggle").click()
  await paused(page)
  // Focus navigation can try to center the control in the viewport.
  // Expanding the title painting must never make the stage scrollable.
  await rail.evaluate((el) => el.scrollIntoView({ block: "center" }))
  await expect(page.locator("main")).toHaveJSProperty("scrollTop", 0)
  expect((await rail.boundingBox())?.y).toBeCloseTo(box.y, 1)
  await page.mouse.click(x(0.15), y)
  await expect(lead(page)).toContainText("oboe")
  await paused(page)
  await point(page, 229.15)
  await page.locator("#toggle").click()
  await state(page, "ended")
  await paused(page)
  await expect(page.locator("#start")).toContainText("Play again")
  await play(page)
  await expect.poll(() => time(page)).toBeLessThan(2)
  await expect(lead(page)).toContainText("flute")
})

test("a single unbroken recording covers every passage through the final decay", async ({
  page,
}) => {
  await page.goto(url)
  await play(page)
  const length = await music(page).evaluate((a: HTMLAudioElement) => a.duration)
  expect(length).toBeGreaterThan(229.9)
  expect(length).toBeLessThan(230.2)
  await page.keyboard.press("k")
  await paused(page)
  for (const [at, text] of [
    [1.25, "flute"],
    [9.9, "viola"],
    [19.8, "bassoon"],
    [42.2, "Flute on the left"],
    [49.3, "timpani"],
    [52.1, "violins"],
    [63.25, "cellos"],
    [74.2, "Trumpets"],
    [85.2, "bassoons"],
    [119.75, "rushing violins"],
    [125.8, "Plucked violin"],
    [141, "bassoon and oboe"],
    [167, "clarinet"],
    [173.05, "birdsong"],
    [190.35, "alternate"],
    [194, "bar of silence"],
    [197.86, "double basses"],
    [207.4, "two octaves"],
    [221, "last chord"],
    [228, "rings away"],
    [10.9, "oboe"],
  ] as const) {
    await point(page, at)
    await expect(lead(page)).toContainText(text)
  }
  await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "0:10 of 3:50")
  await page.locator("#info").click()
  const chapters = page.locator(".chapters button")
  await expect(chapters).toHaveCount(15)
  await chapters.last().click()
  await paused(page, false)
  await expect(lead(page)).toContainText("last chord")
})

test("listening captions follow the music, silence and paused seeks", async ({ page }) => {
  await page.goto(url)
  const button = page.locator("#captions-button")
  const line = page.locator("#listening-cue")
  await expect(button).toBeHidden()
  await play(page)
  await page.keyboard.press("k")
  await paused(page)
  await point(page, 126.35)
  await expect(line).toBeHidden()
  await expect(button).toHaveAttribute("aria-pressed", "false")
  await page.keyboard.press("c")
  await expect(button).toHaveAttribute("aria-pressed", "true")
  await expect(line).toBeVisible()
  await expect(line).toHaveText("A single horn sings the tune over plucked violins.")
  await point(page, 194)
  await expect(line).toHaveText("Silence")
  await point(page, 11)
  await expect(line).toContainText("buzz of the reed")
  for (const [width, height] of [
    [320, 480],
    [375, 667],
    [667, 320],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(button).toBeInViewport({ ratio: 1 })
    await expect(line).toBeInViewport({ ratio: 1 })
    await expect
      .poll(() =>
        line.evaluate((el) => {
          const caption = el.getBoundingClientRect()
          const top = document.querySelector("header")?.getBoundingClientRect().bottom
          const bottom = document.querySelector("footer")?.getBoundingClientRect().top
          return !!top && !!bottom && caption.top > top && caption.bottom < bottom
        }),
      )
      .toBe(true)
  }
  await button.click()
  await expect(line).toBeHidden()
  await button.click()
  await expect(line).toBeVisible()
  await paused(page)
  await page.getByRole("button", { name: /Return to title/ }).click()
  await expect(line).toBeHidden()
  await expect(button).toBeHidden()
  await play(page)
  await expect(line).toContainText("flute")
  await expect(button).toHaveAttribute("aria-pressed", "true")
})

test.describe("small screens", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  })
  test("a tap reveals transport and a second tap leaves the film alone", async ({ page }) => {
    await page.goto(url)
    await expect(page.locator("#start")).toBeInViewport({ ratio: 1 })
    await page.locator("#start").tap()
    await state(page, "performance")
    await expect(lead(page)).toContainText("flute")
    // Exercise a pause queued while the audio element was being prepared.
    await music(page).evaluate((audio: HTMLAudioElement) => {
      audio.pause()
      return audio.play()
    })
    await expect(page.locator("footer")).toHaveCSS("opacity", "0")
    await page.touchscreen.tap(188, 333)
    await expect(page.locator("#transport")).toBeInViewport({ ratio: 1 })
    await expect(page.locator("footer")).toHaveCSS("opacity", "1")
    await page.touchscreen.tap(188, 333)
    await expect(page.locator("footer")).toHaveCSS("opacity", "0")
    await paused(page, false)
    await page.touchscreen.tap(188, 333)
    await page.locator("#toggle").tap()
    await paused(page)
    await page.locator("#info").tap()
    await page.getByRole("button", { name: /The cellos sing/ }).tap()
    await expect(lead(page)).toContainText("cellos")
    await page.setViewportSize({ width: 667, height: 375 })
    await page.touchscreen.tap(321, 181)
    await expect(page.locator("footer")).toBeInViewport({ ratio: 1 })
  })
})

test("title, controls and chapter dialog pass accessibility checks", async ({ page }) => {
  await page.goto(url)
  async function check() {
    const report = await new AxeBuilder({ page }).analyze()
    expect(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
  }
  await check()
  await page.locator("#info").click()
  await check()
  await page.getByRole("tab", { name: "Instruments" }).click()
  await check()
  await page.getByRole("tab", { name: "Credits" }).click()
  await page.locator("#credits summary").click()
  await check()
  await page.keyboard.press("Escape")
  await play(page)
  await expect(lead(page)).toContainText("flute")
  await page.keyboard.press("k")
  await paused(page)
  await expect(page.locator("footer")).toHaveCSS("opacity", "1")
  await check()
  await page.getByRole("button", { name: /Return to title/ }).click()
  await state(page, "title")
  await expect(page.locator("#start")).toBeFocused()
  await paused(page)
})

test("the program remembers the passage and its instrument portraits cue the orchestra", async ({
  page,
}) => {
  await page.goto(url)
  await play(page)
  await page.keyboard.press("k")
  await paused(page)
  await point(page, 172.5)
  await page.locator("#info").click()
  const current = page.locator('[aria-current="true"]')
  await expect(current).toContainText("Clarinet and birdsong")
  await expect(current).toBeInViewport({ ratio: 1 })
  const passages = page.getByRole("tab", { name: "Passages" })
  const players = page.getByRole("tab", { name: "Instruments" })
  await passages.focus()
  await page.keyboard.press("ArrowRight")
  await expect(players).toBeFocused()
  await expect(page.getByRole("tabpanel", { name: "Instruments" })).toBeVisible()
  await page.keyboard.press("End")
  await expect(page.getByRole("tab", { name: "Credits" })).toBeFocused()
  await page.keyboard.press("Home")
  await expect(passages).toBeFocused()
  await expect(current).toBeInViewport({ ratio: 1 })
  await players.click()
  const choices = page.locator("#players fieldset button")
  await expect(choices).toHaveCount(11)
  const pictures = choices.locator("img")
  await pictures.last().scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      pictures.evaluateAll((photos) =>
        photos.every((p) => (p as HTMLImageElement).naturalWidth > 0),
      ),
    )
    .toBe(true)
  await page.locator("#players").getByRole("button", { name: /^Horn/ }).click()
  await paused(page, false)
  await expect(lead(page)).toContainText("single horn")
  await page.keyboard.press("k")
  await paused(page)
  await page.locator("#info").click()
  await expect(current).toContainText("Horn over the lake")
  await players.click()
  await page
    .locator("#players")
    .getByRole("button", { name: /^Double bass/ })
    .click()
  await expect(lead(page)).toContainText("double basses")
  await paused(page, false)
})

test("all three pages of the program fit in a short window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 })
  await page.goto(url)
  await page.locator("#info").click()
  for (const [width, height] of [
    [320, 480],
    [667, 320],
    [412, 818],
  ]) {
    await page.setViewportSize({ width, height })
    for (const name of ["Passages", "Instruments", "Credits"]) {
      const tab = page.getByRole("tab", { name })
      await tab.click()
      const current = page.getByRole("tabpanel", { name })
      await current.evaluate((node) => {
        node.scrollTop = node.scrollHeight
      })
      await expect(tab).toBeInViewport({ ratio: 1 })
      await expect(page.locator("#dismiss")).toBeInViewport({ ratio: 1 })
      expect(
        await current.evaluate((node) => node.scrollWidth <= node.clientWidth),
        `${name} at ${width}`,
      ).toBe(true)
      if (name === "Instruments") await expect(current.getByRole("button").last()).toBeInViewport()
    }
  }
  await page.locator("#dismiss").click()
  await state(page, "title")
  await paused(page)
})

test("a missing painting can be loaded on the next play attempt", async ({ page }) => {
  const clouds = /cirrus[^/]*\.webp$/
  await page.route(clouds, (route) => route.abort())
  await page.goto(url)
  await expect(page.getByRole("alert")).toContainText("retry")
  await paused(page)
  await page.unroute(clouds)
  await play(page)
  await expect(lead(page)).toContainText("flute")
  await expect(page.getByRole("alert")).toBeHidden()
})

test("the cover and its controls stay inside small windows", async ({ page }) => {
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [320, 480],
    [375, 667],
    [480, 480],
    [568, 320],
    [667, 375],
    [1024, 768],
    [820, 1180],
    [1536, 640],
  ]) {
    await page.setViewportSize({ width, height })
    const clear = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)?.getBoundingClientRect()
      const items = [box("header"), box("#title-card"), box("footer")]
      return items.every(
        (b, i) =>
          b &&
          b.left > 0 &&
          b.right <= innerWidth &&
          b.top >= (items[i - 1]?.bottom ?? 0) &&
          b.bottom <= innerHeight,
      )
    })
    expect(clear, `at ${width} × ${height}`).toBe(true)
  }
})

test("the fullscreen shortcut and button follow browser support", async ({ page }) => {
  await page.goto(url)
  const button = page.locator("#full-button")
  if (!(await page.evaluate(() => document.fullscreenEnabled))) {
    await expect(button).toBeHidden()
    return
  }
  await expect(button).toHaveAccessibleName("Enter fullscreen")
  await page.keyboard.press("f")
  await expect(button).toHaveAccessibleName("Exit fullscreen")
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement))
    .toBe(true)
  await button.click()
  await expect(button).toHaveAccessibleName("Enter fullscreen")
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true)
})
test("program notes hold an early play request until the listener closes them", async ({
  page,
}) => {
  const { promise, resolve } = Promise.withResolvers<void>()
  await page.route(/cirrus[^/]*\.webp$/, async (route) => {
    await promise
    await route.continue()
  })
  await page.goto(url, { waitUntil: "domcontentloaded" })
  await page.locator("#start").click()
  await page.locator("#info").click()
  await expect(page.getByRole("dialog")).toBeVisible()
  resolve()
  await page.waitForLoadState("networkidle")
  await state(page, "title")
  await paused(page)
  await page.locator("#dismiss").click()
  await state(page, "performance")
  await paused(page, false)
  await expect(lead(page)).toContainText("flute")
})

test("illustrated instruments keep their detail and framing across a change of scale", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(target, canvas, parameters) {
        if (parameters[0] === "webgl2") return null
        return Reflect.apply(target, canvas, parameters)
      },
    })
  })
  const portrait = { width: 390, height: 844 }
  await page.setViewportSize(portrait)
  await page.goto(url)
  await play(page)
  await page.keyboard.press("k")
  await paused(page)
  const instruments = page.locator("#instruments")
  const signature = () =>
    instruments.evaluate((canvas: HTMLCanvasElement) => {
      const pen = canvas.getContext("2d")
      if (!pen) throw Error("Missing instrument illustrations")
      const data = pen.getImageData(0, 0, canvas.width, canvas.height).data
      let visible = 0,
        hash = 0
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 127) visible++
        hash = (Math.imul(hash, 31) + data[i]) | 0
      }
      return { w: canvas.width, h: canvas.height, visible, hash }
    })
  await point(page, 224)
  await expect(lead(page)).toContainText("last chord")
  const finale = await signature()
  expect(finale.w).toBeGreaterThan(portrait.width)
  expect(finale.visible).toBeGreaterThan(8000)
  await page.setViewportSize({ width: 1600, height: 900 })
  await point(page, 3.5)
  await expect(lead(page)).toContainText("flute")
  const solo = await signature()
  expect(solo.w).toBeGreaterThan(solo.h)
  expect(solo.w * solo.h).toBeLessThan(1_315_000)
  expect(solo.visible).toBeGreaterThan(2000)
  await page.setViewportSize(portrait)
  await point(page, 224)
  await expect(lead(page)).toContainText("last chord")
  await expect.poll(signature).toEqual(finale)
})

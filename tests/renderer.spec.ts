import { expect, test } from "@playwright/test"
import { preview } from "vite"

test.use({
  viewport: { width: 720, height: 405 },
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
})

test("loss of the 3D context hands the same paused shot to the illustrated stage", async ({
  page,
}) => {
  const server = await preview({ preview: { port: 0 }, logLevel: "error" })
  try {
    // Exercise the real shaders on a software GL implementation under test.
    await page.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype
      const get = proto.getParameter
      const debugRenderer = 0x9246
      proto.getParameter = function (name) {
        return name === debugRenderer ? "Test renderer" : get.call(this, name)
      }
    })
    const errors: string[] = []
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text())
    })
    const url = server.resolvedUrls?.local[0]
    if (!url) throw Error("Missing browser test URL")
    await page.goto(url)
    await page.locator("#start").click()
    await expect(page.locator("#description")).toContainText("flute")
    await page.keyboard.press("k")
    const audio = page.locator("audio")
    await expect(audio).toHaveJSProperty("paused", true)
    await page.getByRole("slider").fill("52.5")
    await expect(page.locator("#description")).toContainText("violins")
    for (const [time, voice] of [
      ["125.35", "horn"],
      ["141.25", "bassoon and oboe"],
      ["168.5", "clarinet"],
      ["198.26", "double basses"],
      ["221.85", "last chord"],
      ["52.5", "violins"],
    ]) {
      await page.getByRole("slider").fill(time)
      await expect(page.locator("#description")).toContainText(voice)
    }
    const figures = page.locator("#instruments")
    await figures.evaluate((c: HTMLCanvasElement) => {
      const gl = c.getContext("webgl2")
      const ext = gl?.getExtension("WEBGL_lose_context")
      if (!ext) throw Error("The accelerated stage did not render")
      ext.loseContext()
    })
    await expect
      .poll(() =>
        figures.evaluate((c: HTMLCanvasElement) => {
          const pen = c.getContext("2d")
          if (!pen) return 0
          const pixels = pen.getImageData(0, 0, c.width, c.height).data
          let drawn = 0
          for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) drawn++
          return drawn
        }),
      )
      .toBeGreaterThan(2200)
    await expect(audio).toHaveJSProperty("currentTime", 52.5)
    await expect(page.locator("#description")).toContainText("violins")
    await page.keyboard.press("k")
    await expect
      .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
      .toBeGreaterThan(52.75)
    expect(errors).toEqual([])
    expect(await page.pageErrors()).toEqual([])
  } finally {
    await server.close()
  }
})

import { expect, test } from "@playwright/test"

test("the portable edition plays and seeks without a network connection", async ({
  page,
  context,
}) => {
  const external: string[] = []
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url())
  })
  await context.setOffline(true)
  await page.goto(new URL("../portable/Tutti-Morning-Mood.html", import.meta.url).href)
  const audio = page.locator("audio")
  await expect(page.locator("#start")).toContainText("3:50")
  await page.locator("#info").click()
  await page.locator("#credits-tab").click()
  const credits = page.locator("#credits")
  await expect(credits.getByRole("link", { name: "CC BY 4.0" })).toHaveAttribute(
    "href",
    "https://creativecommons.org/licenses/by/4.0/",
  )
  const notices = credits.getByRole("link", { name: /Software/ })
  await expect(notices).toHaveAttribute("href", /^blob:/)
  const text = await notices.evaluate(async (link: HTMLAnchorElement) =>
    (await fetch(link.href)).text(),
  )
  expect(text).toContain("Tutti by DataRelic")
  expect(text).toContain("Creative Commons Attribution 4.0")
  expect(text).toContain("three.js authors")
  expect(text).toContain("SIL OPEN FONT LICENSE")
  await page.locator("#players-tab").click()
  const clarinet = page.getByRole("button", { name: /^Clarinet/ })
  await expect
    .poll(() => clarinet.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)
  await clarinet.click()
  await expect(page.locator("#description")).toContainText("clarinet")
  await expect(audio).toHaveJSProperty("paused", false)
  await expect
    .poll(() => audio.evaluate((player: HTMLAudioElement) => player.currentTime))
    .toBeGreaterThan(165)
  await page.keyboard.press("k")
  await expect(audio).toHaveJSProperty("paused", true)
  await page.getByRole("button", { name: "Listening captions" }).click()
  await page.getByRole("slider").fill("221.5")
  await expect(page.locator("#listening-cue")).toContainText("timpani roll")
  await expect(page.locator("#description")).toContainText("last chord")
  await expect(page.getByRole("alert")).toBeHidden()
  expect(external).toEqual([])
  expect(await page.pageErrors()).toEqual([])
})

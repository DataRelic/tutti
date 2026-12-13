import { mkdir, writeFile } from "node:fs/promises"
import { chromium } from "@playwright/test"
import { createServer } from "vite"

const server = await createServer({ server: { port: 0 }, logLevel: "error" })
try {
  await server.listen()
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] })
  try {
    const page = await browser.newPage()
    await page.route("**/bake.html", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    )
    const [url] = server.resolvedUrls?.local ?? []
    await page.goto(new URL("bake.html", url).href)
    const data = await page.evaluate(async (path) => {
      const { photograph } = await import(path)
      return photograph() as Record<string, string>
    }, "/tools/print.ts")
    const directory = new URL("../src/scene/plates/", import.meta.url)
    await mkdir(directory, { recursive: true })
    for (const [name, bytes] of Object.entries(data)) {
      await writeFile(new URL(`${name}.webp`, directory), Buffer.from(bytes, "base64"))
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

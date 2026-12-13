// Make a single document that plays directly from disk. Keep Vite’s normal
// chunked output for the web so a browser can cache each asset individually.
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { build } from "vite"

const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  build: {
    write: false,
    assetsInlineLimit: () => true,
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
if (Array.isArray(result) || !("output" in result)) throw Error("Expected one browser build")
const files = result.output
const script = files.find((f) => f.type === "chunk")
const asset = (extension: string) => {
  const item = files.find((f) => f.fileName.endsWith(extension))
  if (item?.type !== "asset") throw Error(`Missing portable asset ${extension}`)
  return typeof item.source === "string" ? item.source : new TextDecoder().decode(item.source)
}
if (!script || files.filter((f) => f.type === "chunk").length !== 1)
  throw Error("The browser code must fit in one module")

const captions = await readFile("public/morning.vtt", "base64")
const notices = await readFile("public/notices.txt", "utf8")
const icon = await readFile("assets/icon.svg", "base64")

// The notices link normally opens a text file. Provide the same readable
// text in a new tab even in browsers that block navigation to data URLs.
const licenses = `document.querySelector('[href="/notices.txt"]').href=URL.createObjectURL(new Blob([${JSON.stringify(notices)}],{type:"text/plain;charset=utf-8"}));`
const moduleText = `${licenses}\n${script.code}`.replaceAll(/<\/script/gi, "<\\/script")
const html = asset("index.html")
  .replace(/href="\/assets\/icon-[^"]+\.svg"/, () => `href="data:image/svg+xml;base64,${icon}"`)
  .replace(/\s*<script [^>]+><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]+>/, () => `<style>${asset(".css")}</style>`)
  .replace('src="/morning.vtt"', () => `src="data:text/vtt;base64,${captions}"`)
  .replace("</body>", () => `<script type="module">${moduleText}</script>\n</body>`)
if (/(?:src|srcset)="\//.test(html) || /<link rel="stylesheet"/.test(html))
  throw Error("The portable edition still references external assets")
await mkdir("portable", { recursive: true })
await writeFile("portable/Tutti-Morning-Mood.html", html)

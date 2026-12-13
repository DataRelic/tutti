export function element<T extends HTMLElement>(selector: string) {
  const found = document.querySelector<T>(selector)
  if (!found) throw new Error(`Missing ${selector}`)
  return found
}

// A failed request leaves an Image in a broken state. Calling decode()
// alone again would immediately reject on every attempt to start.
export function decodeImage(image: HTMLImageElement) {
  if (image.complete && !image.naturalWidth) image.setAttribute("src", image.src)
  return image.decode()
}

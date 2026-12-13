import { Mesh, OrthographicCamera, Scene, WebGLRenderer } from "three"
import { DEG } from "../src/scene/math.ts"
import { bow } from "../src/scene/models/strings.ts"
import { varnish } from "../src/scene/models/varnish.ts"
import { construct } from "../src/scene/orchestra.ts"
import { type Part, prints } from "../src/scene/prints.ts"

// Orthographic views of the original meshes for the canvas renderer.
// Photograph the bow and the sticks separately to preserve their gestures.
export function photograph() {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  const result: Record<string, string> = {}
  for (const name of Object.keys(prints) as Part[]) {
    const [left, top, w, h, resolution, pitch, swivel] = prints[name]
    renderer.setSize(Math.round(w * resolution), Math.round(h * resolution), false)
    const camera = new OrthographicCamera(left, left + w, top, top - h, 30, 8000)
    camera.position.z = 2000
    const scene = new Scene()
    const material = varnish()
    const take = () => {
      if (name === "stick") return new Mesh(bow(), material)
      if (name === "mallet") return construct("timpani", material).group.children[1]
      const model = construct(name, material)
      model.move(
        name === "flute" ? 20.38 : name === "oboe" ? 30.7 : name === "clarinet" ? 164.84 : 51,
      )
      if (
        name === "violin" ||
        name === "viola" ||
        name === "cello" ||
        name === "doubleBass" ||
        name === "timpani"
      ) {
        model.group.children.slice(1).forEach((obj) => {
          obj.visible = false
        })
      }
      return model.group
    }
    const model = take()
    material.uniforms.power.value = 0.18
    material.uniforms.sun.value = [
      "violin",
      "viola",
      "cello",
      "doubleBass",
      "horn",
      "trumpet",
      "stick",
    ].includes(name)
      ? 0.79
      : 0.14
    model.rotation.set(DEG * pitch, DEG * swivel, 0, "ZXY")
    model.position.set(0, 0, 0)
    scene.add(model)
    renderer.render(scene, camera)
    result[name] = renderer.domElement.toDataURL("image/webp", 0.95).split(",")[1]
  }
  renderer.dispose()
  return result
}

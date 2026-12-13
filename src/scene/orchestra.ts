import { type Group, PerspectiveCamera, Scene, type ShaderMaterial, WebGLRenderer } from "three"
import { lens, nominal, type Pose, type Role } from "./direction.ts"
import { clamp, ease } from "./math.ts"
import { bassoonModel, drumModel, hornModel, trumpetModel } from "./models/ensemble.ts"
import { bowedModel } from "./models/strings.ts"
import { varnish } from "./models/varnish.ts"
import { windModel } from "./models/winds.ts"

interface Model {
  group: Group
  move: (t: number) => void
}

export function construct(role: Role, material: ShaderMaterial): Model {
  switch (role) {
    case "flute":
    case "oboe":
    case "clarinet":
      return windModel(role, material)
    case "doubleBass":
    case "cello":
    case "viola":
    case "violin":
      return bowedModel(material, role)
    case "bassoon":
      return bassoonModel(material)
    case "timpani":
      return drumModel(material)
    case "horn":
      return hornModel(material)
    case "trumpet":
      return trumpetModel(material)
  }
}

export function sculpt(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const camera = new PerspectiveCamera(30, 1, 100, 9000)
  camera.position.z = lens * 1000
  const scene = new Scene()
  const cast = new Map<string, Model & { material: ShaderMaterial }>()

  function actor(id: string, role: Role) {
    let instance = cast.get(id)
    if (!instance) {
      const material = varnish()
      instance = { material, ...construct(role, material) }
      cast.set(id, instance)
      scene.add(instance.group)
    }
    return instance
  }

  function draw(poses: Pose[], t: number) {
    for (const { group } of cast.values()) group.visible = false
    const light = ease(46, 53, t)
    for (const p of poses) {
      const { group, material, move } = actor(p.id, p.role)
      const scale = 1000 / p.depth
      group.visible = true
      group.position.set(
        (p.x - 0.5) * scale * camera.aspect,
        (0.5 - p.y) * scale,
        1000 * lens * (1 - 1 / p.depth),
      )
      group.scale.setScalar((p.length * scale) / nominal[p.role])
      group.rotation.set(p.pitch, p.swivel, p.tilt, "ZXY")
      material.uniforms.power.value = p.power
      material.uniforms.sun.value = light
      material.uniforms.haze.value = clamp((1 - p.focus) * 0.54)
      material.uniforms.time.value = t
      move(t + p.phase)
    }
    renderer.render(scene, camera)
  }

  function resize(w: number, h: number, ratio: number) {
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
  }

  async function warm() {
    actor("silver", "flute")
    actor("reed", "oboe")
    actor("ebony", "clarinet")
    actor("deep", "doubleBass")
    actor("pickup", "viola")
    actor("second", "violin")
    actor("first", "violin")
    actor("low", "cello")
    actor("bass", "bassoon")
    actor("roll", "timpani")
    actor("brass", "trumpet")
    actor("brassLeft", "trumpet")
    actor("leftHorn", "horn")
    actor("rightHorn", "horn")
    if (renderer.extensions.has("KHR_parallel_shader_compile"))
      await renderer.compileAsync(scene, camera)
    else renderer.compile(scene, camera)
  }
  return { draw, resize, warm }
}

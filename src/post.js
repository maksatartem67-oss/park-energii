// «Кинокамера» поверх сцены: свечение ярких огней, мягкая нерезкость дальнего плана,
// цветокоррекция, виньетка и рывок во время перелётов.
import * as THREE from 'three'

const VERT = `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`

// насколько точка не в фокусе: 0 — резкая, 1 — совсем размытая
const COC = `
  uniform sampler2D tDepth; uniform float uNear, uFar, uFocus;
  float coc(vec2 uv){
    float d = texture2D(tDepth, uv).x;
    if (d > .99999) return .42; // небо
    float z = uNear * uFar / (uFar - d * (uFar - uNear));
    return max(smoothstep(uFocus * 1.2, uFocus * 1.72, z), 1. - smoothstep(uFocus * .56, uFocus * .78, z));
  }`

const BOX4 = `
  vec3 box4(sampler2D t, vec2 uv, vec2 texel){
    return (texture2D(t, uv + texel * vec2(-1., -1.)).rgb + texture2D(t, uv + texel * vec2(1., -1.)).rgb
          + texture2D(t, uv + texel * vec2(-1., 1.)).rgb + texture2D(t, uv + texel * vec2(1., 1.)).rgb) * .25;
  }`

export function createPost(renderer) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const quad = new THREE.Mesh(geo)
  quad.frustumCulled = false
  const flat = new THREE.Camera()
  const make = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false })
  const draw = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(quad, flat) }
  const target = (extra) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...extra })

  const sceneRT = target({ depthBuffer: true, samples: 4 })
  sceneRT.depthTexture = new THREE.DepthTexture(1, 1)
  const farRT = target()
  const downs = Array.from({ length: 5 }, () => target())
  const ups = Array.from({ length: 4 }, () => target())

  const lens = {
    tDepth: { value: sceneRT.depthTexture }, uNear: { value: 2 }, uFar: { value: 260 }, uFocus: { value: 40 },
  }
  const farMat = make(`${COC} ${BOX4}
    uniform sampler2D tScene; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ float a = coc(vUv); gl_FragColor = vec4(box4(tScene, vUv, uTexel * .5) * a, a); }`,
    { ...lens, tScene: { value: sceneRT.texture }, uTexel: { value: new THREE.Vector2() } })

  const brightMat = make(`${BOX4}
    uniform sampler2D tScene; uniform vec2 uTexel; varying vec2 vUv;
    void main(){
      vec3 c = min(box4(tScene, vUv, uTexel * .5), vec3(6.));
      float b = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * (max(0., b - 1.28) / max(b, 1e-4)), 1.);
    }`, { tScene: { value: sceneRT.texture }, uTexel: { value: new THREE.Vector2() } })

  const downMat = make(`${BOX4}
    uniform sampler2D tFrom; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ gl_FragColor = vec4(box4(tFrom, vUv, uTexel), 1.); }`, { tFrom: { value: null }, uTexel: { value: new THREE.Vector2() } })

  const upMat = make(`${BOX4}
    uniform sampler2D tFrom, tSame; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ gl_FragColor = vec4(texture2D(tSame, vUv).rgb + box4(tFrom, vUv, uTexel), 1.); }`,
    { tFrom: { value: null }, tSame: { value: null }, uTexel: { value: new THREE.Vector2() } })

  const finalMat = make(`${COC}
    uniform sampler2D tScene, tFar, tBloom; uniform float uBloom, uRush, uAspect; uniform vec2 uCenter; varying vec2 vUv;
    void main(){
      vec3 col = texture2D(tScene, vUv).rgb;
      float c = coc(vUv);
      if (c > .03) {
        vec4 sum = vec4(0.);
        for (int i = 0; i < 16; i++) {
          float a = float(i) * 2.39996, s = sqrt((float(i) + .5) / 16.);
          sum += texture2D(tFar, vUv + vec2(cos(a) / uAspect, sin(a)) * s * c * .0085);
        }
        if (sum.a > .02) col = mix(col, sum.rgb / sum.a, clamp(c * 1.8, 0., 1.));
      }
      if (uRush > .004) {
        vec2 dir = vUv - uCenter;
        vec3 s = col;
        for (int i = 1; i < 8; i++) s += texture2D(tScene, vUv - dir * float(i) * uRush * .011).rgb;
        col = mix(col, s / 8., clamp(length(dir) * 2.2, 0., 1.));
      }
      col += texture2D(tBloom, vUv).rgb * uBloom;
      // киношная цветокоррекция: чуть меньше насыщенности, мягкий контраст, холодные тени
      float l = dot(col, vec3(.2126, .7152, .0722));
      col = max(mix(vec3(l), col, .94), 0.);
      vec3 s1 = clamp(col, 0., 1.);
      col += (s1 * s1 * (3. - 2. * s1) - s1) * .16;
      col += vec3(-.002, .002, .011) * (1. - smoothstep(0., .3, l));
      col = max(col, 0.);
      col *= 1. - .34 * smoothstep(.34, .84, length((vUv - .5) * vec2(1.05, 1.1)));
      gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
    }`,
    {
      ...lens, tScene: { value: sceneRT.texture }, tFar: { value: farRT.texture }, tBloom: { value: ups[0].texture },
      uBloom: { value: 0.5 }, uRush: { value: 0 }, uAspect: { value: 1.6 }, uCenter: { value: new THREE.Vector2(0.6, 0.5) },
    })

  const size = new THREE.Vector2()
  let on = true

  return {
    target: sceneRT,
    get on() { return on },
    set on(v) { on = v },
    resize() {
      renderer.getDrawingBufferSize(size)
      const w = Math.max(2, size.x), h = Math.max(2, size.y)
      sceneRT.setSize(w, h)
      farRT.setSize(w >> 1, h >> 1)
      downs.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))))
      ups.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))))
      farMat.uniforms.uTexel.value.set(1 / w, 1 / h)
      brightMat.uniforms.uTexel.value.set(1 / w, 1 / h)
      finalMat.uniforms.uAspect.value = w / h
    },
    render(scene, camera, { focus, rush = 0, center }) {
      if (!on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return }
      lens.uNear.value = camera.near
      lens.uFar.value = camera.far
      lens.uFocus.value = focus
      renderer.setRenderTarget(sceneRT)
      renderer.render(scene, camera)
      draw(farMat, farRT)
      draw(brightMat, downs[0])
      for (let i = 1; i < downs.length; i++) {
        downMat.uniforms.tFrom.value = downs[i - 1].texture
        downMat.uniforms.uTexel.value.set(1 / downs[i - 1].width, 1 / downs[i - 1].height)
        draw(downMat, downs[i])
      }
      for (let i = ups.length - 1; i >= 0; i--) {
        const from = i === ups.length - 1 ? downs[i + 1] : ups[i + 1]
        upMat.uniforms.tFrom.value = from.texture
        upMat.uniforms.tSame.value = downs[i].texture
        upMat.uniforms.uTexel.value.set(1 / from.width, 1 / from.height)
        draw(upMat, ups[i])
      }
      finalMat.uniforms.uRush.value = rush
      if (center) finalMat.uniforms.uCenter.value.copy(center)
      draw(finalMat, null)
    },
  }
}

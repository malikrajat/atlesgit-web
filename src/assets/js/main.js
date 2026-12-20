/* ==========================================================================
   AtlasGit website — main script
   - Ink-green WebGL background with jade currents and click ripples around the hero orb
   - Motion preference, header menus, tabs, Conflict Studio lab, copy buttons, gallery
   ========================================================================== */

const doc = document.documentElement
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

function readStored(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function writeStored(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage can be unavailable in private mode */
  }
}

const storedMotion = readStored('atlasgit-motion')
let motionOn = storedMotion ? storedMotion === 'on' : !reduceQuery.matches
if (!motionOn) doc.dataset.motion = 'off'
else doc.removeAttribute('data-motion')

// ---------------------------------------------------------------------------
// Hero water (WebGL) — jade currents on ink-green
// ---------------------------------------------------------------------------
const VERTEX_SHADER = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_orb;
uniform float u_orbR;
uniform vec2 u_pointer;
uniform float u_pointerPower;
uniform vec4 u_ripples[8];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// Tileable, flowing caustic network adapted from the classic trigonometric water caustic technique.
float caustic(vec2 uv, float t) {
  vec2 p = mod(uv * 6.28318530718, 6.28318530718) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 7.0);
}

void main() {
  float mn = min(u_res.x, u_res.y);
  vec2 p = (gl_FragCoord.xy * 2.0 - u_res) / mn;
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time;

  // Ink-green backdrop: darker to the left, lifted toward the orb with a warm amber well.
  vec3 col = mix(vec3(0.024, 0.058, 0.048), vec3(0.055, 0.13, 0.105), smoothstep(0.18, 1.0, uv.y));
  col += vec3(0.06, 0.2, 0.16) * exp(-length(p - vec2(0.6, 0.28)) * 1.35) * 0.7;
  col += vec3(0.22, 0.15, 0.07) * exp(-length(p - vec2(-1.0, 0.45)) * 1.15) * 0.34;

  // Interactive ripples. Each vec4 = (centre x, centre y, wavefront radius, amplitude).
  vec2 warp = vec2(0.0);
  float ringGlow = 0.0;
  float ringCore = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 r = u_ripples[i];
    if (r.w > 0.001) {
      vec2 dv = p - r.xy;
      float d = length(dv) + 0.0001;
      vec2 dir = dv / d;
      float x = d - r.z;
      float front = exp(-x * x * 1900.0);
      float train = sin(x * 27.0) * exp(-abs(x) * 6.0);
      float env = exp(-abs(x) * 1.9);
      float w = (front + 0.72 * train * env) * r.w;
      warp += dir * w * 0.17;
      ringGlow += max(w, 0.0) * (0.4 + 1.1 * front);
      ringCore += front * r.w;
    }
  }

  // Pointer lens: a soft vortex and jade bloom under the cursor.
  vec2 pointerVec = p - u_pointer;
  float pointerGlow = exp(-dot(pointerVec, pointerVec) * 5.5) * u_pointerPower;
  warp += vec2(-pointerVec.y, pointerVec.x) * pointerGlow * 0.16;

  // Caustics drift, swell and refract through the ripple field.
  vec2 cuv = p * 0.85 + vec2(t * 0.035, t * 0.022) + warp * 1.9;
  float swell = fbm(p * 1.15 + vec2(t * 0.08, -t * 0.055) + warp * 0.8);
  float cross = fbm(p * 1.4 - vec2(t * 0.05, t * 0.035));
  cuv += vec2(swell - 0.5, cross - 0.5) * 0.34;

  float c1 = caustic(cuv * 0.9, t * 0.55);
  float c2 = caustic(cuv.yx * 1.45 + 0.37, t * 0.4 + 3.0);
  float ca = clamp(c1 * 1.1 + c2 * 0.52, 0.0, 3.0);

  vec2 orbVec = p - u_orb;
  float od = length(orbVec);
  float orbField = exp(-max(od - u_orbR, 0.0) * 1.15);
  float rightField = smoothstep(-0.62, 0.78, p.x * 0.72 - p.y * 0.3);
  float causticMask = 0.26 + 0.58 * rightField + 0.4 * orbField;

  col += vec3(0.1, 0.68, 0.55) * ca * 0.44 * causticMask;
  col += vec3(0.5, 0.9, 0.8) * pow(ca, 1.7) * 0.12 * causticMask;
  col += vec3(0.03, 0.09, 0.075) * smoothstep(0.34, 0.72, swell) * (0.45 + 0.55 * rightField);
  col += vec3(0.12, 0.56, 0.45) * ca * pointerGlow * 0.38;
  col += vec3(0.04, 0.13, 0.105) * pointerGlow * 0.5;

  // Soft jade-emerald bloom under the orb, with a contour shadow so the DOM orb reads clearly.
  col += vec3(0.09, 0.48, 0.38) * orbField * 0.38;
  float ao = smoothstep(u_orbR * 0.82, u_orbR * 1.55, od);
  col *= mix(0.56, 1.0, 0.34 + 0.66 * ao);

  // Ripple highlights.
  vec3 aqua = vec3(0.32, 0.95, 0.8);
  col += aqua * ringGlow * 0.5;
  col += vec3(0.72, 1.0, 0.94) * ringCore * 0.32;

  // Slow light shafts descending from the upper right, with a touch of amber warmth.
  float ray = sin((p.x * 1.05 - p.y * 0.72) * 5.2 + sin(t * 0.35 + p.y * 2.0) * 0.6);
  ray = smoothstep(0.7, 1.0, ray * 0.5 + 0.5);
  ray *= smoothstep(-0.2, 1.0, p.y * 0.7 + 0.25) * (1.0 - smoothstep(0.35, 1.2, abs(p.x - 0.85) * 0.75));
  col += vec3(0.22, 0.48, 0.38) * ray * 0.075;

  // Vignette, gentle tone map, film grain.
  float vig = smoothstep(1.95, 0.55, length(p * vec2(0.72, 1.0)));
  col *= mix(0.66, 1.0, vig);
  col += (hash(gl_FragCoord.xy + fract(t) * 37.0) - 0.5) * 0.013;
  col = max(col, vec3(0.0));
  col = col / (1.0 + col * 0.2);

  gl_FragColor = vec4(col, 1.0);
}
`

class WaterScene {
  constructor(canvas, hero, orb) {
    this.canvas = canvas
    this.hero = hero
    this.orb = orb
    this.gl = null
    this.program = null
    this.uniforms = {}
    this.ok = false
    this.raf = 0
    this.running = false
    this.inView = true
    this.pageVisible = !document.hidden
    this.active = true
    this.paused = !motionOn
    this.last = 0
    this.time = 0
    this.ripples = []
    this.nextAmbient = 0
    this.orbP = { x: 0.55, y: 0, r: 0.4 }
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0, power: 0, idle: 10, has: false }
    this.uniformData = new Float32Array(32)
    this.resizeQueued = false
    this.init()
  }

  init() {
    if (!this.canvas || !this.hero) return
    try {
      const attrs = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }
      const gl = this.canvas.getContext('webgl', attrs) || this.canvas.getContext('experimental-webgl', attrs)
      if (!gl) throw new Error('WebGL unavailable')
      this.gl = gl
      const vs = this.compile(gl.VERTEX_SHADER, VERTEX_SHADER)
      const fs = this.compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
      const program = gl.createProgram()
      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'Could not link water shader')
      }
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      this.program = program
      gl.useProgram(program)

      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const aPos = gl.getAttribLocation(program, 'a_pos')
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

      this.uniforms = {
        time: gl.getUniformLocation(program, 'u_time'),
        res: gl.getUniformLocation(program, 'u_res'),
        orb: gl.getUniformLocation(program, 'u_orb'),
        orbR: gl.getUniformLocation(program, 'u_orbR'),
        pointer: gl.getUniformLocation(program, 'u_pointer'),
        pointerPower: gl.getUniformLocation(program, 'u_pointerPower'),
        ripples: gl.getUniformLocation(program, 'u_ripples[0]'),
      }
      this.ok = true
      this.canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault()
        this.fallback()
      })

      this.hero.classList.remove('no-webgl')
      this.resize()
      if ('ResizeObserver' in window) {
        this.resizeObserver = new ResizeObserver(() => this.queueResize())
        this.resizeObserver.observe(this.hero)
      }
      window.addEventListener('resize', () => this.queueResize(), { passive: true })
      window.addEventListener('pointermove', (event) => this.onPointerMove(event), { passive: true })
      window.addEventListener(
        'pointerdown',
        (event) => {
          if (this.onPointerMove(event)) this.pointer.idle = -0.25
        },
        { passive: true },
      )
      window.addEventListener('pointerout', (event) => { if (!event.relatedTarget) this.pointer.idle = 10 }, { passive: true })
      window.addEventListener('blur', () => { this.pointer.idle = 10 })
      if (window.ResizeObserver && this.orb) {
        this.orbObserver = new ResizeObserver(() => this.queueResize())
        this.orbObserver.observe(this.orb)
      }

      if ('IntersectionObserver' in window) {
        this.intersection = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) this.setInView(entry.isIntersecting)
          },
          { threshold: 0.02 },
        )
        this.intersection.observe(this.hero)
      }
      document.addEventListener('visibilitychange', () => this.setPageVisible(!document.hidden))

      this.nextAmbient = performance.now() + 1100
      this.render()
      if (!this.paused) this.start()
    } catch (error) {
      console.warn('[AtlasGit] Water shader fallback:', error && error.message ? error.message : error)
      this.fallback()
    }
  }

  compile(type, source) {
    const gl = this.gl
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader)
      gl.deleteShader(shader)
      throw new Error(log || 'Shader compile failed')
    }
    return shader
  }

  fallback() {
    this.ok = false
    this.stop()
    if (this.hero) this.hero.classList.add('no-webgl')
  }

  queueResize() {
    if (this.resizeQueued) return
    this.resizeQueued = true
    requestAnimationFrame(() => {
      this.resizeQueued = false
      this.resize()
    })
  }

  resize() {
    if (!this.ok) return
    const rect = this.hero.getBoundingClientRect()
    const cw = Math.max(1, Math.round(rect.width))
    const ch = Math.max(1, Math.round(rect.height))
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
    const w = Math.max(2, Math.round(cw * dpr))
    const h = Math.max(2, Math.round(ch * dpr))
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
    }
    const gl = this.gl
    gl.viewport(0, 0, w, h)

    // Orb centre in the shader's aspect-corrected coordinate space.
    if (this.orb) {
      const o = this.orb.getBoundingClientRect()
      const canvasRect = this.canvas.getBoundingClientRect()
      const sx = canvasRect.width > 0 ? w / canvasRect.width : 1
      const sy = canvasRect.height > 0 ? h / canvasRect.height : 1
      const cx = (o.left + o.width / 2 - canvasRect.left) * sx
      const cy = (o.top + o.height / 2 - canvasRect.top) * sy
      const minDim = Math.min(w, h)
      this.orbP = {
        x: (2 * cx - w) / minDim,
        y: (h - 2 * cy) / minDim,
        r: ((o.width / 2) * sx) / minDim,
      }
    }
    this.render()
  }

  syncActivity() {
    const active = this.inView && this.pageVisible
    this.active = active
    if (active) {
      this.nextAmbient = Math.max(this.nextAmbient, performance.now() + 700)
      if (!this.paused) this.start()
    } else {
      this.stop()
    }
  }

  setInView(inView) {
    this.inView = inView
    if (!inView) {
      this.pointer.power = 0
      this.pointer.idle = 10
    }
    this.syncActivity()
  }

  onPointerMove(event) {
    if (!this.ok || this.paused || !this.inView) return false
    const rect = this.hero.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return false
    const minDim = Math.max(1, Math.min(rect.width, rect.height))
    const nx = (2 * x - rect.width) / minDim
    const ny = (rect.height - 2 * y) / minDim
    const pointer = this.pointer
    if (!pointer.has) {
      pointer.has = true
      pointer.x = nx
      pointer.y = ny
    }
    pointer.tx = nx
    pointer.ty = ny
    pointer.idle = 0
    return true
  }

  setPageVisible(visible) {
    this.pageVisible = visible
    this.syncActivity()
  }

  setPaused(paused) {
    this.paused = paused
    if (paused) {
      this.pointer.power = 0
      this.pointer.idle = 10
      this.stop()
      this.render()
    } else {
      this.nextAmbient = performance.now() + 1500
      this.last = performance.now()
      this.start()
    }
  }

  start() {
    if (!this.ok || this.running || this.paused || !this.active || document.hidden) return
    this.running = true
    this.last = performance.now()
    const tick = (now) => {
      if (!this.running) return
      const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000))
      this.last = now
      this.time += dt
      const pointer = this.pointer
      pointer.idle += dt
      const desired = pointer.idle < 0.55 ? 1 : pointer.idle < 3.4 ? 0.34 : 0
      const ease = 1 - Math.exp(-dt * 7)
      pointer.x += (pointer.tx - pointer.x) * ease
      pointer.y += (pointer.ty - pointer.y) * ease
      pointer.power += (desired - pointer.power) * Math.min(1, dt * 5)
      this.updateRipples(dt)
      if (this.time > 0 && now >= this.nextAmbient) {
        this.addRipple({ ...this.orbP, startR: this.orbP.r + 0.015, strength: 0.72, speed: 0.6, life: 4.4 })
        this.nextAmbient = now + 6200 + Math.random() * 2200
      }
      this.render()
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  stop() {
    this.running = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  addRipple({ x, y, r, startR, strength = 1.2, speed = 0.62, life = 4.2 }) {
    const base = Number.isFinite(startR) ? startR : (Number.isFinite(r) ? r : 0.08)
    if (this.ripples.length >= 8) this.ripples.shift()
    this.ripples.push({
      x: Number.isFinite(x) ? x : this.orbP.x,
      y: Number.isFinite(y) ? y : this.orbP.y,
      startR: base + 0.015,
      radius: base + 0.015,
      strength,
      speed,
      life,
      age: 0,
      amp: 0,
    })
  }

  triggerOrbRipple(strength = 1.25) {
    if (!this.ok || this.paused) return
    this.addRipple({
      x: this.orbP.x,
      y: this.orbP.y,
      startR: this.orbP.r + 0.02,
      strength,
      speed: 0.6,
      life: 4.4,
    })
  }

  updateRipples(dt) {
    if (!this.ripples.length) return
    for (const ripple of this.ripples) {
      ripple.age += dt
      ripple.radius = ripple.startR + ripple.age * ripple.speed
      const t = ripple.age / ripple.life
      const fadeIn = Math.min(1, ripple.age / 0.09)
      const fadeOut = Math.pow(Math.max(0, 1 - t), 1.12)
      ripple.amp = ripple.strength * fadeIn * fadeOut
    }
    this.ripples = this.ripples.filter((ripple) => ripple.age < ripple.life)
  }

  render() {
    if (!this.ok) return
    const gl = this.gl
    gl.useProgram(this.program)
    gl.uniform1f(this.uniforms.time, this.time)
    gl.uniform2f(this.uniforms.res, this.canvas.width, this.canvas.height)
    gl.uniform2f(this.uniforms.orb, this.orbP.x, this.orbP.y)
    gl.uniform1f(this.uniforms.orbR, this.orbP.r)
    gl.uniform2f(this.uniforms.pointer, this.pointer.x, this.pointer.y)
    gl.uniform1f(this.uniforms.pointerPower, this.pointer.power)
    this.uniformData.fill(0)
    for (let i = 0; i < this.ripples.length && i < 8; i++) {
      const ripple = this.ripples[i]
      this.uniformData[i * 4] = ripple.x
      this.uniformData[i * 4 + 1] = ripple.y
      this.uniformData[i * 4 + 2] = ripple.radius
      this.uniformData[i * 4 + 3] = ripple.amp
    }
    gl.uniform4fv(this.uniforms.ripples, this.uniformData)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}

// ---------------------------------------------------------------------------
// Ripples around the orb + hero clicks
// ---------------------------------------------------------------------------
const hero = document.querySelector('[data-hero]')
const waterCanvas = document.querySelector('[data-water-canvas]')
const orb = document.querySelector('[data-ripple-orb]')
const orbCluster = document.querySelector('[data-orb-cluster]')
let water = null
let orbRippleTimer = 0

if (hero && waterCanvas) {
  water = new WaterScene(waterCanvas, hero, orb)
}

function fireOrbRipple(strength = 1.2) {
  if (!motionOn) return
  if (water) water.triggerOrbRipple(strength)
  if (orbCluster) {
    orbCluster.classList.remove('is-rippling')
    // Force a reflow so the wave animation can restart on rapid clicks.
    void orbCluster.offsetWidth
    orbCluster.classList.add('is-rippling')
    clearTimeout(orbRippleTimer)
    orbRippleTimer = window.setTimeout(() => orbCluster.classList.remove('is-rippling'), 2400)
  }
}

if (hero) {
  hero.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    const interactive = target.closest('a, button, input, select, textarea, summary, [role="tab"]')
    if (interactive && !interactive.matches('[data-ripple-orb]')) return
    fireOrbRipple(interactive ? 1.3 : 1.1)
  })
  // A gentle opening ripple once the scene has settled.
  if (motionOn) window.setTimeout(() => fireOrbRipple(1.05), 1100)
}

// ---------------------------------------------------------------------------
// Site-wide ambient current (WebGL)
// A fixed, cursor-reactive field of jade currents, amber undertones and contour lines
// behind every page. The canvas never receives pointer events; the flow simply
// bends around the cursor, leaves a fading wake and ripples outward on press.
// ---------------------------------------------------------------------------
const AMBIENT_FRAGMENT_SHADER = `
precision highp float;

uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_pointer;
uniform float u_pointerPower;
uniform vec4 u_trail[16];
uniform vec4 u_ripples[6];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(13.7, 7.1);
    a *= 0.5;
  }
  return v;
}

void main() {
  float mn = min(u_res.x, u_res.y);
  vec2 p = (gl_FragCoord.xy * 2.0 - u_res) / mn;
  float t = u_time;
  float ft = t * 0.036;

  // Energy from the pointer, its fading wake and press ripples.
  vec2 warp = vec2(0.0);
  float light = 0.0;
  float rippleGlow = 0.0;
  float rippleFront = 0.0;

  vec2 pd = p - u_pointer;
  float pglow = exp(-dot(pd, pd) * 4.5) * u_pointerPower;
  warp += vec2(-pd.y, pd.x) * pglow * 0.55;
  warp -= pd * pglow * 0.24;
  light += pglow;

  for (int i = 0; i < 16; i++) {
    vec4 tr = u_trail[i];
    if (tr.z > 0.001) {
      vec2 dv = p - tr.xy;
      float g = exp(-dot(dv, dv) * 14.0) * tr.z;
      warp += vec2(-dv.y, dv.x) * g * 1.3;
      warp -= dv * g * 0.34;
      light += g * 0.9;
    }
  }

  for (int i = 0; i < 6; i++) {
    vec4 rp = u_ripples[i];
    if (rp.w > 0.001) {
      vec2 dv = p - rp.xy;
      float d = length(dv) + 0.0001;
      vec2 dir = dv / d;
      float x = d - rp.z;
      float front = exp(-x * x * 120.0);
      float train = sin(x * 24.0) * exp(-abs(x) * 4.0);
      warp += dir * (front + train * 0.55) * rp.w * 0.16;
      rippleFront += front * rp.w;
      rippleGlow += max(front + train, 0.0) * rp.w * 0.5;
    }
  }
  light = min(light, 1.2);
  rippleGlow = min(rippleGlow, 1.2);

  // Layered domain warp: slow, ink-like currents rather than looping noise.
  vec2 q = p * 0.72;
  vec2 w1 = vec2(
    fbm(q + vec2(ft, -ft * 0.6) + 1.7),
    fbm(q + vec2(-ft * 0.7, ft * 0.8) + vec2(5.2, 1.3))
  );
  vec2 w2 = vec2(
    fbm(q * 1.4 + w1 * 1.1 + vec2(ft * 0.8, ft * 0.4) + 3.1),
    fbm(q * 1.4 + w1 * 1.1 - vec2(ft * 0.5, ft * 0.7) + 8.4)
  );
  vec2 flow = q + (w1 - 0.5) * 0.95 + (w2 - 0.5) * 0.28 + warp * 0.8;

  float base = fbm(flow * 1.15 + vec2(ft * 1.2, -ft * 0.7));
  float detail = fbm(flow * 2.5 - vec2(ft * 0.9, ft * 0.6) + 3.3);
  float field = base + (detail - 0.5) * 0.22;
  float depth = smoothstep(0.28, 0.74, field);

  // Bathymetric contour lines, a thin luminous crest and wide silk veils.
  float inkA = smoothstep(0.05, 0.0, abs(fract(field * 10.0 + 0.15) - 0.5));
  float inkB = smoothstep(0.045, 0.0, abs(fract(field * 30.0 + detail * 0.8) - 0.5));
  inkB *= 0.25 + 0.75 * smoothstep(0.42, 0.68, field);
  float phase = field * 17.0 + detail * 1.6 + sin(flow.x * 1.2 + flow.y * 0.9 + ft * 1.8) * 0.9;
  float wave = 0.5 + 0.5 * sin(phase);
  float silk = smoothstep(0.35, 0.95, wave);
  float crest = pow(wave, 14.0);

  vec3 aqua = vec3(0.22, 0.92, 0.74);
  vec3 cyan = vec3(0.18, 0.72, 0.58);
  vec3 blue = vec3(0.26, 0.6, 0.52);
  vec3 violet = vec3(0.92, 0.62, 0.34);
  vec3 amber = vec3(1.0, 0.72, 0.38);

  vec3 inkCol = mix(cyan, aqua, smoothstep(0.25, 0.8, detail));
  inkCol = mix(inkCol, violet, smoothstep(0.58, 0.82, base) * 0.6);
  float warm = smoothstep(0.58, 0.72, noise(flow * 0.8 + 7.0));
  inkCol = mix(inkCol, amber, warm * 0.7);

  vec3 veilCol = mix(blue, aqua, smoothstep(0.35, 0.75, detail));
  veilCol = mix(veilCol, violet, smoothstep(0.55, 0.85, w2.x) * 0.55);

  // Deep base gradient with two quiet colour wells.
  vec2 uv = gl_FragCoord.xy / u_res;
  vec3 col = mix(vec3(0.024, 0.058, 0.048), vec3(0.045, 0.1, 0.082), smoothstep(0.0, 1.0, uv.y));
  col += vec3(0.03, 0.09, 0.07) * exp(-length(p - vec2(0.55, 0.05)) * 0.9) * 0.55;
  col += vec3(0.11, 0.075, 0.035) * exp(-length(p - vec2(-0.8, -0.25)) * 0.9) * 0.45;

  // Idle current: kept quiet enough for long-form reading.
  col += veilCol * depth * 0.095;
  col += veilCol * silk * (0.05 + 0.07 * depth);
  col += inkCol * crest * (0.11 + 0.075 * depth);
  col += inkCol * inkA * (0.13 + 0.13 * depth);
  col += inkCol * inkB * 0.048;

  // Interaction: the current blooms around the pointer and its wake.
  col += veilCol * silk * light * 0.16;
  col += inkCol * light * (0.085 + inkA * 0.34 + crest * 0.3 + inkB * 0.07);
  col += vec3(0.24, 0.86, 0.7) * pow(light, 1.8) * 0.05;

  // Press ripples brighten the contours as they travel outward.
  col += veilCol * silk * rippleGlow * 0.17;
  col += inkCol * rippleGlow * (0.11 + inkA * 0.36 + crest * 0.22);
  col += vec3(0.56, 0.96, 0.84) * rippleFront * 0.12;

  // Suspended plankton motes; they glint brighter near the cursor.
  float nearGlow = min(light + u_pointerPower * exp(-dot(pd, pd) * 1.6), 1.2);
  for (int layer = 0; layer < 2; layer++) {
    float scale = layer == 0 ? 7.0 : 13.0;
    vec2 gp = p * scale + vec2(ft * (layer == 0 ? 3.0 : -4.0), ft * (layer == 0 ? 1.5 : 2.5));
    vec2 cell = floor(gp);
    vec2 f = fract(gp) - 0.5;
    float h = hash(cell + float(layer) * 19.0);
    if (h > 0.72) {
      vec2 off = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.55;
      float d = length(f - off);
      float tw = 0.55 + 0.45 * sin(t * (0.7 + h * 1.5) + h * 60.0);
      float mote = smoothstep(0.055, 0.0, d) * tw;
      vec3 mc = mix(vec3(0.48, 0.85, 0.72), amber, step(0.92, h));
      col += mc * mote * (0.13 + nearGlow * 0.38) * (layer == 0 ? 1.0 : 0.65);
    }
  }

  // Vignette, gentle tone map and fine grain to prevent gradient banding.
  float vig = smoothstep(1.85, 0.45, length(p * vec2(0.62, 0.85)));
  col *= mix(0.62, 1.0, vig);
  col += (hash(gl_FragCoord.xy + fract(t) * 31.0) - 0.5) * 0.008;
  col = max(col, vec3(0.0));
  col = col / (1.0 + col * 0.35);

  gl_FragColor = vec4(col, 1.0);
}
`

class AmbientScene {
  constructor(stage, canvas) {
    this.stage = stage
    this.canvas = canvas
    this.gl = null
    this.program = null
    this.uniforms = {}
    this.ok = false
    this.raf = 0
    this.running = false
    this.paused = !motionOn
    this.last = 0
    this.time = 0
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0, power: 0, idle: 10, has: false }
    this.trail = []
    this.ripples = []
    this.trailData = new Float32Array(16 * 4)
    this.rippleData = new Float32Array(6 * 4)
    this.lastSpawn = { x: 0, y: 0, t: 0, has: false }
    this.resizeQueued = false
    this.init()
  }

  init() {
    if (!this.stage || !this.canvas) return
    try {
      const attrs = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: true }
      const gl = this.canvas.getContext('webgl', attrs) || this.canvas.getContext('experimental-webgl', attrs)
      if (!gl) throw new Error('WebGL unavailable')
      this.gl = gl
      const vs = this.compile(gl.VERTEX_SHADER, VERTEX_SHADER)
      const fs = this.compile(gl.FRAGMENT_SHADER, AMBIENT_FRAGMENT_SHADER)
      const program = gl.createProgram()
      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'Could not link ambient shader')
      }
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      this.program = program
      gl.useProgram(program)

      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const aPos = gl.getAttribLocation(program, 'a_pos')
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

      this.uniforms = {
        time: gl.getUniformLocation(program, 'u_time'),
        res: gl.getUniformLocation(program, 'u_res'),
        pointer: gl.getUniformLocation(program, 'u_pointer'),
        power: gl.getUniformLocation(program, 'u_pointerPower'),
        trail: gl.getUniformLocation(program, 'u_trail[0]'),
        ripples: gl.getUniformLocation(program, 'u_ripples[0]'),
      }
      this.ok = true
      this.stage.classList.remove('no-webgl')
      this.canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault()
        this.fallback()
      })

      window.addEventListener('pointermove', (event) => this.onPointerMove(event), { passive: true })
      window.addEventListener('pointerdown', (event) => this.onPointerDown(event), { passive: true })
      window.addEventListener('pointerout', (event) => { if (!event.relatedTarget) this.releasePointer() }, { passive: true })
      window.addEventListener('blur', () => this.releasePointer())
      window.addEventListener('resize', () => this.queueResize(), { passive: true })
      document.addEventListener('visibilitychange', () => this.onVisibility())

      this.resize()
      this.stage.dataset.ambientState = this.paused ? 'paused' : 'running'
      if (!this.paused) this.start()
    } catch (error) {
      console.warn('[AtlasGit] Ambient shader fallback:', error && error.message ? error.message : error)
      this.fallback()
    }
  }

  compile(type, source) {
    const gl = this.gl
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader)
      gl.deleteShader(shader)
      throw new Error(log || 'Ambient shader compile failed')
    }
    return shader
  }

  fallback() {
    this.ok = false
    this.stop()
    if (this.stage) {
      this.stage.classList.add('no-webgl')
      this.stage.dataset.ambientState = 'fallback'
    }
  }

  toScene(clientX, clientY) {
    const w = Math.max(1, window.innerWidth || 1)
    const h = Math.max(1, window.innerHeight || 1)
    const min = Math.min(w, h)
    return { x: (2 * clientX - w) / min, y: (h - 2 * clientY) / min }
  }

  queueResize() {
    if (this.resizeQueued) return
    this.resizeQueued = true
    requestAnimationFrame(() => {
      this.resizeQueued = false
      this.resize()
    })
  }

  resize() {
    if (!this.ok) return
    const w = Math.max(1, window.innerWidth || 1)
    const h = Math.max(1, window.innerHeight || 1)
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
    const density = w < 720 ? 0.85 : 0.72
    const budget = Math.sqrt(1250000 / (w * h))
    const scale = Math.min(dpr * density, budget)
    const cw = Math.max(2, Math.round(w * scale))
    const ch = Math.max(2, Math.round(h * scale))
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw
      this.canvas.height = ch
    }
    this.gl.viewport(0, 0, cw, ch)
    this.render()
  }

  pushTrail(x, y, energy, life) {
    if (this.trail.length >= 16) this.trail.shift()
    this.trail.push({ x, y, age: 0, life, energy })
  }

  addRipple(x, y, strength = 1) {
    if (this.ripples.length >= 6) this.ripples.shift()
    this.ripples.push({ x, y, startR: 0.02, radius: 0.02, age: 0, life: 2.9, speed: 0.58, strength, amp: 0 })
  }

  onPointerMove(event) {
    if (!this.ok || this.paused) return
    const pos = this.toScene(event.clientX, event.clientY)
    const pointer = this.pointer
    if (!pointer.has) {
      pointer.has = true
      pointer.x = pos.x
      pointer.y = pos.y
    }
    pointer.tx = pos.x
    pointer.ty = pos.y
    pointer.idle = 0

    const now = performance.now()
    const last = this.lastSpawn
    if (!last.has) {
      last.x = event.clientX
      last.y = event.clientY
      last.t = now
      last.has = true
      return
    }
    const dist = Math.hypot(event.clientX - last.x, event.clientY - last.y)
    const elapsed = Math.max(8, now - last.t)
    if (dist < 1.5 || (dist < 14 && elapsed < 80)) return
    const speed = Math.min(2.4, dist / elapsed)
    this.pushTrail(pos.x, pos.y, Math.min(0.72, 0.44 + speed * 0.14 + dist / 130), 1.55)
    last.x = event.clientX
    last.y = event.clientY
    last.t = now
  }

  onPointerDown(event) {
    if (!this.ok || this.paused) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const pos = this.toScene(event.clientX, event.clientY)
    const pointer = this.pointer
    if (!pointer.has) {
      pointer.has = true
      pointer.x = pos.x
      pointer.y = pos.y
    }
    pointer.tx = pos.x
    pointer.ty = pos.y
    pointer.idle = 0
    this.pushTrail(pos.x, pos.y, 0.68, 0.95)
    this.addRipple(pos.x, pos.y, event.pointerType === 'touch' ? 0.82 : 1)
  }

  releasePointer() {
    this.pointer.idle = 10
    this.lastSpawn.has = false
  }

  onVisibility() {
    if (document.hidden) {
      this.stop()
    } else if (!this.paused) {
      this.last = performance.now()
      this.start()
    }
  }

  start() {
    if (!this.ok || this.running || this.paused || document.hidden) return
    this.running = true
    this.last = performance.now()
    const tick = (now) => {
      if (!this.running) return
      const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000))
      this.last = now
      this.time += dt
      this.update(dt)
      this.render()
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  stop() {
    this.running = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  update(dt) {
    const pointer = this.pointer
    pointer.idle += dt
    const desired = pointer.has && pointer.idle < 0.4 ? 1 : pointer.has && pointer.idle < 2.8 ? 0.46 : 0
    const ease = 1 - Math.exp(-dt * 9)
    pointer.x += (pointer.tx - pointer.x) * ease
    pointer.y += (pointer.ty - pointer.y) * ease
    pointer.power += (desired - pointer.power) * Math.min(1, dt * 4.8)

    if (this.trail.length) {
      for (const point of this.trail) point.age += dt
      this.trail = this.trail.filter((point) => point.age < point.life)
    }
    if (this.ripples.length) {
      for (const ripple of this.ripples) {
        ripple.age += dt
        ripple.radius = ripple.startR + ripple.age * ripple.speed
        const progress = ripple.age / ripple.life
        const fadeIn = Math.min(1, ripple.age / 0.07)
        const fadeOut = Math.pow(Math.max(0, 1 - progress), 1.25)
        ripple.amp = ripple.strength * fadeIn * fadeOut
      }
      this.ripples = this.ripples.filter((ripple) => ripple.age < ripple.life)
    }
  }

  render() {
    if (!this.ok) return
    const gl = this.gl
    const pointer = this.pointer
    gl.useProgram(this.program)
    gl.uniform1f(this.uniforms.time, this.time)
    gl.uniform2f(this.uniforms.res, this.canvas.width, this.canvas.height)
    gl.uniform2f(this.uniforms.pointer, pointer.has ? pointer.x : 0, pointer.has ? pointer.y : 0)
    gl.uniform1f(this.uniforms.power, pointer.power)

    this.trailData.fill(0)
    for (let i = 0; i < this.trail.length && i < 16; i++) {
      const point = this.trail[i]
      const progress = Math.min(1, point.age / point.life)
      const envelope = Math.pow(1 - progress, 1.5) * Math.min(1, 0.4 + point.age / 0.05)
      this.trailData[i * 4] = point.x
      this.trailData[i * 4 + 1] = point.y
      this.trailData[i * 4 + 2] = point.energy * envelope
      this.trailData[i * 4 + 3] = progress
    }
    gl.uniform4fv(this.uniforms.trail, this.trailData)

    this.rippleData.fill(0)
    for (let i = 0; i < this.ripples.length && i < 6; i++) {
      const ripple = this.ripples[i]
      this.rippleData[i * 4] = ripple.x
      this.rippleData[i * 4 + 1] = ripple.y
      this.rippleData[i * 4 + 2] = ripple.radius
      this.rippleData[i * 4 + 3] = ripple.amp
    }
    gl.uniform4fv(this.uniforms.ripples, this.rippleData)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  setPaused(paused) {
    this.paused = paused
    if (paused) {
      this.stop()
      this.releasePointer()
      this.pointer.power = 0
      this.trail = []
      this.ripples = []
      this.render()
      if (this.ok) this.stage.dataset.ambientState = 'paused'
    } else if (this.ok) {
      this.last = performance.now()
      this.stage.dataset.ambientState = 'running'
      this.start()
    }
  }

  nudge(strength = 0.72) {
    if (!this.ok || this.paused) return
    this.pushTrail(0, 0.05, 0.58, 1.05)
    this.addRipple(0, 0.05, strength)
  }
}

const ambientStage = document.querySelector('[data-ambient]')
const ambientCanvas = document.querySelector('[data-ambient-canvas]')
let ambient = null
if (ambientStage && ambientCanvas) ambient = new AmbientScene(ambientStage, ambientCanvas)

// ---------------------------------------------------------------------------
// Motion preference
// ---------------------------------------------------------------------------
const motionButtons = [...document.querySelectorAll('[data-motion-toggle]')]

function applyMotionUI() {
  if (motionOn) doc.removeAttribute('data-motion')
  else doc.dataset.motion = 'off'
  for (const button of motionButtons) {
    const label = button.querySelector('[data-motion-label]')
    const text = motionOn ? 'Pause motion' : 'Play motion'
    if (label) label.textContent = text
    else button.textContent = text
    button.setAttribute('aria-pressed', String(!motionOn))
    button.setAttribute('aria-label', motionOn ? 'Pause background motion' : 'Play background motion')
  }
  if (water) water.setPaused(!motionOn)
  if (ambient) ambient.setPaused(!motionOn)
}

for (const button of motionButtons) {
  button.addEventListener('click', () => {
    motionOn = !motionOn
    writeStored('atlasgit-motion', motionOn ? 'on' : 'off')
    applyMotionUI()
    if (motionOn) {
      fireOrbRipple(1.15)
      ambient?.nudge(0.68)
    }
  })
}
applyMotionUI()

reduceQuery.addEventListener?.('change', (event) => {
  if (readStored('atlasgit-motion')) return
  motionOn = !event.matches
  applyMotionUI()
})

// ---------------------------------------------------------------------------
// Announcement + header menus
// ---------------------------------------------------------------------------
const announcement = document.getElementById('announcement')
const announcementClose = document.querySelector('[data-announcement-close]')
announcementClose?.addEventListener('click', () => {
  doc.classList.add('announcement-dismissed')
  writeStored('atlasgit-announcement-dismissed', 'off')
  if (announcement) announcement.setAttribute('aria-hidden', 'true')
})

const siteHeader = document.getElementById('site-header')
const syncHeader = () => siteHeader?.classList.toggle('is-scrolled', window.scrollY > 8)
syncHeader()
window.addEventListener('scroll', syncHeader, { passive: true })

const downloadMenu = document.querySelector('[data-download-menu]')
const downloadToggle = downloadMenu?.querySelector('[data-download-toggle]')
const downloadPanel = downloadMenu?.querySelector('[data-download-menu-panel]')
function setDownloadMenu(open) {
  if (!downloadToggle || !downloadPanel) return
  downloadToggle.setAttribute('aria-expanded', String(open))
  downloadPanel.hidden = !open
}
downloadToggle?.addEventListener('click', (event) => {
  event.stopPropagation()
  const next = downloadToggle.getAttribute('aria-expanded') !== 'true'
  setDownloadMenu(next)
  if (next) setMobileNav(false)
})
document.addEventListener('click', (event) => {
  if (!downloadMenu) return
  if (downloadToggle?.getAttribute('aria-expanded') === 'true' && !downloadMenu.contains(event.target)) setDownloadMenu(false)
})

const navToggle = document.querySelector('.nav-toggle')
const mobileNav = document.getElementById('mobile-nav')
function setMobileNav(open) {
  if (!navToggle || !mobileNav) return
  navToggle.setAttribute('aria-expanded', String(open))
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  mobileNav.hidden = !open
  if (open) setDownloadMenu(false)
}
navToggle?.addEventListener('click', () => {
  setMobileNav(navToggle.getAttribute('aria-expanded') !== 'true')
})
mobileNav?.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a')) setMobileNav(false)
})
window.addEventListener('resize', () => {
  if (window.innerWidth > 1120) setMobileNav(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  if (downloadToggle?.getAttribute('aria-expanded') === 'true') {
    setDownloadMenu(false)
    downloadToggle.focus()
  }
  if (navToggle?.getAttribute('aria-expanded') === 'true') {
    setMobileNav(false)
    navToggle.focus()
  }
})

// ---------------------------------------------------------------------------
// Reveal on scroll
// ---------------------------------------------------------------------------
const revealEls = [...document.querySelectorAll('.reveal')]
if ('IntersectionObserver' in window && revealEls.length) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in')
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
  )
  for (const el of revealEls) revealObserver.observe(el)
} else {
  for (const el of revealEls) el.classList.add('in')
}

// ---------------------------------------------------------------------------
// Accessible tabs (showcase + Atlas AI preview)
// ---------------------------------------------------------------------------
for (const root of document.querySelectorAll('[data-tabs]')) {
  const tabs = [...root.querySelectorAll('[role="tab"]')]
  const panels = [...root.querySelectorAll('[role="tabpanel"]')]
  if (!tabs.length) continue
  const activate = (tab, moveFocus = false) => {
    for (const t of tabs) {
      const on = t === tab
      t.setAttribute('aria-selected', String(on))
      t.tabIndex = on ? 0 : -1
    }
    for (const panel of panels) {
      panel.hidden = panel.id !== tab.getAttribute('aria-controls')
    }
    if (moveFocus) tab.focus()
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab))
    tab.addEventListener('keydown', (event) => {
      let next = null
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = tabs.length - 1
      if (next === null) return
      event.preventDefault()
      activate(tabs[next], true)
    })
  })
}

// ---------------------------------------------------------------------------
// AI "Do it" plan preview
// ---------------------------------------------------------------------------
for (const runButton of document.querySelectorAll('[data-demo-run]')) {
  runButton.addEventListener('click', () => {
    const panel = runButton.closest('[data-tab-panel]') || document
    for (const step of panel.querySelectorAll('[data-plan-steps] li')) {
      step.classList.add('is-done')
      const kind = step.querySelector('.plan-kind')
      if (kind) kind.textContent = 'done'
    }
    runButton.textContent = 'Approved & run ✓'
    runButton.disabled = true
    const prompt = panel.querySelector('.doit-prompt p')
    if (prompt) prompt.insertAdjacentHTML('afterend', '<p class="doit-done-note" style="margin:0.45rem 0 0;color:var(--green);font-size:0.75rem">Preview complete — in the app these steps run through real Git.</p>')
  })
}

// ---------------------------------------------------------------------------
// Interactive Tide Lab (three-way conflict studio simulation)
// ---------------------------------------------------------------------------
const TIDE_INITIAL = [
  { text: 'export const chart = {', cls: '' },
  { text: '<<<<<<< Current (main)', cls: 'is-conflict' },
  { text: '  lanes: 4,', cls: 'is-conflict' },
  { text: '  smoothing: 0.35,', cls: 'is-conflict' },
  { text: '  tideRipples: true,', cls: 'is-conflict' },
  { text: '=======', cls: 'is-conflict is-base' },
  { text: '  lanes: 5,', cls: 'is-conflict' },
  { text: '  smoothing: 0.2,', cls: 'is-conflict' },
  { text: '  showTags: true,', cls: 'is-conflict' },
  { text: '>>>>>>> Incoming (feature/tide-chart)', cls: 'is-conflict is-end' },
  { text: '};', cls: '' },
]
const TIDE_CHOICES = {
  current: {
    lines: ['export const chart = {', '  lanes: 4,', '  smoothing: 0.35,', '  tideRipples: true,', '};'],
    hint: 'Resolved with Current (main). Output keeps 4 lanes, smoothing 0.35 and tideRipples.',
    badge: 'resolved with Current',
    status: '1 conflict · resolved locally',
  },
  base: {
    lines: ['export const chart = {', '  lanes: 4,', '  smoothing: 0.2,', '};'],
    hint: 'Resolved with Base. Both branches’ new options are discarded for this block.',
    badge: 'resolved with Base',
    status: '1 conflict · resolved locally',
  },
  incoming: {
    lines: ['export const chart = {', '  lanes: 5,', '  smoothing: 0.2,', '  showTags: true,', '};'],
    hint: 'Resolved with Incoming (feature/tide-chart). Output takes 5 lanes, showTags and base smoothing.',
    badge: 'resolved with Incoming',
    status: '1 conflict · resolved locally',
  },
  both: {
    lines: ['export const chart = {', '  lanes: 5,', '  smoothing: 0.35,', '  tideRipples: true,', '  showTags: true,', '};'],
    hint: 'Kept both sides: 5 lanes from Incoming, smoothing 0.35 and tideRipples from Current, plus showTags.',
    badge: 'resolved · kept both',
    status: '1 conflict · resolved locally',
  },
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function highlightCode(line) {
  let html = escapeHtml(line)
  html = html.replace(/\b(export|const|let|return)\b/g, '<span class="tok-k">$1</span>')
  html = html.replace(/^(\s*)([A-Za-z_$][\w$]*)(:)/, '$1<span class="tok-p">$2</span>$3')
  html = html.replace(/(&quot;[^&]*?&quot;|'[^']*?')/g, '<span class="tok-s">$1</span>')
  html = html.replace(/(:\s*)(-?\d+(?:\.\d+)?)/g, '$1<span class="tok-n">$2</span>')
  html = html.replace(/(:\s*)(true|false|null)\b/g, '$1<span class="tok-n">$2</span>')
  return html
}

for (const lab of document.querySelectorAll('[data-conflict-lab]')) {
  const output = lab.querySelector('[data-lab-output]')
  const status = lab.querySelector('[data-lab-status]')
  const statusText = lab.querySelector('[data-lab-status-text]')
  const badge = lab.querySelector('[data-lab-conflict-badge]')
  const outputTag = lab.querySelector('[data-lab-output-tag]')
  const hint = lab.querySelector('[data-lab-hint]')
  const toast = lab.querySelector('[data-lab-toast]')
  const applyButton = lab.querySelector('[data-lab-apply]')
  const suggestButton = lab.querySelector('[data-lab-suggest]')
  const resetButton = lab.querySelector('[data-lab-reset]')
  const choiceButtons = [...lab.querySelectorAll('[data-conflict-choice]')]
  const defaultHint = hint ? hint.textContent : ''
  let currentChoice = null
  let applied = false

  const renderLines = (lines, { added = false, conflict = false } = {}) => {
    if (!output) return
    output.innerHTML = lines
      .map((line, index) => {
        const isObject = typeof line === 'object' && line !== null
        const text = isObject ? line.text : line
        const cls = isObject ? line.cls : ''
        const classes = ['code-line']
        if (conflict) classes.push('is-conflict')
        if (added) classes.push('is-added')
        if (cls) classes.push(cls)
        return `<div class="${classes.join(' ')}"><span class="ln" aria-hidden="true">${index + 1}</span><span class="code-text">${highlightCode(text)}</span></div>`
      })
      .join('')
  }

  const setStatus = (state, text) => {
    if (status) status.dataset.state = state
    if (statusText) statusText.textContent = text
  }

  const setTag = (text, variant = '') => {
    if (!outputTag) return
    outputTag.className = variant ? `tag ${variant}` : 'tag'
    outputTag.textContent = text
  }

  const flashOutput = () => {
    if (!output) return
    output.classList.remove('is-flash')
    void output.offsetWidth
    output.classList.add('is-flash')
  }

  const resetLab = () => {
    currentChoice = null
    applied = false
    for (const button of choiceButtons) {
      button.setAttribute('aria-pressed', 'false')
      button.disabled = false
    }
    renderLines(TIDE_INITIAL, { conflict: true })
    setStatus('unresolved', '1 conflict · unresolved')
    if (badge) badge.textContent = '1 conflict'
    setTag('has conflict markers')
    if (hint) hint.textContent = defaultHint
    if (applyButton) {
      applyButton.disabled = true
      applyButton.textContent = 'Save & continue merge'
    }
    if (toast) toast.hidden = true
    flashOutput()
  }

  const choose = (key, { fromSuggestion = false } = {}) => {
    if (applied) return
    const choice = TIDE_CHOICES[key]
    if (!choice) return
    currentChoice = key
    for (const button of choiceButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.conflictChoice === key))
    }
    renderLines(choice.lines, { added: true })
    setStatus('ready', choice.status)
    if (badge) badge.textContent = choice.badge
    setTag('resolved · ready to stage', 'tag--green')
    if (hint) {
      hint.textContent = fromSuggestion
        ? `Suggestion applied — ${choice.hint} Review the Output, then save and continue.`
        : choice.hint
    }
    if (applyButton) {
      applyButton.disabled = false
      applyButton.textContent = 'Save & continue merge'
    }
    if (toast) toast.hidden = true
    flashOutput()
  }

  for (const button of choiceButtons) {
    button.addEventListener('click', () => choose(button.dataset.conflictChoice))
  }
  suggestButton?.addEventListener('click', () => {
    if (applied) resetLab()
    choose('both', { fromSuggestion: true })
  })
  applyButton?.addEventListener('click', () => {
    if (!currentChoice || applied) return
    applied = true
    for (const button of choiceButtons) button.disabled = true
    applyButton.disabled = true
    applyButton.textContent = 'Merge complete ✓'
    setStatus('done', 'Merge complete · main is clean')
    if (badge) badge.textContent = 'resolved & staged'
    setTag('staged · merge committed', 'tag--green')
    if (hint) hint.textContent = 'Saved to src/chart.config.ts, staged, and the merge commit was created. Reset the lab to try another resolution.'
    if (toast) toast.hidden = false
  })
  resetButton?.addEventListener('click', resetLab)

  resetLab()
}

// ---------------------------------------------------------------------------
// Copy buttons
// ---------------------------------------------------------------------------
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to legacy copy */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

for (const button of document.querySelectorAll('[data-copy-text]')) {
  button.addEventListener('click', async () => {
    const text = button.getAttribute('data-copy-text') || ''
    if (!button.dataset.copyMarkup) button.dataset.copyMarkup = button.innerHTML
    const original = button.dataset.copyMarkup
    const ok = await copyText(text)
    button.textContent = ok ? 'Copied ✓' : 'Copy failed'
    window.setTimeout(() => {
      button.innerHTML = original
    }, 1800)
  })
}

// ---------------------------------------------------------------------------
// Gallery filters + lightbox (screenshots page)
// ---------------------------------------------------------------------------
const galleryRoot = document.querySelector('[data-gallery]')
if (galleryRoot) {
  const cards = [...galleryRoot.querySelectorAll('[data-lightbox]')]
  const filterButtons = [...document.querySelectorAll('[data-gallery-filter]')]
  const countEl = document.querySelector('[data-gallery-count]')
  const lightbox = document.getElementById('lightbox')
  const lbImage = lightbox?.querySelector('[data-lightbox-img]')
  const lbTitle = lightbox?.querySelector('[data-lightbox-title]')
  const lbCaption = lightbox?.querySelector('[data-lightbox-caption]')
  const lbCounter = lightbox?.querySelector('[data-lightbox-counter]')
  let visibleCards = [...cards]
  let currentIndex = 0

  const updateCount = () => {
    if (countEl) countEl.textContent = `Showing ${visibleCards.length} of ${cards.length} screenshots`
  }

  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      const filter = button.dataset.galleryFilter || 'all'
      for (const b of filterButtons) b.setAttribute('aria-pressed', String(b === button))
      visibleCards = []
      for (const card of cards) {
        const cats = (card.dataset.category || '').split(/\s+/)
        const show = filter === 'all' || cats.includes(filter)
        card.closest('.gallery-cell')?.toggleAttribute('hidden', !show)
        if (show) visibleCards.push(card)
      }
      updateCount()
    })
  }
  updateCount()

  const showSlide = (index) => {
    if (!visibleCards.length || !lightbox) return
    currentIndex = (index + visibleCards.length) % visibleCards.length
    const card = visibleCards[currentIndex]
    const image = card.querySelector('img')
    if (lbImage) {
      lbImage.src = card.getAttribute('href') || image?.currentSrc || image?.src || ''
      lbImage.alt = image?.alt || ''
    }
    if (lbTitle) lbTitle.textContent = card.dataset.title || image?.alt || ''
    if (lbCaption) lbCaption.textContent = card.dataset.caption || image?.alt || ''
    if (lbCounter) lbCounter.textContent = `${currentIndex + 1} / ${visibleCards.length}`
  }

  for (const card of cards) {
    card.addEventListener('click', (event) => {
      if (!lightbox || typeof lightbox.showModal !== 'function') return
      event.preventDefault()
      const index = visibleCards.indexOf(card)
      showSlide(index >= 0 ? index : 0)
      lightbox.showModal()
      doc.style.overflow = 'hidden'
    })
  }
  lightbox?.addEventListener('close', () => {
    doc.style.overflow = ''
  })
  lightbox?.querySelector('[data-lightbox-close]')?.addEventListener('click', () => lightbox.close())
  lightbox?.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => showSlide(currentIndex - 1))
  lightbox?.querySelector('[data-lightbox-next]')?.addEventListener('click', () => showSlide(currentIndex + 1))
  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) lightbox.close()
  })
  lightbox?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      showSlide(currentIndex - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      showSlide(currentIndex + 1)
    }
  })
}

// ---------------------------------------------------------------------------
// Toast notifications
// ---------------------------------------------------------------------------
const TOAST_ICONS = {
  success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 8v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1.1" fill="currentColor"/><path d="M10.3 4.6 3.4 17a2 2 0 0 0 1.8 3h13.6a2 2 0 0 0 1.8-3L13.7 4.6a2 2 0 0 0-3.4 0Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
}

function showToast({ type = 'success', title = '', message = '', duration = 6000 } = {}) {
  let region = document.querySelector('[data-toast-region]')
  if (!region) {
    region = document.createElement('div')
    region.className = 'toast-region'
    region.dataset.toastRegion = ''
    region.setAttribute('aria-live', 'polite')
    region.setAttribute('aria-atomic', 'false')
    document.body.append(region)
  }
  region.querySelectorAll('[data-toast]').forEach((existing) => existing.remove())
  const toast = document.createElement('div')
  toast.className = `toast toast--${type}`
  toast.dataset.toast = ''
  toast.dataset.toastType = type
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status')
  toast.innerHTML = `
    <span class="toast__icon" aria-hidden="true">${TOAST_ICONS[type] || TOAST_ICONS.info}</span>
    <div class="toast__body">
      <strong class="toast__title"></strong>
      <p class="toast__text"></p>
    </div>
    <button class="toast__close" type="button" aria-label="Dismiss notification">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
    </button>
    <span class="toast__timer" aria-hidden="true"></span>
  `
  toast.querySelector('.toast__title').textContent = title
  toast.querySelector('.toast__text').textContent = message
  const timerBar = toast.querySelector('.toast__timer')
  if (duration > 0) timerBar.style.setProperty('--toast-duration', `${duration}ms`)
  else timerBar.remove()
  let dismissTimer = 0
  let removed = false
  const dismiss = () => {
    if (removed) return
    removed = true
    clearTimeout(dismissTimer)
    toast.classList.add('toast--leaving')
    const remove = () => {
      toast.removeEventListener('animationend', onEnd)
      toast.remove()
    }
    const onEnd = (event) => {
      if (event.target === toast) remove()
    }
    toast.addEventListener('animationend', onEnd)
    setTimeout(remove, 400)
  }
  toast.querySelector('.toast__close')?.addEventListener('click', dismiss)
  region.append(toast)
  if (duration > 0) dismissTimer = setTimeout(dismiss, duration)
  return toast
}

// ---------------------------------------------------------------------------
// Contact form (Web3Forms submission + local copy)
// ---------------------------------------------------------------------------
for (const form of document.querySelectorAll('[data-contact-form]')) {
  const email = form.dataset.contactEmail || 'contact@rajatmalik.dev'
  const copyButton = form.querySelector('[data-copy-message]')
  const submitButton = form.querySelector('button[type="submit"]')
  const fields = {
    name: form.querySelector('[name="name"]'),
    email: form.querySelector('[name="email"]'),
    phone: form.querySelector('[name="phone"]'),
    subject: form.querySelector('[name="subject"]'),
    message: form.querySelector('[name="message"]'),
  }
  const compose = () => {
    const name = (fields.name?.value || '').trim()
    const from = (fields.email?.value || '').trim()
    const phone = (fields.phone?.value || '').trim()
    const subject = (fields.subject?.value || '').trim() || `AtlasGit inquiry from ${name || 'a visitor'}`
    const lines = [(fields.message?.value || '').trim()]
    if (name || from || phone) {
      lines.push('')
      if (name || from) lines.push(`— ${name}${from ? ` <${from}>` : ''}`)
      if (phone) lines.push(`Phone: ${phone}`)
    }
    return { subject, body: lines.join('\n') }
  }
  const captchaBox = form.querySelector('.h-captcha')
  const getCaptchaToken = () =>
    (form.querySelector('[name="h-captcha-response"]')?.value || window.hcaptcha?.getResponse?.() || '').trim()
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (form.getAttribute('aria-busy') === 'true') return
    const name = (fields.name?.value || '').trim()
    const from = (fields.email?.value || '').trim()
    const message = (fields.message?.value || '').trim()
    if (!name || !from || !message) {
      showToast({
        type: 'error',
        title: 'Almost there',
        message: 'Please add your name, email address and a short message before sending.',
        duration: 5000,
      })
      const firstMissing = !name ? fields.name : !from ? fields.email : fields.message
      firstMissing?.focus()
      return
    }
    const captchaToken = getCaptchaToken()
    if (!captchaToken) {
      const captchaReady = Boolean(captchaBox?.querySelector('iframe'))
      showToast({
        type: 'error',
        title: captchaReady ? 'Complete the verification' : 'Verification unavailable',
        message: captchaReady
          ? 'Tick the hCaptcha box above the Send button, then try again.'
          : `The hCaptcha check hasn’t loaded. Wait a moment and retry, or email ${email} directly.`,
        duration: 7000,
      })
      captchaBox?.scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto', block: 'center' })
      return
    }
    const payload = Object.fromEntries(new FormData(form).entries())
    payload['h-captcha-response'] = captchaToken
    if (!String(payload.subject || '').trim()) payload.subject = `AtlasGit inquiry from ${name}`
    if (!payload.replyto) payload.replyto = from
    form.setAttribute('aria-busy', 'true')
    if (submitButton) submitButton.disabled = true
    showToast({
      type: 'info',
      title: 'Sending your message…',
      message: 'Hang tight — this only takes a second.',
      duration: 0,
    })
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      })
      let result = null
      try {
        result = await response.json()
      } catch {
        result = null
      }
      if (!response.ok || !result?.success) throw new Error(result?.message || 'Request failed')
      form.reset()
      window.hcaptcha?.reset?.()
      showToast({
        type: 'success',
        title: 'Message sent!',
        message: 'Thanks for reaching out — your message is on its way to my inbox. I’ll reply to your email within a couple of days.',
        duration: 7000,
      })
    } catch (error) {
      const reason = String(error?.message || '')
      if (/captcha/i.test(reason)) window.hcaptcha?.reset?.()
      console.warn('Contact form submission failed:', error)
      showToast({
        type: 'error',
        title: 'Message not sent',
        message: `Something went wrong while sending. Please try again, or email ${email} directly.`,
        duration: 8000,
      })
    } finally {
      form.removeAttribute('aria-busy')
      if (submitButton) submitButton.disabled = false
    }
  })
  copyButton?.addEventListener('click', async () => {
    const { subject, body } = compose()
    if (!(fields.message?.value || '').trim()) {
      showToast({
        type: 'error',
        title: 'Add a message first',
        message: 'Write a short message, then copy it into your email app.',
        duration: 5000,
      })
      fields.message?.focus()
      return
    }
    const ok = await copyText(`To: ${email}\nSubject: ${subject}\n\n${body}`)
    if (ok) {
      showToast({
        type: 'success',
        title: 'Copied to clipboard',
        message: 'Your message is ready — paste it into your email app to send it.',
        duration: 5000,
      })
    } else {
      showToast({
        type: 'error',
        title: 'Copy failed',
        message: 'Select the message text and copy it manually.',
        duration: 5000,
      })
    }
  })
}

// ---------------------------------------------------------------------------
// Pointer glow on bento / lab cards
// ---------------------------------------------------------------------------
for (const card of document.querySelectorAll('.glow-card')) {
  card.addEventListener('pointermove', (event) => {
    if (!motionOn) return
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    card.style.setProperty('--my', `${event.clientY - rect.top}px`)
  })
}

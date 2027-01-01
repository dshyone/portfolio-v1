// Lantern light switch. Lit = dark page with light falling off from the flame; out = light page.
//   import { mountLantern } from './lantern.js';
//   const lantern = mountLantern({ onChange: lit => {} });
//   lantern.toggle(); lantern.setLit(true); lantern.set({ reach: 600 }); lantern.destroy();
// The page reads --night and --night-ink (0% to 100%) and the class `night` on <html>.
// Elements marked data-cast get a shadow that falls away from the flame.
import * as T from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export const defaults = {
  model: new URL('./assets/blue.glb', import.meta.url).href,
  // Position, per device. x and hook are % of the screen (x null = where place() puts it);
  // rope and size multiply what place() returns, so 1 is the normal length and size.
  desktop: { x: null, hook: 0, rope: 1, size: 1 },
  phone: { x: null, hook: 0, rope: 1, size: 1 },
  breakpoint: 720, // px, narrower than this uses `phone`
  // Rope
  ropeWidth: 2, ropeDay: '#3b4a43', ropeNight: '#8a6238',
  // Body
  turn: -20,       // degrees it rests at
  paint: null,     // colour of the enamel; null keeps the model's own blue
  shine: 0,        // 0 to 1, extra polish on the metal
  bodyDay: 1,      // brightness of the lantern itself when out
  bodyNight: 1,    // and when lit
  glass: 1,        // how visible the glass is
  soot: 1,         // smoke stain at the top of the glass
  // Flame
  flameHeight: 1, flameWidth: 1,
  flameColor: '#ff882a', // also colours the light it throws
  halo: 1,         // glow inside the glass
  flicker: .5,     // 0 is a steady flame
  flickerSpeed: 1,
  // Light on the page
  reach: 240,      // px, how far the light carries on a laptop screen (scales with the viewport)
  falloff: 1.35,   // higher fades to dark sooner
  floor: .4,       // 0 to 1, brightness of text the light does not reach
  warmth: .4,      // 0 to 1, glow on the wall
  frameShadow: 1,  // how much the tank and hood block the light
  shadows: 1,      // shadows behind data-cast elements
  // Movement
  scrollSwing: 1,  // push it gets from scrolling
  swingSpeed: 1,
  drag: .85,       // higher settles sooner
  duration: 900,   // ms to light
  offDuration: 540, // ms to go out
  // Label
  label: true, labelSize: 15, labelGap: 14, labelOff: 'Light it', labelOn: 'Put it out',
  defaultLit: false,
  storageKey: 'lantern-lit', // null to not remember
  onChange: null,
  // Where it hangs, in px: x of the wire, wire length, lantern height. Runs again on resize.
  place: ({ width, height }) => width < 720
    ? { x: width * .8, wire: height * .45, height: 230 }
    : { x: width * .76, wire: height * .14, height: Math.min(height * .5, 460) },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// The flame colour, pushed towards yellow or white by a fixed amount per channel.
const tint = (hex, g, b) => { const c = rgb(hex); return [c[0], clamp(c[1] + g, 0, 255), clamp(c[2] + b, 0, 255)]; };
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Measured off the model: burner seat height and glass profile as [radius, y].
const SEAT = -.2;
const GLASS = [[.112,-.205],[.128,-.185],[.146,-.155],[.158,-.12],[.165,-.075],[.167,-.03],[.164,.02],[.156,.06],[.146,.095],[.14,.112]];
const flameVS = `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const flameFS = `varying vec2 u;uniform float time,power,lean,haloK;uniform vec3 outer,mid,haloC;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=vec2((u.x-.5)*2.,u.y);float H=.16+.7*power;float y=(p.y-.08)/H;
 p.x-=lean*y*y*.6+(n(vec2(y*2.2,time*2.4))-.5)*.34*smoothstep(.1,1.,y);
 float w=.6*sqrt(max(0.,1.-y))*smoothstep(-.2,.2,y)*(1.-.45*y);
 float d=abs(p.x)/max(w,.001);float in_=step(0.,y+.16)*step(y,1.);
 float body=(1.-smoothstep(.62,1.02,d))*in_*smoothstep(1.,.82,y);
 float core=(1.-smoothstep(.1,.85,d))*in_*smoothstep(-.05,.3,y)*smoothstep(1.,.35,y);
 vec3 c=mix(outer,mid,core);c=mix(c,vec3(1.,.98,.86),core*core);
 float blue=(1.-smoothstep(.0,.16,y))*body;c=mix(c,vec3(.25,.42,1.),blue*.75);
 float a=body*(1.-blue*.55);
 float halo=exp(-3.2*length(vec2((u.x-.5)*2.6,(u.y-.36)*2.1)));halo*=smoothstep(.5,.2,abs(u.x-.5))*smoothstep(0.,.15,u.y)*smoothstep(1.,.75,u.y);
 float g=halo*haloK*.6*power*(1.-a);gl_FragColor=vec4(c*a+haloC*g,a+g*.35)*smoothstep(0.,.12,power);}`;
const glassVS = `varying vec3 N,V;varying float y;void main(){vec4 m=modelViewMatrix*vec4(position,1.);N=normalize(normalMatrix*normal);V=normalize(-m.xyz);y=uv.y;gl_Position=projectionMatrix*m;}`;
const glassFS = `varying vec3 N,V;varying float y;uniform float lit,back,vis,sootK;uniform vec3 warm;
void main(){vec3 n=normalize(N);float f=1.-abs(dot(n,normalize(V)));float rim=pow(f,2.4);
 float s1=smoothstep(.05,.0,abs(n.x+.56))*smoothstep(.12,.3,y)*smoothstep(.93,.7,y);
 float s2=smoothstep(.02,.0,abs(n.x-.7))*smoothstep(.3,.45,y)*smoothstep(.85,.6,y);
 float soot=min(.95,smoothstep(.72,1.05,y)*.42*sootK);
 vec3 day=mix(vec3(.86,.95,.95),vec3(1.),s1);vec3 night=warm;
 vec3 c=mix(day,night,lit);float shine=(s1*.6+s2*.4)*(1.-back);
 float a=rim*mix(.5,.62,lit)+.06+.1*lit*(1.-y*.5);
 gl_FragColor=vec4(c*a+shine*mix(vec3(1.),vec3(1.,.8,.55),lit)*mix(.8,.4,lit),a+shine*.55);
 gl_FragColor*=vis;gl_FragColor.rgb*=1.-soot;gl_FragColor.a=max(gl_FragColor.a,soot*.8);}`;

function buildModel(url, reduced) {
  const canvas = document.createElement('canvas');
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
  r.setClearColor(0, 0); r.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, .1, 20);
  cam.position.set(0, .14, 3.4); cam.lookAt(0, 0, 0);
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const sun = new T.DirectionalLight(0xffffff, 2.4); sun.position.set(-2, 3, 3); scene.add(sun);
  const rig = new T.Group(); scene.add(rig);
  const flameY = SEAT + .1;
  const bulb = new T.PointLight(0xffa04a, 0, 3, 1.6); bulb.position.set(0, flameY + .02, .02); rig.add(bulb);
  // Warm bounce from the lit wall, so the front of the tank does not go flat black.
  const bounce = new T.DirectionalLight(0xff9a4a, 0); bounce.position.set(.4, 1, 2.4); scene.add(bounce);
  const metal = new T.MeshStandardMaterial({ color: 0x6f5330, metalness: .9, roughness: .45 });
  const wire = new T.MeshStandardMaterial({ color: 0x4a2b1c, metalness: .5, roughness: .7 });
  const add = (g, m, y) => { const o = new T.Mesh(g, m); o.position.y = y; rig.add(o); return o; };
  add(new T.CylinderGeometry(.1, .108, .018, 40), metal, SEAT + .006);
  add(new T.LatheGeometry([[.075, 0], [.074, .02], [.06, .045], [.034, .062], [.03, .064]].map(p => new T.Vector2(...p)), 40), metal, SEAT + .012).material.side = T.DoubleSide;
  add(new T.BoxGeometry(.045, .03, .01), new T.MeshStandardMaterial({ color: 0x2a211a, roughness: 1 }), SEAT + .07);
  for (const face of [0, Math.PI]) for (const side of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 28; i++) {
      const k = i / 28, y = lerp(.03, -.19, k), a = face + side * lerp(1.35, -.95, Math.pow(k, .82));
      const gl = GLASS; let j = 0; while (j < gl.length - 2 && gl[j + 1][1] < y) j++;
      const q = lerp(gl[j][0], gl[j + 1][0], (y - gl[j][1]) / (gl[j + 1][1] - gl[j][1])) + .009 + side * .0025;
      pts.push(new T.Vector3(Math.sin(a) * q, y, Math.cos(a) * q));
    }
    rig.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 50, .0048, 7), wire));
  }
  const pre = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
  const profile = new T.LatheGeometry(GLASS.map(p => new T.Vector2(...p)), 72);
  const glassU = { vis: { value: 1 }, sootK: { value: 1 }, warm: { value: new T.Vector3() } };
  const glass = [T.BackSide, T.FrontSide].map((side, i) => {
    const m = new T.Mesh(profile, new T.ShaderMaterial({ ...pre, side, vertexShader: glassVS, fragmentShader: glassFS, uniforms: { lit: { value: 0 }, back: { value: 1 - i }, ...glassU } }));
    m.renderOrder = i * 2 + 1; rig.add(m); return m;
  });
  const flame = new T.Mesh(new T.PlaneGeometry(.2, .23), new T.ShaderMaterial({ ...pre, vertexShader: flameVS, fragmentShader: flameFS, uniforms: { time: { value: 0 }, power: { value: 0 }, lean: { value: 0 }, haloK: { value: 1 }, outer: { value: new T.Vector3() }, mid: { value: new T.Vector3() }, haloC: { value: new T.Vector3() } } }));
  flame.position.set(0, SEAT + .172, 0); flame.renderOrder = 2; rig.add(flame);
  const L = { canvas, ready: false, flameY, onready: null };
  const paintU = { paint: { value: new T.Color() }, paintOn: { value: 0 } }, body = [];
  // Recolours only the blue enamel, so rust and bare metal keep their own colour.
  const recolour = m => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, paintU);
    sh.fragmentShader = 'uniform vec3 paint;uniform float paintOn;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {vec3 k=diffuseColor.rgb;float m=smoothstep(.12,.45,(k.b-k.r)/max(k.b,.001))*paintOn;
      diffuseColor.rgb=mix(k,min(vec3(1.),paint*dot(k,vec3(.2126,.7152,.0722))/.16),m);}`); }; };
  let o = {};
  L.style = next => {
    o = next; const v = (u, g, b) => u.value.fromArray(tint(o.flameColor, g, b)).divideScalar(255), f = flame.material.uniforms;
    v(f.outer, -8, -16); v(f.mid, 83, 75); v(f.haloC, 22, 19); v(glassU.warm, 32, 34);
    f.haloK.value = o.halo; glassU.vis.value = o.glass; glassU.sootK.value = o.soot;
    bulb.color.setRGB(...tint(o.flameColor, 24, 32).map(c => c / 255), T.SRGBColorSpace);
    bounce.color.setRGB(...tint(o.flameColor, 18, 32).map(c => c / 255), T.SRGBColorSpace);
    flame.scale.set(o.flameWidth, o.flameHeight, 1); flame.position.y = SEAT + .0754 + .0966 * o.flameHeight;
    paintU.paintOn.value = o.paint ? 1 : 0; if (o.paint) paintU.paint.value.set(o.paint);
    for (const m of body) m.material.roughness = m.rough * (1 - .85 * o.shine);
  };
  L.done = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(g => {
    if (dead) return;
    g.scene.traverse(o => { if (o.isMesh) { o.material.side = T.DoubleSide; o.material.metalness = .55; recolour(o.material); body.push({ material: o.material, rough: o.material.roughness }); } });
    L.style(o);
    rig.add(g.scene); L.ready = true;
    // First draw compiles shaders and uploads textures; do it while hidden so the fade never stalls half way.
    r.render(scene, cam); r.getContext().finish(); L.onready?.();
    canvas.classList.add('ready');
  });
  let W = 0, dead = false;
  L.resize = px => { if (px === W) return; W = px; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(px, px, true); };
  // World units per canvas pixel at the lantern's axis, so the page light lines up with the drawn flame.
  L.unit = 2 * 3.4 * Math.tan(Math.PI / 18);
  L.render = (s, { yaw = 0, lean = 0, power = 1 } = {}) => {
    const p = smooth(.2, 1, s.t) * power, fl = s.flick;
    rig.rotation.y = yaw; flame.rotation.y = -yaw;
    scene.environmentIntensity = lerp(o.bodyDay, .1 * o.bodyNight, s.t); sun.intensity = lerp(2.4 * o.bodyDay, .03 * o.bodyNight, s.t);
    bulb.intensity = p * 1.5 * fl * o.bodyNight; bounce.intensity = p * .34 * fl * o.bodyNight;
    glass.forEach(g => g.material.uniforms.lit.value = p);
    const u = flame.material.uniforms; u.time.value = reduced() ? 1 : s.time; u.power.value = p * (1 + (fl - 1) * .8); u.lean.value = lean;
    r.render(scene, cam);
  };
  L.dispose = () => { dead = true; scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.metalnessMap?.dispose(); m.dispose(); } }); scene.environment?.dispose(); pm.dispose(); r.dispose(); r.forceContextLoss(); };
  return L;
}

export function mountLantern(options = {}) {
  const merge = (a, b = {}) => ({ ...a, ...b, desktop: { ...a.desktop, ...b.desktop }, phone: { ...a.phone, ...b.phone } });
  let opts = merge(defaults, options);
  const html = document.documentElement, ac = new AbortController(), on = { signal: ac.signal };
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), reduced = () => mq.matches;
  if (options.floor === undefined && matchMedia('(prefers-contrast: more)').matches) opts.floor = .62;
  const read = () => { try { return opts.storageKey && localStorage.getItem(opts.storageKey); } catch { return null; } };
  const saved = read();
  let lit = saved === null ? opts.defaultLit : saved === '1';

  const layer = c => { const el = document.createElement('canvas'); el.className = c; el.setAttribute('aria-hidden', 'true'); document.body.append(el); return el; };
  const glow = layer('lantern-glow'), dark = layer('lantern-dark');
  const root = document.createElement('div'); root.className = 'lantern';
  root.innerHTML = `<div class="lantern-swing"><i class="lantern-wire"></i><div class="lantern-body"><button type="button" class="lantern-switch" role="switch" aria-label="Dark mode, lit by the lantern"></button></div></div><p class="lantern-hint" aria-hidden="true"></p>`;
  document.body.append(root);
  const swing = root.querySelector('.lantern-swing'), btn = root.querySelector('button'), hint = root.querySelector('.lantern-hint');

  let L = null;
  // Without WebGL the switch, the light and the label still work.
  try { L = buildModel(opts.model, reduced); root.querySelector('.lantern-body').prepend(L.canvas); L.onready = () => kick(); L.done.catch(e => console.warn('Lantern model did not load', e)); }
  catch (e) { console.warn('Lantern needs WebGL to draw', e); }
  const flameY = SEAT + .1;

  let t = lit ? 1 : 0, tween = null, raf = 0, last = 0, wake = 0, lastT = -1, time = 0, flick = 1;
  let ft = 0, repaint = false, top = 0, above = 0, H, len, nx, size, a = reduced() ? 0 : .11, v = 0, yaw = opts.turn * Math.PI / 180, yv = 0, lean = 0, held = false, target = 0, sy = scrollY;
  const kick = (ms = 1500) => { wake = Math.max(wake, performance.now() + ms); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const sync = () => { btn.setAttribute('aria-checked', lit); hint.textContent = lit ? opts.labelOn : opts.labelOff; hint.hidden = !opts.label; };

  function setLit(next) {
    next = !!next; if (next === lit) return;
    lit = next; sync();
    try { opts.storageKey && localStorage.setItem(opts.storageKey, lit ? '1' : '0'); } catch {}
    tween = { from: t, to: lit ? 1 : 0, start: performance.now(), ms: reduced() ? 160 : lit ? opts.duration : opts.offDuration };
    kick(); opts.onChange?.(lit);
  }
  const device = () => innerWidth < opts.breakpoint ? 'phone' : 'desktop';
  function layout() {
    const p = opts.place({ width: innerWidth, height: innerHeight }), pos = opts[device()];
    len = p.wire; H = p.height;
    // Short screens (landscape phones): keep the whole lantern in view.
    if (len + H > innerHeight - 40) { H = Math.min(H, innerHeight * .62); len = Math.max(24, innerHeight - H - 60); }
    len *= pos.rope; H *= pos.size; top = innerHeight * pos.hook / 100;
    above = top > 0 ? 0 : p.above || 0;  // how far above the page's top edge the rope swings from
    nx = pos.x == null ? p.x : innerWidth * pos.x / 100;
    swing.style.left = nx + 'px'; swing.style.top = top + 'px'; root.classList.toggle('hooked', top > 0);
    for (const [k, v] of Object.entries({ '--h': H + 'px', '--len': len + 'px', '--above': above + 'px', '--rope-w': opts.ropeWidth + 'px', '--rope-day': opts.ropeDay, '--rope-night': opts.ropeNight })) root.style.setProperty(k, v);
    hint.style.left = nx + 'px'; hint.style.top = top + len + H + opts.labelGap + 'px'; hint.style.fontSize = opts.labelSize + 'px';
    L?.resize(Math.round(H * L.unit));
  }
  // Light map: fades with distance; the tank and hood block light straight down and up.
  function paint() {
  size = Math.hypot(innerWidth, innerHeight) * 4.4;
  const reach = opts.reach * clamp(size / 4.4 / 1700, .5, 1.25);
  const [cr, cg, cb] = rgb(opts.flameColor), N = 640, a = dark.getContext('2d'), b = glow.getContext('2d');
  dark.width = dark.height = glow.width = glow.height = N;
  dark.style.width = dark.style.height = glow.style.width = glow.style.height = size + 'px';
  const da = a.createImageData(N, N), ga = b.createImageData(N, N), px = size / N;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const dx = (x - N / 2 + .5) * px, dy = (y - N / 2 + .5) * px, r = Math.hypot(dx, dy) || 1;
    const down = smooth(.80, .99, dy / r), up = smooth(.86, 1, -dy / r), far = smooth(40, 190, r);
    const g = Math.pow(1 + (r / reach) ** 2, -opts.falloff) * (1 - far * Math.min(1, opts.frameShadow * (.5 * down + .38 * up)));
    const n = Math.random() - .5;
    // Black veil plus a little warm light laid over whatever is near the flame.
    const al = 1 - (opts.floor + (1 - opts.floor) * g) * (1 - .1 * g), w = Math.min(50, 26 * opts.warmth * g * g / Math.max(al, .1));
    da.data[i] = 5 + w * 5 * cr / 255; da.data[i + 1] = 6 + w * 5 * cg / 255; da.data[i + 2] = 5 + w * 5 * cb / 255; da.data[i + 3] = 255 * al + n;
    ga.data[i] = cr; ga.data[i + 1] = cg + 40 * g; ga.data[i + 2] = cb + 50 * g;
    ga.data[i + 3] = 255 * opts.warmth * Math.pow(g, 1.45) + n;
  }
  a.putImageData(da, 0, 0); b.putImageData(ga, 0, 0);
  }
  let casters = [];
  const refresh = () => { casters = [...document.querySelectorAll('[data-cast]')].map(el => ({ el, sh: el.querySelector('.shadow') })); kick(); };

  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; time += dt; ft += dt * opts.flickerSpeed;
    if (repaint) { repaint = false; paint(); }
    if (tween) {
      const k = clamp((now - tween.start) / tween.ms, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      t = lerp(tween.from, tween.to, e); if (k === 1) tween = null;
    }
    const f = reduced() ? 0 : opts.flicker;
    flick = 1 + f * (.05 * Math.sin(ft * 9.1) + .04 * Math.sin(ft * 14.7 + 1.3) + .06 * Math.sin(ft * 2.3 + Math.sin(ft * 1.1) * 2));

    const rest = opts.turn * Math.PI / 180, d = clamp(scrollY - sy, -90, 90); sy = scrollY;
    if (reduced()) { a = held ? target : 0; v = yv = 0; yaw = rest; }
    else {
      if (held) { const p = a; a = lerp(a, target, .45); v = clamp((a - p) / Math.max(dt, .008), -3, 3); }
      else { v += d * .0042 * opts.scrollSwing * (a < 0 ? -1 : 1) + (-22 * opts.swingSpeed ** 2 * a - opts.drag * v) * dt; a = clamp(a + v * dt, -.5, .5); yv += d * .006 * opts.scrollSwing; }
      yv += (-6 * (yaw - rest) - 1.6 * yv) * dt; yaw += yv * dt;
    }
    lean = lerp(lean, clamp(-v * .5 - a * .6, -.6, .6), .15);
    swing.style.transform = `rotate(${a}rad)`;
    L?.render({ t, flick, time: ft }, { yaw, lean });
    const R = above + len + H * (.5 - flameY), x = nx - Math.sin(a) * R, y = top - above + Math.cos(a) * R;

    if (t !== lastT) {
      html.style.setProperty('--night', (smooth(.05, .75, t) * 100).toFixed(1) + '%');
      html.style.setProperty('--night-ink', (smooth(.25, .6, t) * 100).toFixed(1) + '%');
      html.classList.toggle('night', t > .5); lastT = t;
    }
    // Darkness closes in from the edges as the flame takes.
    const m = `translate3d(${x - size / 2}px,${y - size / 2}px,0) scale(${lerp(2.6, 1, t) * (1 + (flick - 1) * .22)})`;
    dark.style.transform = glow.style.transform = m;
    dark.style.opacity = smooth(0, .8, t); glow.style.opacity = clamp(smooth(.25, 1, t) * flick, 0, 1);

    const rects = casters.map(c => c.el.getBoundingClientRect());
    casters.forEach((c, i) => {
      const r = rects[i]; if (r.bottom < -80 || r.top > innerHeight + 80) return;
      const dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, q = Math.hypot(dx, dy) || 1, l = Math.min(34, 8 + q * .05) * opts.shadows;
      const ox = lerp(5, dx / q * l, t), oy = lerp(9, dy / q * l, t);
      if (c.sh) c.sh.style.transform = `translate3d(${ox}px,${oy}px,0)`;
      else c.el.style.textShadow = t < .02 ? 'none' : `${ox * .4}px ${oy * .4}px 7px rgba(0,0,0,${Math.min(1, .55 * opts.shadows) * t})`;
    });
    const moving = held || Math.abs(v) > .004 || Math.abs(a) > .003 || Math.abs(yv) > .004 || Math.abs(yaw - rest) > .003;
    raf = tween || now < wake || (!reduced() && (t > 0 || moving)) ? requestAnimationFrame(frame) : 0;
  }

  // Tap toggles; a drag swings the lantern and must not toggle on release.
  let id = null, sx, sY, swallow = false;
  btn.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; swallow = false; sx = e.clientX; sY = e.clientY; btn.setPointerCapture(id); }, on);
  btn.addEventListener('pointermove', e => {
    if (e.pointerId !== id || (!swallow && Math.hypot(e.clientX - sx, e.clientY - sY) < 6)) return;
    held = swallow = true; target = clamp(Math.atan2(-(e.clientX - nx), above + len + H * .5), -.6, .6); kick();
  }, on);
  for (const n of ['pointerup', 'pointercancel']) btn.addEventListener(n, e => { if (e.pointerId === id) { id = null; held = false; kick(); } }, on);
  btn.addEventListener('click', e => { if (swallow && e.detail) { swallow = false; return; } setLit(!lit); }, on);
  addEventListener('scroll', () => kick(400), { passive: true, signal: ac.signal });
  addEventListener('resize', () => { layout(); paint(); kick(); }, on);
  mq.addEventListener('change', () => kick(), on);

  const apply = () => { L?.style(opts); sync(); layout(); };
  apply(); paint(); refresh();
  return {
    get lit() { return lit; }, setLit, toggle: () => setLit(!lit), refresh,
    get options() { return merge(opts); }, get device() { return device(); },
    get box() { return { x: nx, rope: len, height: H }; },
    // Any of the defaults above; `desktop` and `phone` can be partial.
    set(next) {
      opts = merge(opts, next); apply();
      repaint ||= ['reach', 'falloff', 'floor', 'warmth', 'frameShadow', 'flameColor'].some(k => k in next); kick();
    },
    push(speed = 1.6) { if (!reduced()) { v += speed; kick(); } },
    destroy() {
      cancelAnimationFrame(raf); raf = -1; ac.abort(); L?.dispose(); root.remove(); glow.remove(); dark.remove();
      casters.forEach(c => { c.sh ? c.sh.style.transform = '' : c.el.style.textShadow = ''; });
      html.classList.remove('night'); html.style.removeProperty('--night'); html.style.removeProperty('--night-ink');
    },
  };
}

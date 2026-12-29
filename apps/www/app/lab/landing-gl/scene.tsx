'use client';

import * as React from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import facts from '../../../public/landing-gl/scene.json';
import { fragment, vertex } from './shaders';

// The landing scene, live. scene/gl.py bakes the light and exports the pieces; this moves them. Nothing
// draws unless something changed: every change calls invalidate, and useFrame asks for the next frame
// only while a value is still on its way. The leaves' shadow is the exception: it sways for as long as
// the page is up, about 30 frames a second, and redraws only the patch it falls on.

export type PieceState = 'rest' | 'lit' | 'hover' | 'pressed';
export const BUTTON_NAMES = ['button', 'docs', 'github', 'browse'] as const;
export type ButtonName = (typeof BUTTON_NAMES)[number];
export type SceneState = {
  dark: boolean;
  on: boolean; // the switch
  buttons: Record<ButtonName, PieceState>;
  checks: number; // a bit per row, from the top
  lit: ButtonName | 'switch' | 'checks' | null;
};

type Look = number[]; // linear colour, roughness, coat, specular
type Rgb = number[]; // sRGB, 0 to 255
type Lamp = { at: number[]; r: number; power: number; color: number[] };

const THEMES = ['light', 'dark'] as const;
const palette = facts.palette as unknown as [Look, Look, string, string, string][];
const themes = facts.themes as unknown as Record<
  (typeof THEMES)[number],
  {
    sunDir: number[];
    sun: number[];
    sky: number[];
    ground: Look;
    lit: number[];
    states: Record<ButtonName, Record<'hover' | 'pressed', (Rgb | null)[]>>;
    track: Rgb[];
    thumb: Rgb[];
  }
>;
const { looks, guides, hatch, accent, marks } = facts.drawing as unknown as {
  looks: Record<'guide' | 'hatch' | 'accent', [Look, Look]>;
  guides: number[][];
  hatch: number[][];
  accent: number[][];
  marks: number[][];
};

const srgb = (v: number) =>
  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const linear = (c: Rgb) => c.map(srgb);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => mix(v, b[i], t));

// Every part: the pieces', then the ground, the guides and the two hatches.
const KIND: Record<string, number> = { piece: 0, line: 1, track: 2, thumb: 3 };
const PARTS = [
  ...palette.map(([light, dark, kind, piece, role]) => ({ light, dark, kind, piece, role })),
  { light: themes.light.ground, dark: themes.dark.ground, kind: 'piece', piece: '', role: '' },
  ...(['guide', 'hatch', 'accent'] as const).map((k) => ({
    light: looks[k][0],
    dark: looks[k][1],
    kind: k === 'guide' ? 'line' : 'piece',
    piece: '',
    role: '',
  })),
];
const GROUND = palette.length;
const GUIDE = GROUND + 1;

/** Each part's colour in each button state, in each theme, linear. */
const stateColors = PARTS.map((p) =>
  THEMES.map((theme) => {
    const rest = p[theme].slice(0, 3);
    const of = (s: 'hover' | 'pressed') => {
      const c = p.role && themes[theme].states[p.piece as ButtonName][s][p.role === 'rim' ? 1 : 0];
      return c ? linear(c) : rest;
    };
    return { rest, lit: rest, hover: of('hover'), pressed: of('pressed') };
  })
);

const POSE = { rest: [0, 1], lit: [0, 1], hover: [0.5, 1], pressed: [0, 0.97] };

/** The floor's strokes, one quad each, a pixel or so wider than drawn so the shader can fade the edge. */
function strokeGeometry() {
  const pos: number[] = [];
  const stroke: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const PAD = 1.6;
  function quad(corners: number[][], strokes: number[][], p: number) {
    const i = part.length;
    corners.forEach((c, k) => {
      pos.push(c[0], c[1], 0);
      stroke.push(...strokes[k]);
      part.push(p);
    });
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function line(a: number[], b: number[], half: number, dash: number, from: number, p: number) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const w = half + PAD;
    const n = [(-(b[1] - a[1]) / len) * w, ((b[0] - a[0]) / len) * w];
    quad(
      [
        [a[0] - n[0], a[1] - n[1]],
        [b[0] - n[0], b[1] - n[1]],
        [b[0] + n[0], b[1] + n[1]],
        [a[0] + n[0], a[1] + n[1]],
      ],
      [
        [from, -w, half, dash],
        [from + len, -w, half, dash],
        [from + len, w, half, dash],
        [from, w, half, dash],
      ],
      p
    );
  }
  for (const [x0, y0, x1, y1] of hatch) line([x0, y0], [x1, y1], 0.5, 0, 0, GUIDE + 1);
  for (const [x0, y0, x1, y1] of accent) line([x0, y0], [x1, y1], 0.5, 0, 0, GUIDE + 2);
  // Dashes are in step across the whole floor, so a guide's own coordinate is its phase.
  for (const [across, at, a, b] of guides)
    if (across) line([a, -at], [b, -at], 0.4, 1, a, GUIDE);
    else line([at, -a], [at, -b], 0.4, 1, a, GUIDE);
  const m = 3.5 + PAD;
  for (const [x, y] of marks) {
    const c = [
      [-m, -m],
      [m, -m],
      [m, m],
      [-m, m],
    ];
    quad(
      c.map(([u, v]) => [x + u, y + v]),
      c.map(([u, v]) => [u, v, 0, 0]),
      GUIDE
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setAttribute('stroke', new THREE.Float32BufferAttribute(stroke, 4));
  g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  g.setIndex(index);
  return g;
}

function floorGeometry() {
  const [x0, y0, x1, y1] = facts.region;
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  g.setAttribute('_part', new THREE.Float32BufferAttribute([0, 0, 0, 0].fill(GROUND), 1));
  return g;
}

// The canvas is drawn denser than the screen and scaled down, on top of its multisampling: the tilted
// edges and the lit rims, thinner than a pixel, stair-step without it. It covers the whole stage, which
// is several screens wide on a phone, so memory bounds it; phones are dense already and go without.
const DENSER = 2;
const MAX_DPR = 3;
const MAX_PIXELS = 12e6;
const MAX_PIXELS_TOUCH = 5e6;
function density() {
  const screen = Math.min(window.devicePixelRatio, MAX_DPR);
  const width = Math.max(window.innerWidth, window.innerHeight * 1.6);
  const affordable = (pixels: number) => Math.sqrt(pixels / (width * (width / 1.6)));
  if (window.matchMedia('(pointer: coarse)').matches)
    return Math.min(screen, affordable(MAX_PIXELS_TOUCH));
  return Math.max(screen, Math.min(screen * DENSER, MAX_DPR, affordable(MAX_PIXELS)));
}
function onResize(changed: () => void) {
  window.addEventListener('resize', changed);
  return () => window.removeEventListener('resize', changed);
}

// The leaves sway slowly, so they need fewer frames than the screen has.
const WIND_WAIT = 25; // ms between a frame and asking for the next: about 30 a second
const SWING = 0.05; // radians, at the most
const FLUTTER = 3; // mm, the most a leaf moves by itself
const SWAY_ROOM = 24; // mm around the shadow that it can reach as it moves

/** How the branch hangs t seconds in: gusts that never quite repeat. */
function wind(t: number) {
  const gust = 0.6 + 0.4 * Math.sin(t * 0.23);
  return [
    SWING * gust * (0.7 * Math.sin(t * 0.9) + 0.3 * Math.sin(t * 1.57 + 1)),
    FLUTTER,
    t * 1.3,
    t * 1.7,
  ];
}

/** The part of the canvas the leaves' shadow can touch, in its own pixels from the bottom left. */
function leavesPatch(camera: THREE.Camera, width: number, height: number) {
  const [x0, y0, x1, y1] = facts.leaves;
  const m = SWAY_ROOM;
  const at = [
    [x0 - m, y0 - m],
    [x1 + m, y0 - m],
    [x1 + m, y1 + m],
    [x0 - m, y1 + m],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0).project(camera));
  const px = at.map((p) => ((p.x + 1) / 2) * width);
  const py = at.map((p) => ((p.y + 1) / 2) * height);
  const [left, bottom] = [Math.floor(Math.min(...px)), Math.floor(Math.min(...py))];
  return [left, bottom, Math.ceil(Math.max(...px)) - left, Math.ceil(Math.max(...py)) - bottom];
}

const lamp = (l: Lamp) => new THREE.Vector3(...l.color).multiplyScalar(l.power / Math.PI);
const DATA = '/landing-gl';

function Pieces({ state, onReady }: { state: SceneState; onReady: () => void }) {
  const { invalidate, gl, scene, camera } = useThree();
  const model = useLoader(GLTFLoader, `${DATA}/scene.glb`, (l) =>
    l.setMeshoptDecoder(MeshoptDecoder)
  );
  const [field, contact, lut] = useLoader(THREE.TextureLoader, [
    `${DATA}/field.avif`,
    `${DATA}/contact.avif`,
    `${DATA}/agx.png`,
  ]);

  const built = React.useMemo(() => {
    lut.flipY = false;
    lut.generateMipmaps = false;
    lut.minFilter = THREE.LinearFilter;
    contact.anisotropy = 4;
    const v4 = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
    const shared = {
      uColor: { value: v4(PARTS.length) },
      uLook: { value: Array.from({ length: PARTS.length }, () => new THREE.Vector3()) },
      uField: { value: field },
      uContact: { value: contact },
      uLut: { value: lut },
      uRegion: { value: new THREE.Vector4(...facts.region) },
      uLeaves: { value: new THREE.Vector4(...facts.leaves) },
      uWind: { value: new THREE.Vector4() },
      uSunDir: { value: new THREE.Vector3(...themes.light.sunDir) },
      uSun: { value: new THREE.Vector3() },
      uSky: { value: new THREE.Vector3() },
      uGround: { value: new THREE.Vector3() },
      uKeyAt: { value: new THREE.Vector3(...facts.key.at) },
      uKey: { value: lamp(facts.key) },
      uFillAt: { value: new THREE.Vector3(...facts.fill.at) },
      uFill: { value: lamp(facts.fill) },
      uLampR: { value: new THREE.Vector2(facts.key.r, facts.fill.r) },
      uExposure: { value: 2 ** facts.exposure },
      uLutSpec: { value: new THREE.Vector3(...facts.lut) },
      uTrack: { value: new THREE.Vector3() },
      uThumb: { value: new THREE.Vector3() },
      uLitBox: { value: new THREE.Vector4() },
      uLit: { value: new THREE.Vector4() },
      uBox: { value: v4(5) },
      uBoxZ: { value: v4(5) },
    };
    PARTS.forEach((p, i) => {
      shared.uColor.value[i].w = KIND[p.kind];
    });
    const material = (floor: boolean, extra?: THREE.ShaderMaterialParameters) =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment(PARTS.length),
        uniforms: {
          ...shared,
          uFloor: { value: floor ? 1 : 0 },
          uMove: { value: new THREE.Vector3() },
          uScale: { value: new THREE.Vector3(0, 0, 1) },
        },
        ...extra,
      });

    const root = new THREE.Group();
    const flat = { depthTest: false, depthWrite: false };
    const floor = new THREE.Mesh(floorGeometry(), material(true, flat));
    floor.renderOrder = -2;
    // Strokes blend with the floor under them. Three draws blended things last, but these lie under the
    // pieces, so they blend as an opaque material would sort.
    const strokes = new THREE.Mesh(
      strokeGeometry(),
      material(true, {
        ...flat,
        defines: { STROKES: 1 },
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneFactor,
      })
    );
    strokes.renderOrder = -1;
    root.add(floor, strokes);

    const meshes: Record<string, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>> = {};
    const boxes: Record<string, THREE.Box3> = {};
    const still = material(false);
    const model2 = model.scene.clone(true);
    model2.updateMatrixWorld(true);
    model2.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const moves = o.name === 'thumb' || (BUTTON_NAMES as readonly string[]).includes(o.name);
      o.material = moves ? material(false) : still;
      meshes[o.name] = o as (typeof meshes)[string];
      boxes[o.name] = new THREE.Box3().setFromObject(o);
    });
    root.add(model2);
    root.traverse((o) => (o.frustumCulled = false));
    return { root, meshes, boxes, shared };
  }, [model, field, contact, lut]);

  // Where everything is, on its way to where the state puts it. It starts there.
  const now = React.useRef<{
    dark: number;
    on: number;
    lit: number;
    litPiece: SceneState['lit'];
    buttons: Record<ButtonName, Record<PieceState, number>>;
  }>(null);

  // What the next frame has to draw: everything, unless only the leaves have moved since the last.
  const whole = React.useRef(true);
  const breeze = React.useRef({ t: 0, timer: 0, w: 0, h: 0 });

  React.useEffect(() => {
    whole.current = true;
    invalidate();
  }, [state, invalidate, built]);

  React.useEffect(() => {
    const wind = breeze.current;
    const canvas = gl.domElement;
    const again = () => {
      whole.current = true;
      invalidate();
    };
    // The leaves hold still while the page pans, so that nothing competes with the finger.
    const hold = () => {
      window.clearTimeout(wind.timer);
      wind.timer = window.setTimeout(invalidate, 200);
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    canvas.addEventListener('webglcontextrestored', again);
    window.addEventListener('scroll', hold, { capture: true, passive: true });
    reduced.addEventListener('change', again);
    return () => {
      canvas.removeEventListener('webglcontextrestored', again);
      window.removeEventListener('scroll', hold, { capture: true });
      reduced.removeEventListener('change', again);
      window.clearTimeout(wind.timer);
    };
  }, [gl, invalidate]);

  useFrame((_, delta) => {
    const first = !now.current;
    const weights = (s: PieceState) => ({ rest: 0, lit: 0, hover: 0, pressed: 0, [s]: 1 });
    now.current ??= {
      dark: +state.dark,
      on: +state.on,
      lit: +(state.lit !== null),
      litPiece: state.lit,
      buttons: Object.fromEntries(
        BUTTON_NAMES.map((b) => [b, weights(state.buttons[b])])
      ) as Record<ButtonName, Record<PieceState, number>>,
    };
    const n = now.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The first frame after a rest carries the whole rest as its delta.
    const dt = still ? 1e3 : Math.min(delta, 1 / 30) * 1000;
    let moving = false;
    const step = (v: number, to: number, ms: number) => {
      if (v === to) return v;
      const next = v < to ? Math.min(to, v + dt / ms) : Math.max(to, v - dt / ms);
      if (next !== to) moving = true;
      return next;
    };
    n.dark = +state.dark; // the theme changes at once, like the rest of the site
    n.on = step(n.on, +state.on, 150);
    if (state.lit && state.lit !== n.litPiece) {
      n.litPiece = state.lit;
      n.lit = 0;
    }
    n.lit = step(n.lit, +(state.lit !== null), 120);
    for (const b of BUTTON_NAMES)
      for (const s of Object.keys(n.buttons[b]) as PieceState[])
        n.buttons[b][s] = step(n.buttons[b][s], +(state.buttons[b] === s), 120);

    const { shared: u, meshes, boxes } = built;
    const { light, dark } = themes;
    const d = n.dark;
    u.uSun.value.fromArray(mix3(light.sun, dark.sun, d));
    u.uSky.value.fromArray(mix3(light.sky, dark.sky, d));
    u.uGround.value.fromArray(mix3(light.ground, dark.ground, d));
    PARTS.forEach((p, i) => {
      let c = mix3(stateColors[i][0].rest, stateColors[i][1].rest, d);
      if (p.role) {
        const w = n.buttons[p.piece as ButtonName];
        const total = w.rest + w.lit + w.hover + w.pressed;
        c = [0, 1, 2].map((k) =>
          (Object.keys(w) as PieceState[]).reduce(
            (sum, s) =>
              sum + (w[s] / total) * mix(stateColors[i][0][s][k], stateColors[i][1][s][k], d),
            0
          )
        );
      }
      u.uColor.value[i].set(c[0], c[1], c[2], KIND[p.kind]);
      u.uLook.value[i].fromArray(mix3(p.light.slice(3), p.dark.slice(3), d));
    });
    const ease = n.on * n.on * (3 - 2 * n.on);
    const slide = (key: 'track' | 'thumb') =>
      linear(
        mix3(mix3(light[key][0], dark[key][0], d), mix3(light[key][1], dark[key][1], d), ease)
      );
    u.uTrack.value.fromArray(slide('track'));
    u.uThumb.value.fromArray(slide('thumb'));

    if (n.litPiece) {
      const [x, y, w, h] =
        n.litPiece === 'checks' ? facts.checksCell : facts.pieces[n.litPiece].cell;
      u.uLitBox.value.set(x, -(y + h), x + w, -y);
    }
    u.uLit.value.set(light.lit[0], light.lit[1], light.lit[2], n.lit);

    BUTTON_NAMES.forEach((b, i) => {
      const w = n.buttons[b];
      const total = w.rest + w.lit + w.hover + w.pressed;
      const pose = (k: 0 | 1) =>
        (Object.keys(w) as PieceState[]).reduce((sum, s) => sum + (w[s] / total) * POSE[s][k], 0);
      const { c, half, r } = facts.pieces[b].body;
      const lift = pose(0);
      const k = pose(1);
      const m = meshes[b].material.uniforms;
      m.uMove.value.set(0, 0, lift);
      m.uScale.value.set(c[0], c[1], k);
      u.uBox.value[i].set(c[0], c[1], half[0] * k, half[1] * k);
      u.uBoxZ.value[i].set(r * k, boxes[b].min.z + lift, facts.body + boxes[b].min.z + lift, 1);
    });
    const thumb = boxes.thumb;
    const at = thumb.getCenter(new THREE.Vector3());
    const x = facts.thumbTravel * ease;
    meshes.thumb.material.uniforms.uMove.value.set(x, 0, 0);
    u.uBox.value[4].set(at.x + x, at.y, facts.thumbR, facts.thumbR);
    u.uBoxZ.value[4].set(facts.thumbR, thumb.min.z, thumb.max.z, 0);

    [0, 1, 2].forEach((i) => {
      const ticked = Boolean(state.checks & (1 << i));
      meshes[`check${i}-on`].visible = ticked;
      meshes[`check${i}-off`].visible = !ticked;
    });

    const b = breeze.current;
    if (!still) b.t += Math.min(delta, 0.05);
    u.uWind.value.fromArray(still ? [0, 0, 0, 0] : wind(b.t));
    const { width, height } = gl.domElement;
    const patch = !whole.current && b.w === width && b.h === height;
    if (patch) {
      const ratio = gl.getPixelRatio(); // three wants CSS pixels
      const [x, y, w, h] = leavesPatch(camera, width, height).map((v) => v / ratio);
      gl.setScissor(x, y, w, h);
    }
    gl.setScissorTest(patch);
    gl.render(scene, camera);
    Object.assign(b, { w: width, h: height });
    whole.current = moving;
    if (first) onReady();
    window.clearTimeout(b.timer);
    if (moving) invalidate();
    else if (!still) b.timer = window.setTimeout(invalidate, WIND_WAIT);
  }, 1);

  return <primitive object={built.root} />;
}

/** The exported camera. It sees the whole stage: panning moves the canvas, and draws nothing. */
function View() {
  const { set, invalidate } = useThree();
  const camera = React.useMemo(() => {
    const c = facts.camera;
    const dist = Math.hypot(c.at[0] - facts.target[0], c.at[1] - facts.target[1], c.at[2]);
    // Only a thousand or so either side of the target is ever in view: a tight range keeps depth exact.
    const cam = new THREE.PerspectiveCamera(c.fov, 1.6, dist - 1200, dist + 1500);
    const axes = [c.right, c.up, c.back].map((v) => new THREE.Vector3(...v));
    cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(axes[0], axes[1], axes[2]));
    cam.position.fromArray(c.at);
    cam.updateMatrixWorld();
    return Object.assign(cam, { manual: true as const });
  }, []);
  React.useLayoutEffect(() => {
    set({ camera });
    invalidate();
  }, [camera, set, invalidate]);
  return null;
}

// Without this, scrolling measures the canvas again and resizes it.
const RESIZE = { scroll: false };

export default function Scene({ state, onReady }: { state: SceneState; onReady: () => void }) {
  const dpr = React.useSyncExternalStore(onResize, density);
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={dpr}
      resize={RESIZE}
      // The buffer is kept because most frames redraw only the leaves' patch of it.
      gl={{ antialias: true, alpha: false, stencil: false, preserveDrawingBuffer: true }}
      style={{ pointerEvents: 'none' }}
    >
      <View />
      <React.Suspense fallback={null}>
        <Pieces state={state} onReady={onReady} />
      </React.Suspense>
    </Canvas>
  );
}

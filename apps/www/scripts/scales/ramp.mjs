/*
 * The ramp engine is a port of the generator behind radix-ui.com/colors/custom
 * (radix-ui/website app/colors/custom, MIT License, Copyright (c) 2023 WorkOS),
 * without its colorjs.io and bezier-easing dependencies.
 */
import { GRAY_SCALES, SCALES } from './radix-scales.mjs';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);

// Matrices as colorjs.io 0.5 has them, so the port lands on the same hex as the Radix generator.
const SRGB_XYZ = [
  [0.41239079926595934, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151027, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559182, 0.11919477979462598, 0.9505321522496607],
];
const XYZ_SRGB = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];
const P3_XYZ = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0, 0.04511338185890264, 1.043944368900976],
];
const XYZ_P3 = [
  [2.493496911941425, -0.9313836179191239, -0.40271078445071684],
  [-0.8294889695615747, 1.7626640603183463, 0.023624685841943577],
  [0.03584583024378447, -0.07617238926804182, 0.9568845240076872],
];
const XYZ_LMS = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_XYZ = [
  [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
  [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
  [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];
const LMS_LAB = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.4285922420485799, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];
const LAB_LMS = [
  [1, 0.3963377773761749, 0.2158037573099136],
  [1, -0.1055613458156586, -0.0638541728258133],
  [1, -0.0894841775298119, -1.2914855480194092],
];
const RGB = { srgb: [SRGB_XYZ, XYZ_SRGB], p3: [P3_XYZ, XYZ_P3] };
const D65_D50 = [
  [1.0479297925449969, 0.022946870601609652, -0.05019226628920524],
  [0.02962780877005599, 0.9904344267538799, -0.017073799063418826],
  [-0.009243040646204504, 0.015055191490298152, 0.7518742814281371],
];
const D50_D65 = [
  [0.955473421488075, -0.02309845494876471, 0.06325924320057072],
  [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323],
  [0.012314014864481998, -0.020507649298898964, 1.330365926242124],
];
const D50 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];
const [EPS, EPS3, KAPPA] = [216 / 24389, 24 / 116, 24389 / 27];
function xyzToCieLab(xyz) {
  const f = mul(D65_D50, xyz)
    .map((v, i) => v / D50[i])
    .map((v) => (v > EPS ? Math.cbrt(v) : (KAPPA * v + 16) / 116));
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
}
function cieLabToXyz([l, a, b]) {
  const fy = (l + 16) / 116;
  const [fx, fz] = [a / 500 + fy, fy - b / 200];
  const xyz = [
    fx > EPS3 ? fx ** 3 : (116 * fx - 16) / KAPPA,
    l > 8 ? fy ** 3 : l / KAPPA,
    fz > EPS3 ? fz ** 3 : (116 * fz - 16) / KAPPA,
  ];
  return mul(
    D50_D65,
    xyz.map((v, i) => v * D50[i])
  );
}

const decode = (c) =>
  Math.abs(c) <= 0.04045 ? c / 12.92 : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4;
const encode = (c) =>
  Math.abs(c) > 0.0031308 ? Math.sign(c) * (1.055 * Math.abs(c) ** (1 / 2.4) - 0.055) : 12.92 * c;
const xyzToOklab = (xyz) => mul(LMS_LAB, mul(XYZ_LMS, xyz).map(Math.cbrt));
const oklabToXyz = (lab) =>
  mul(
    LMS_XYZ,
    mul(LAB_LMS, lab).map((x) => x ** 3)
  );
const rgbToLab = (rgb, space = 'srgb') => xyzToOklab(mul(RGB[space][0], rgb.map(decode)));
const labToRgb = (lab, space = 'srgb') => mul(RGB[space][1], oklabToXyz(lab)).map(encode);
const srgbToP3 = (rgb) => mul(XYZ_P3, mul(SRGB_XYZ, rgb.map(decode))).map(encode);
const constrain = (h) => ((h % 360) + 360) % 360;

// Colours inside the engine are [L, C, H] arrays. H is NaN for an achromatic colour, as in colorjs.
const labToLch = ([l, a, b]) => [
  l,
  Math.sqrt(a ** 2 + b ** 2),
  Math.abs(a) < 0.0002 && Math.abs(b) < 0.0002
    ? NaN
    : constrain((Math.atan2(b, a) * 180) / Math.PI),
];
// colorjs.io reads an undefined hue as 0 when it converts, so leftover chroma on a grey points at hue 0.
const lchToLab = ([l, c, h]) => {
  const r = Number.isNaN(h) ? 0 : (h * Math.PI) / 180;
  return [l, c * Math.cos(r), c * Math.sin(r)];
};
const dist = (p, q) => Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
const deltaEOK = (x, y) => dist(lchToLab(x), lchToLab(y));

export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (rgb) =>
  '#' + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const hexToRgb01 = (hex) => hexToRgb(hex).map((v) => v / 255);
const hexToLch = (hex) => labToLch(rgbToLab(hexToRgb01(hex)));

export function hexToOklab(hex) {
  const [l, a, b] = rgbToLab(hexToRgb01(hex));
  return { l, a, b };
}
export function hexToOklch(hex) {
  const [l, c, h] = hexToLch(hex);
  return { l, c, h: Number.isNaN(h) ? 0 : h };
}

const inRange = (rgb, e) => rgb.every((v) => v >= -e && v <= 1 + e);

// The CSS Color 4 gamut mapping that colorjs applies when it writes a hex.
function gamutMapSrgb([l, c, h]) {
  if (l >= 1) return labToRgb([1, 0, 0]);
  if (l <= 0) return labToRgb([0, 0, 0]);
  const JND = 0.02;
  const at = (chroma) => lchToLab([l, chroma, h]);
  const clip = (lab) => labToRgb(lab).map((v) => clamp(v, 0, 1));
  let clipped = clip(at(c));
  if (dist(rgbToLab(clipped), at(c)) < JND) return clipped;
  let [min, max, minInGamut] = [0, c, true];
  while (max - min > 0.0001) {
    const chroma = (min + max) / 2;
    const lab = at(chroma);
    if (minInGamut && inRange(labToRgb(lab), 0)) {
      min = chroma;
      continue;
    }
    clipped = clip(lab);
    const e = dist(rgbToLab(clipped), lab);
    if (e >= JND) max = chroma;
    else if (JND - e < 0.0001) break;
    else [minInGamut, min] = [false, chroma];
  }
  return clipped;
}

const lchToHex = (lch) => {
  const rgb = labToRgb(lchToLab(lch));
  return rgbToHex((inRange(rgb, 0.000075) ? rgb : gamutMapSrgb(lch)).map((v) => v * 255));
};
export const oklchToHex = ({ l, c, h }) => lchToHex([l, c, h]);
export const oklchInGamut = ({ l, c, h }) => inRange(labToRgb(lchToLab([l, c, h])), 1e-5);

export function formatOklch({ l, c, h }) {
  return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
}

// APCA uses its own luminance: a plain 2.4 exponent and slightly different coefficients than WCAG 2.
const apcaY = (rgb) => {
  const [r, g, b] = rgb.map((v) => Math.sign(v) * Math.abs(v) ** 2.4);
  return 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
};
function apca(fgRgb, bgRgb) {
  const soft = (y) => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);
  const yt = soft(apcaY(fgRgb));
  const yb = soft(apcaY(bgRgb));
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const s = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}

export const ROLES = [
  'app background',
  'subtle background',
  'component background',
  'component hover',
  'component active',
  'subtle border',
  'border',
  'hover border',
  'solid fill',
  'solid fill hover',
  'low-contrast text',
  'high-contrast text',
];

export const APPEARANCES = ['light', 'dark'];
export const RADIX_DEFAULTS = {
  gray: '#8b8d98',
  backgrounds: { light: '#ffffff', dark: '#111111' },
};
const GRAY_SURFACE = {
  light: { hex: '#ffffffcc', wideGamut: 'color(display-p3 1 1 1 / 80%)' },
  dark: { hex: 'rgba(0, 0, 0, 0.05)', wideGamut: 'color(display-p3 0 0 0 / 5%)' },
};

const RADIX = Object.fromEntries(
  APPEARANCES.map((a) => [
    a,
    Object.fromEntries(
      Object.entries(SCALES[a]).map(([name, steps]) => [
        name,
        steps.map((p) => labToLch(rgbToLab(p, 'p3'))),
      ])
    ),
  ])
);
const radixGrays = (a) => Object.fromEntries(GRAY_SCALES.map((name) => [name, RADIX[a][name]]));

function cubicBezier(x1, y1, x2, y2) {
  if (x1 === y1 && x2 === y2) return (x) => x;
  const at = (t, p1, p2) => 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3;
  return (x) => {
    if (x === 0 || x === 1) return x;
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 60; i++) {
      const t = (lo + hi) / 2;
      if (at(t, x1, x2) < x) lo = t;
      else hi = t;
    }
    return at((lo + hi) / 2, y1, y2);
  };
}

function transposeProgressionStart(to, arr, curve) {
  const ease = cubicBezier(...curve);
  return arr.map((n, i) => n - (arr[0] - to) * ease(1 - i / (arr.length - 1)));
}

// colorjs.io mixes in CIE Lab by default, so the two Radix scales blend there.
function mixLab(x, y, p) {
  const [u, v] = [x, y].map((c) => xyzToCieLab(oklabToXyz(lchToLab(c))));
  return labToLch(xyzToOklab(cieLabToXyz(u.map((n, i) => n + (v[i] - n) * p))));
}

const nearest = (target, colors) =>
  colors.reduce((best, c) => (deltaEOK(target, c) < deltaEOK(target, best) ? c : best));

/*
 * Blend the two Radix scales nearest the source, where the triangle they form with it says a blend
 * lands closer than either alone, then take the source's hue and scaled chroma and ease the
 * lightness curve so step 1 meets the page background.
 */
function scaleFromColor(source, scales, background) {
  const closest = Object.entries(scales)
    .map(([name, scale]) =>
      scale
        .map((color) => ({ name, color, distance: deltaEOK(source, color) }))
        .reduce((a, b) => (b.distance < a.distance ? b : a))
    )
    .sort((a, b) => a.distance - b.distance);
  const isGray = (c) => GRAY_SCALES.includes(c.name);
  if (!closest.every(isGray) && isGray(closest[0])) while (isGray(closest[1])) closest.splice(1, 1);
  const [A, B] = closest;
  const [a, b, c] = [B.distance, A.distance, deltaEOK(A.color, B.color)];
  const cosA = (b ** 2 + c ** 2 - a ** 2) / (2 * b * c);
  const cosB = (a ** 2 + c ** 2 - b ** 2) / (2 * a * c);
  const tanC1 = cosA / Math.sin(Math.acos(cosA));
  const tanC2 = cosB / Math.sin(Math.acos(cosB));
  const ratio = Math.max(0, tanC1 / tanC2) * 0.5;
  const scale = scales[A.name].map((x, i) => mixLab(x, scales[B.name][i], ratio));
  const ratioC = source[1] / nearest(source, scale)[1];
  for (const x of scale) {
    x[1] = Math.min(source[1] * 1.5, x[1] * ratioC);
    x[2] = source[2];
  }
  const ls = scale.map((x) => x[0]);
  let next;
  if (scale[0][0] > 0.5) {
    next = transposeProgressionStart(clamp(background[0], 0, 1), [1, ...ls], [0, 2, 0, 2]).slice(1);
  } else {
    const ratioL = clamp(background[0], 0, 1) / scale[0][0];
    const ease = [1, 0, 1, 0].map((e) =>
      ratioL <= 1 ? e : ratioL > 1.5 ? 0 : Math.max(0, e * (1 - (ratioL - 1) * 3))
    );
    next = transposeProgressionStart(background[0], ls, ease);
  }
  next.forEach((l, i) => (scale[i][0] = l));
  return scale;
}

function buttonHover([l, c, h], scale) {
  const hover = [
    l > 0.4 ? l - 0.03 / (l + 0.1) : l + 0.03 / (l + 0.1),
    l > 0.4 && !Number.isNaN(h) ? c * 0.93 : c,
    h,
  ];
  const donor = nearest(hover, scale);
  return [hover[0], donor[1], donor[2]];
}

const WHITE = [1, 0, 0];
const textOn = (lch) =>
  Math.abs(apca(labToRgb(lchToLab(lch)), labToRgb(WHITE))) < 40
    ? [0.25, Math.max(0.08 * lch[1], 0.04), lch[2]]
    : WHITE;

function accentScale(appearance, seedHex, background, grays, pin) {
  const source = hexToLch(seedHex);
  const scale =
    seedHex === '#000000' || seedHex === '#ffffff'
      ? grays.map((x) => [...x])
      : scaleFromColor(source, RADIX[appearance], background);
  const step9 = !pin && deltaEOK(source, scale[0]) * 100 < 25 ? scale[8] : source;
  scale[8] = step9;
  scale[9] = buttonHover(step9, scale);
  const cap = Math.max(scale[8][1], scale[7][1]);
  for (const i of [10, 11]) scale[i][1] = Math.min(cap, scale[i][1]);
  return { scale, contrast: textOn(step9) };
}

const toPrecision4 = (n) => {
  if (n === 0) return 0;
  const int = Math.trunc(n);
  const m = 10 ** (4 - (int ? Math.trunc(Math.log10(Math.abs(int))) + 1 : 0));
  return Math.floor(n * m + 0.5) / m;
};
const num = (n) => (Number.isNaN(n) ? 'none' : String(toPrecision4(n)));
const wideGamut = ([l, c, h]) => `oklch(${+(l * 100).toFixed(1)}% ${num(c)} ${num(h)})`;
const roundedWideGamut = ([l, c, h]) => [
  +(l * 100).toFixed(1) / 100,
  toPrecision4(c),
  toPrecision4(h),
];

const clampOr0 = (n, hi) => (Number.isNaN(n) ? 0 : clamp(n, 0, hi));

// The fewest-pixels alpha colour that composites over the background to the target, as Radix computes it.
function alphaOver(target, background, rgbPrecision, alphaPrecision, targetAlpha) {
  const t = target.map((c) => Math.round(c * rgbPrecision));
  const b = background.map((c) => Math.round(c * rgbPrecision));
  const desired = t.some((x, i) => x > b[i]) ? rgbPrecision : 0;
  const alphas = t.map((x, i) => (x - b[i]) / (desired - b[i]));
  if (!targetAlpha && alphas.every((a) => a === alphas[0]))
    return [...t.map(() => desired / rgbPrecision), alphas[0]];
  const A =
    clampOr0(Math.ceil((targetAlpha ?? Math.max(...alphas)) * alphaPrecision), alphaPrecision) /
    alphaPrecision;
  const rgb = t.map((x, i) => {
    let v = Math.ceil(clampOr0(((b[i] * (1 - A) - x) / A) * -1, rgbPrecision));
    const blended = Math.round(b[i] * (1 - A)) + Math.round(v * A);
    if ((desired === 0 ? x <= b[i] : x >= b[i]) && x !== blended) v += x > blended ? 1 : -1;
    return v / rgbPrecision;
  });
  return [...rgb, A];
}

const alphaSrgb = (hex, bgHex, targetAlpha) => {
  const [r, g, b, a] = alphaOver(hexToRgb01(hex), hexToRgb01(bgHex), 255, 255, targetAlpha);
  return (
    rgbToHex([r, g, b].map((v) => v * 255)) +
    (a < 1
      ? clamp(Math.round(a * 255), 0, 255)
          .toString(16)
          .padStart(2, '0')
      : '')
  );
};
const alphaP3 = (p3, bgHex, targetAlpha) => {
  const [r, g, b, a] = alphaOver(p3, srgbToP3(hexToRgb01(bgHex)), 255, 1000, targetAlpha);
  return `color(display-p3 ${[r, g, b].map((v) => num(clamp(v, 0, 1))).join(' ')}${a < 1 ? ` / ${num(a)}` : ''})`;
};

function describe(scale, bgHex) {
  return scale.map((lch, i) => {
    const hex = lchToHex(lch);
    return {
      step: i + 1,
      role: ROLES[i],
      hex,
      oklch: formatOklch(hexToOklch(hex)),
      pinned: false,
      wideGamut: wideGamut(lch),
      alpha: alphaSrgb(hex, bgHex),
      alphaWideGamut: alphaP3(srgbToP3(hexToRgb01(hex)), bgHex),
    };
  });
}

/*
 * A ramp without seedHex is the neutral: Radix's gray scale for the gray seed. Every other ramp is
 * Radix's accent scale for its seed. Both are built once per appearance against that background.
 */
export function buildRamp({
  name,
  seedHex,
  seedOrigin = 'measured',
  pin = false,
  gray = RADIX_DEFAULTS.gray,
  backgrounds = RADIX_DEFAULTS.backgrounds,
}) {
  const ramp = {
    name,
    seed: seedHex ?? gray,
    seedOrigin,
    contrast: {},
    surface: {},
    appearance: {},
  };
  for (const a of APPEARANCES) {
    const bgHex = backgrounds[a];
    const background = hexToLch(bgHex);
    const grays = scaleFromColor(hexToLch(gray), radixGrays(a), background);
    if (!seedHex) {
      ramp.appearance[a] = describe(grays, bgHex);
      ramp.contrast[a] = '#ffffff';
      ramp.surface[a] = GRAY_SURFACE[a];
      continue;
    }
    const { scale, contrast } = accentScale(a, seedHex, background, grays, pin);
    ramp.appearance[a] = describe(scale, bgHex).map((s) => ({
      ...s,
      pinned: s.step === 9 && seedOrigin === 'measured' && s.hex === seedHex,
    }));
    ramp.contrast[a] = lchToHex(contrast);
    const surfaceAlpha = a === 'light' ? 0.8 : 0.5;
    ramp.surface[a] = {
      hex: alphaSrgb(ramp.appearance[a][1].hex, bgHex, surfaceAlpha),
      wideGamut: alphaP3(labToRgb(lchToLab(roundedWideGamut(scale[1])), 'p3'), bgHex, surfaceAlpha),
    };
  }
  return ramp;
}

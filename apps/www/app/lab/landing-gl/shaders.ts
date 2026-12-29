// Light for the landing scene, matched to its Cycles render. Every surface is flat on the floor or just
// above it, so sun and sky are baked from above into two maps (see scene/gl.py), and the rest, the lamps'
// falloff, highlights and the moving pieces' own shadows, is worked out here. Units are Blender's: 1 mm.

export const vertex = /* glsl */ `
#ifdef STROKES
attribute vec4 stroke;  // along, across, half width, 1 if dashed. A mark: x, y from its centre, and 0
attribute float part;
flat varying float vDashed;
flat varying float vHalf;
varying vec2 vStroke;
#define _part part
#else
attribute float _part;
#endif
uniform vec3 uMove;   // how far the piece is moved
uniform vec3 uScale;  // about uPivot: x, y, scale
varying vec3 vP;
varying vec3 vN;
flat varying int vPart;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  p.xy = (p.xy - uScale.xy) * uScale.z + uScale.xy;
  p.xyz += uMove;
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  vPart = int(_part + 0.5);
#ifdef STROKES
  vStroke = stroke.xy;
  vHalf = stroke.z;
  vDashed = stroke.w;
#endif
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

export const fragment = (parts: number) => /* glsl */ `
precision highp float;
precision highp int;
#define PARTS ${parts}
uniform vec4 uColor[PARTS];   // linear colour, and the kind of part
uniform vec3 uLook[PARTS];    // roughness, coat, specular
uniform int uFloor;           // 1 for what lies in the floor: it takes the pieces' shadows
uniform sampler2D uField, uContact, uLut;
uniform vec4 uRegion;
uniform vec4 uLeaves;         // where the leaves' shadow falls: x0, y0, x1, y1
uniform vec4 uWind;           // the branch's swing in radians, its leaves' flutter in mm, and its two phases
uniform vec3 uSunDir, uSun, uSky, uGround;
uniform vec3 uKeyAt, uKey, uFillAt, uFill;
uniform vec2 uLampR;
uniform float uExposure;
uniform vec3 uLutSpec;        // size, and the log2 range
uniform vec3 uTrack;          // the switch track now
uniform vec3 uThumb;
uniform vec4 uLitBox;         // the lit cell: x0, y0, x1, y1
uniform vec4 uLit;            // its guides' colour, and how lit
uniform vec4 uBox[5];         // moving casters: centre, half size
uniform vec4 uBoxZ[5];        // corner radius, bottom, top, 1 if it falls on the floor
varying vec3 vP;
varying vec3 vN;
flat varying int vPart;
#ifdef STROKES
flat varying float vDashed;
flat varying float vHalf;
varying vec2 vStroke;
#endif

const float PI = 3.14159265;

float roundBox(vec2 p, vec4 b, float r) {
  vec2 q = abs(p - b.xy) - b.zw + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// Sun through the leaves. The branch swings about its root, the box's top right corner, and its leaves
// flutter, more towards the tip.
float leaves(vec2 at, vec2 size) {
  vec2 root = uLeaves.zw;
  vec2 q = at - root;
  float out01 = clamp(length(q) / length(uLeaves.zw - uLeaves.xy), 0.0, 1.0);
  q += uWind.x * out01 * vec2(-q.y, q.x);
  q += uWind.y * out01 * vec2(sin(uWind.z + q.x * 0.045 + q.y * 0.02), sin(uWind.w - q.x * 0.03 + q.y * 0.05));
  float s = texture2D(uField, (root + q - uRegion.xy) / size).b;
  return s * s;
}

// The moving pieces' shadows: each is a slab, so its shadow is its outline swept along the sun.
void movers(vec3 p, bool onFloor, inout float sun, inout float sky) {
  vec2 slope = uSunDir.xy / uSunDir.z;
  float px = max(length(fwidth(p.xy)) * 0.5, 0.05);
  for (int i = 0; i < 5; i++) {
    vec4 z = uBoxZ[i];
    if ((z.w > 0.5) != onFloor) continue;
    vec4 b = uBox[i];
    if (any(greaterThan(abs(p.xy - b.xy), b.zw + 8.0))) continue;
    float d = 1e3;
    for (int k = 0; k < 5; k++) d = min(d, roundBox(p.xy + slope * (mix(z.y, z.z, float(k) / 4.0) - p.z), b, z.x));
    sun *= smoothstep(-px, px, d);
    float e = max(roundBox(p.xy, b, z.x), 0.0);
    float h = z.z - p.z;
    // Sky hidden behind a wall of height h, seen from e away.
    sky *= 1.0 - 0.5 * (1.0 - e / sqrt(e * e + h * h)) * smoothstep(3.0, 0.0, z.y - p.z);
  }
}

#ifdef STROKES
// How much of the pixel the stroke covers, worked out rather than sampled: most are thinner than a pixel.
float dashed(float x) { return floor(x / 6.0) * 3.0 + min(mod(x, 6.0), 3.0); }
float coverage() {
  vec2 px = max(vec2(length(vec2(dFdx(vStroke.x), dFdy(vStroke.x))), length(vec2(dFdx(vStroke.y), dFdy(vStroke.y)))), 1e-3);
  float c = max(min(vStroke.y + px.y * 0.5, vHalf) - max(vStroke.y - px.y * 0.5, -vHalf), 0.0) / px.y;
  if (vDashed > 0.5) c *= (dashed(vStroke.x + px.x * 0.5) - dashed(vStroke.x - px.x * 0.5)) / px.x;
  return c;
}
#endif

vec2 envBrdf(float rough, float nv) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  return vec2(-1.04, 1.04) * a + r.zw;
}

float ggx(vec3 N, vec3 V, vec3 L, float rough, float f0) {
  vec3 H = normalize(L + V);
  float nl = max(dot(N, L), 0.0), nv = max(dot(N, V), 1e-3), nh = max(dot(N, H), 0.0);
  float a = rough * rough, a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  float vis = 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2), 1e-5);
  float f = f0 + (1.0 - f0) * pow(1.0 - max(dot(V, H), 0.0), 5.0);
  return a2 / (PI * d * d) * vis * f * nl;
}

vec3 tone(vec3 c) {
  float n = uLutSpec.x;
  vec3 t = clamp((log2(max(c, 1e-6)) - uLutSpec.y) / (uLutSpec.z - uLutSpec.y), 0.0, 1.0) * (n - 1.0);
  float b = min(floor(t.b), n - 2.0);
  vec2 uv = vec2((t.r + 0.5) / n, (t.g + 0.5) / (n * n));
  return mix(texture2D(uLut, uv + vec2(0.0, b / n)).rgb, texture2D(uLut, uv + vec2(0.0, (b + 1.0) / n)).rgb, t.b - b);
}

void main() {
  vec3 color = uColor[vPart].rgb;
  float kind = uColor[vPart].a;
  vec3 look = uLook[vPart];
  float ring = 1.0;
  float alpha = 1.0;
#ifdef STROKES
  if (vHalf > 0.0) alpha = coverage();
  else {
    float d = roundBox(vStroke, vec4(0.0, 0.0, 3.5, 3.5), 0.6);
    float px = max(length(vec2(dFdx(d), dFdy(d))), 1e-3);
    alpha = clamp(0.5 - d / px, 0.0, 1.0);
    ring = max(min(d + px * 0.5, 0.0) - max(d - px * 0.5, -0.8), 0.0) / px / max(alpha, 1e-3);
  }
#endif
  if (kind == 1.0) {
    vec2 at = vP.xy;
#ifdef STROKES
    if (vHalf == 0.0) at -= vStroke;  // a mark is lit whole
#endif
    vec2 in0 = step(uLitBox.xy - 0.6, at) * step(at, uLitBox.zw + 0.6);
    color = mix(color, uLit.rgb, in0.x * in0.y * uLit.a);
    color = mix(uGround, color, min(ring, 1.0));
    look = mix(uLook[PARTS - 4], look, min(ring, 1.0));  // the ground, first of the floor's four parts
  }
  if (kind == 2.0) color = uTrack;
  if (kind == 3.0) color = uThumb;

  vec3 V = normalize(cameraPosition - vP);
  vec3 N = uFloor == 1 ? vec3(0.0, 0.0, 1.0) : normalize(vN);

  vec2 size = uRegion.zw - uRegion.xy;
  // Light reaches a raised point where it would have met the floor: slide along the sun.
  vec2 at0 = vP.xy - uSunDir.xy / uSunDir.z * vP.z;
  vec2 field = texture2D(uField, (at0 - uRegion.xy) / size).rg;
  float sun = field.r * field.r * leaves(at0, size), sky = field.g * field.g;
  if (uFloor == 1) {
    vec2 c = texture2D(uContact, (vP.xy - uRegion.xy) / size).rg;
    sun *= c.r * c.r;
    sky *= c.g * c.g;
    movers(vP, true, sun, sky);
  } else if (kind == 2.0) movers(vP, false, sun, sky);

  vec3 toKey = uKeyAt - vP, toFill = uFillAt - vP;
  float dk = length(toKey), df = length(toFill);
  toKey /= dk; toFill /= df;
  vec3 aimK = normalize(uKeyAt - vec3(620.0, -380.0, 0.0)), aimF = normalize(uFillAt - vec3(620.0, -380.0, 0.0));
  vec3 key = uKey * max(dot(toKey, aimK), 0.0) / (dk * dk + uLampR.x * uLampR.x) * sky;
  vec3 fill = uFill * max(dot(toFill, aimF), 0.0) / (df * df + uLampR.y * uLampR.y) * sky;
  vec3 sunL = uSun * sun;

  // What the floor throws back up, for sides that face it.
  float up = N.z * 0.5 + 0.5;
  vec3 floorL = uGround * (uSun * uSunDir.z / PI + uSky + (key * toKey.z + fill * toFill.z) / PI);
  vec3 E = sunL * max(dot(N, uSunDir), 0.0) + key * max(dot(N, toKey), 0.0) + fill * max(dot(N, toFill), 0.0);
  vec3 ambient = mix(floorL, uSky * sky, up);

  float nv = max(dot(N, V), 1e-3);
  vec3 R = reflect(-V, N);
  vec3 env = mix(floorL, uSky * sky, smoothstep(-0.1, 0.1, R.z));
  float f0 = 0.08 * look.z;
  vec2 ab = envBrdf(look.x, nv);
  float baseSpec = f0 * ab.x + ab.y * min(look.z * 2.0, 1.0);
  // The lamps are wide: their highlights are too.
  float rk = min(1.0, sqrt(look.x * look.x + uLampR.x / (2.0 * dk))), rf = min(1.0, sqrt(look.x * look.x + uLampR.y / (2.0 * df)));
  vec3 spec = env * baseSpec + sunL * ggx(N, V, uSunDir, look.x, f0) + key * ggx(N, V, toKey, rk, f0) + fill * ggx(N, V, toFill, rf, f0);
  // Cycles gives back the light a rough surface bounces between its own facets, which this GGX loses.
  // Fitted to its render, light by light: 1.36 at the floor's roughness of 0.7.
  spec *= 1.0 + 1.5 * pow(look.x, 4.0);
  vec3 outL = color * (E / PI + ambient) * (1.0 - baseSpec) + spec;

  if (look.y > 0.0) {
    vec2 cab = envBrdf(0.25, nv);
    float coat = 0.04 * cab.x + cab.y;
    vec3 cs = env * coat + sunL * ggx(N, V, uSunDir, 0.25, 0.04)
      + key * ggx(N, V, toKey, sqrt(0.0625 + uLampR.x / (2.0 * dk)), 0.04) + fill * ggx(N, V, toFill, sqrt(0.0625 + uLampR.y / (2.0 * df)), 0.04);
    outL = mix(outL, outL * (1.0 - coat) + cs, look.y);
  }

  vec3 c = tone(outL * uExposure);
  // Noise under one step of 8-bit colour, so the soft shadows don't band.
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  gl_FragColor = vec4(c, alpha);
}`;

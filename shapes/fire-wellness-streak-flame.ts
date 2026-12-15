// Shapes for fire.wellness-streak-flame: a small open brass tinderbox with a dark flint chunk and dry curl
// of tinder, a curved steel striker drawn down the flint edge, and the settled orange ember glow & first
// teardrop flame kindled where the first spark lands.
//
// All constructs are strictly WGSL-portable (no discard, while, break, isnan, isinf, or loops > 8 steps).
import { defineShape } from '../core/define.ts';

const OVER_GLSL = `
vec4 tinderOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/** Open round brass tinderbox seen at a shallow 3/4 view, holding a flint chip on the left and a dry curl of tinder. */
export const brassTinderbox = defineShape({
  name: 'brass-tinderbox',
  about:
    'A small open round brass tinderbox with a gleaming c0/c2 brass rim, deep c1 recessed dish, faceted flint ' +
    'chunk on the left, and a dry spiral curl of tinder inside.',
  params: {
    /** Scale of the dry tinder curl inside the dish (0.6..1.45). */
    curl: 1.0,
    /** Warm lighting reflected inside the dish once the ember catches (0..1.8). */
    warmth: 0.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
// Exact signed distance to a segment AB.
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float warm = clamp(p_warmth, 0.0, 2.0);
  float curlSc = clamp(p_curl, 0.55, 1.55);

  // Dish sits slightly below centre so the spark shower and budding flame have ample room above.
  vec2 p = uv - vec2(0.0, -0.15);

  // 3/4 oval tinderbox: outer brass cylindrical wall + rolled brass lip + recessed circular interior well.
  vec2 dishScale = vec2(0.82, 0.50);
  vec2 baseP = p - vec2(0.0, -0.15);
  float dBase = (length(baseP / dishScale) - 1.0) * 0.50;
  float dTop = (length(p / dishScale) - 1.0) * 0.50;
  // Side cylinder skirt connecting top rim and bottom rim.
  vec2 sideQ = vec2(abs(p.x) - dishScale.x, abs(p.y + 0.075) - 0.075);
  float dSkirt = max(sideQ.x, sideQ.y);
  float dBoxOuter = min(min(dTop, dBase), max(dSkirt, p.y));

  float outerA = fillw(dBoxOuter, 0.42);
  if (outerA < 0.002) return vec4(0.0);

  // Metallic brass side wall shading: rich burnished c1 exterior skirt catching c0/c2 specular highlights.
  float sheen = 0.5 + 0.5 * cos(p.x * 3.6 - 0.9);
  vec3 wallCol = mix(c1 * 0.76, c0, 0.32 * sheen);
  wallCol = mix(wallCol, c2, pow(sheen, 2.4) * 0.42);
  wallCol *= mix(0.78, 1.04, smoothstep(-0.66, 0.08, p.y));
  vec4 outCol = vec4(inked(wallCol, dBoxOuter), outerA);

  // Rolled brass top rim ring (bright c0 + gleaming c2 bevel).
  vec2 innerScale = dishScale * vec2(0.83, 0.79);
  float dWell = (length(p / innerScale) - 1.0) * 0.46;
  float dRimBand = max(dTop, -dWell);
  float rimA = fillw(dRimBand, 0.26);
  float rimSheen = 0.5 + 0.5 * sin(atan(p.y, p.x) * 2.0 + 1.1);
  vec3 rimCol = mix(c0 * 0.90, c2, 0.42 + 0.46 * rimSheen);
  // Inner rim catches warm glow from the ember on the right.
  float emberNear = 1.0 - smoothstep(0.15, 0.95, length(p - vec2(0.20, 0.04)));
  rimCol = mix(rimCol, clamp(c0 * 1.15, 0.0, 1.0), emberNear * warm * 0.35);
  outCol = tinderOver(vec4(inked(rimCol, dRimBand * 1.15), rimA), outCol);

  // Recessed interior well of the tinderbox: rich burnished c1 floor so bright white sparks and orange ember
  // pop crisply while keeping full secondary colour saturation on both dark and light backdrops.
  float wellA = fillw(dWell, 0.25);
  float floorGrad = smoothstep(-0.34, 0.34, p.y);
  vec3 wellCol = mix(c1 * 0.72, c1 * 0.50, floorGrad);
  // Subtle warm spill painted onto the brass dish floor around the tinder curl once lit.
  float floorWarm = (1.0 - smoothstep(0.05, 0.62, length((p - vec2(0.18, 0.02)) * vec2(0.85, 1.25)))) * warm;
  wellCol = mix(wellCol, mix(c0, c2, 0.28), clamp(floorWarm * 0.55, 0.0, 0.74));
  outCol = tinderOver(vec4(wellCol, wellA), outCol);

  // Faceted flint chunk perched inside the left side of the tinderbox.
  vec2 fp = (p - vec2(-0.35, 0.08)) * rot2(0.28);
  float dFlint = max(
    max(abs(fp.x) - 0.16, abs(fp.y) - 0.115),
    dot(fp, vec2(0.76, 0.65)) - 0.135
  ) - 0.018;
  float flintA = fillw(dFlint, 0.2) * wellA;
  float flintEdge = 1.0 - smoothstep(0.0, 0.05, abs(fp.x - 0.09 + fp.y * 0.4));
  vec3 flintCol = mix(c1 * 0.62, c1 * 0.92, smoothstep(-0.08, 0.08, fp.y));
  flintCol = mix(flintCol, c2, flintEdge * 0.58);
  outCol = tinderOver(vec4(inked(flintCol, dFlint * 1.4), flintA), outCol);

  // Dry curl of tinder (smooth 8-segment organic coiled dry fibre nest resting right-of-centre).
  vec2 tp = (p - vec2(0.18, -0.01)) / curlSc;
  float dCurl = 1e4;
  vec2 prev = vec2(-0.22, -0.04);
  for (int i = 0; i < 8; i++) {
    float fi = float(i + 1) / 8.0;
    float ang = -2.75 + fi * 5.65;
    float rad = mix(0.22, 0.045, fi) + 0.014 * sin(ang * 2.5);
    vec2 next = vec2(cos(ang) * rad * 1.18, sin(ang) * rad * 0.72);
    float dS = sdSeg(tp, prev, next) - mix(0.044, 0.026, fi);
    dCurl = min(dCurl, dS);
    prev = next;
  }
  float dCurlUv = dCurl * curlSc;
  float curlA = fillw(dCurlUv, 0.18) * wellA;
  // Crisp dry straw / char fibre tone: c2 highlight along top fibres, c0/c1 warm body underneath.
  float fibreTop = smoothstep(-0.08, 0.12, tp.y);
  vec3 curlCol = mix(c1 * 0.56, mix(c0, c2, 0.68), 0.48 + 0.52 * fibreTop);
  // Warm glow catches the centre of the curl as the spark lands.
  float catchZone = (1.0 - smoothstep(0.02, 0.24, length(tp))) * warm;
  curlCol = mix(curlCol, clamp(mix(c0, c2, 0.4) * 1.18, 0.0, 1.0), clamp(catchZone * 0.75, 0.0, 0.92));
  outCol = tinderOver(vec4(inked(curlCol, dCurlUv * 1.45), curlA), outCol);

  return outCol;
}`,
});

/** Curved blacksmith steel striker drawn briskly down the flint edge. */
export const steelStriker = defineShape({
  name: 'steel-striker',
  about:
    'A curved steel fire-striker sweeping down a flint edge: bright c0 cutting bevel, c1 metallic glint and ' +
    'sweep streak, c2 forged steel spine.',
  params: {
    /** Progress along the downward strike motion (0 poised .. 0.45 contact .. 1 follow-through). */
    prog: 0.5,
    /** Strike vigour multiplier affecting sweep glint length (0.55..1.65). */
    force: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float t = clamp(p_prog, 0.0, 1.0);
  float force = clamp(p_force, 0.4, 2.0);

  // Striker sweeps downward along the flint face from upper-left to lower-left-centre.
  vec2 pos = mix(vec2(-0.54, 0.44), vec2(-0.24, -0.08), t);
  float ang = mix(0.62, -0.42, t);
  vec2 q = rot2(-ang) * (uv - pos);

  // Forged C-shaped steel fire-striker: sturdy striking bar on the right + rounded curled C-handle on the left.
  vec2 barQ = abs(q - vec2(0.075, 0.0)) - vec2(0.052, 0.18);
  float dBar = length(max(barQ, 0.0)) + min(max(barQ.x, barQ.y), 0.0) - 0.018;

  // Curled C-handle behind the striking bar.
  vec2 loopP = q - vec2(-0.02, 0.0);
  float rLoop = length(loopP * vec2(1.0, 0.9));
  float dRing = abs(rLoop - 0.155) - 0.036;
  float dHandle = max(dRing, loopP.x - 0.06);
  float dSteel = min(dBar, dHandle);

  float steelA = fillw(dSteel, 0.20);

  // Kinetic motion gleam trailing upward along the strike arc right during contact.
  float contact = sin(clamp(t, 0.0, 1.0) * 3.1415926);
  vec2 trailP = uv - mix(vec2(-0.50, 0.38), pos, 0.5);
  vec2 dir = normalize(vec2(0.30, -0.52));
  vec2 perp = vec2(-dir.y, dir.x);
  float along = dot(trailP, dir);
  float across = abs(dot(trailP, perp));
  float trailLen = (0.20 + 0.14 * force) * contact;
  float dTrail = max(across - (0.024 + 0.014 * S), abs(along) - trailLen);
  float trailA = max(fillw(dTrail, 0.25) * (0.48 + 0.32 * S), (1.0 - S) * EDGE * 0.58 * halo(max(dTrail, 0.0), 0.07)) * contact;

  // Metallic shading: bright c0 bevel along the cutting edge, c1 metallic highlight, c2 deep steel spine.
  float bevel = smoothstep(-0.02, 0.09, q.x);
  vec3 steelCol = mix(c2 * 0.55, c1, 0.45 + 0.40 * bevel);
  steelCol = mix(steelCol, c0, smoothstep(0.04, 0.10, q.x) * (0.65 + 0.35 * contact));
  steelCol = inked(steelCol, dSteel * 1.35);

  float a = max(steelA, trailA);
  if (a < 0.002) return vec4(0.0);
  vec3 col = mix(mix(c1, c0, 0.55), steelCol, steelA);
  return vec4(col, a);
}`,
});

/** Settled orange ember glow & budding first teardrop flame on the dry curl of tinder. */
export const tinderEmberGlow = defineShape({
  name: 'tinder-ember-glow',
  about:
    'One warm orange glow settling on the tinder curl with a budding teardrop streak flame: c0 warm orange ' +
    'flame body, c1 white-hot heart, c2 golden corona and lit tinder aura.',
  params: {
    /** Radiance and breadth of the ember glow (0.45..1.75). */
    warmth: 1.0,
    /** Height of the budding first teardrop flame (0.5..1.65). */
    flameHeight: 1.0,
    /** Growth/settle envelope (0..1). */
    life: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** 1 for reduced motion (no flame sway). */
    calm: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
// Polynomial smooth minimum for organic flame-to-ember blending.
float kilnSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float env = clamp(p_life, 0.0, 1.0);
  if (env < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float warm = clamp(p_warmth, 0.35, 2.0);
  float fh = clamp(p_flameHeight, 0.4, 1.9);
  float calm = clamp(p_calm, 0.0, 1.0);

  // Subtle gentle breathing sway once settled.
  float sway = (1.0 - calm) * 0.05 * sin(U * TURN * 2.0) * smoothstep(-0.02, 0.48, uv.y);
  float breath = 1.0 + (1.0 - calm) * 0.05 * cos(U * TURN * 2.0);

  // 1. Settled glowing ember bed resting right on the tinder curl (slightly wide warm oval).
  float emberR = (0.16 + 0.065 * warm) * env * breath;
  vec2 ep = (uv - vec2(0.0, 0.01 * env)) / max(vec2(emberR * 1.22, emberR * 0.76), vec2(1e-4));
  float dEmber = (length(ep) - 1.0) * emberR * 0.85;

  // 2. Smooth organic teardrop flame: round glowing belly narrowing gracefully into a flickering tip.
  float fH = (0.36 + 0.14 * fh) * env * breath;
  float fW = (0.155 + 0.045 * warm) * env;
  float ny = clamp((uv.y + 0.05 * env) / max(fH, 1e-4), 0.0, 1.0);
  float tipCurve = sway * ny * ny;
  vec2 fp = vec2(uv.x - tipCurve, uv.y);
  // Organic teardrop radius curve: full rounded belly around ny = 0.25, curving inward to a smooth tip at ny = 1.
  float profile = sin(clamp(ny, 0.0, 1.0) * 3.1415926);
  float belly = pow(max(profile, 0.0), 0.65) * (1.15 - 0.55 * ny);
  float rad = max(fW * belly, 0.008 * env);
  float dCap = max(-uv.y - 0.05 * env, uv.y - fH);
  float dFlame = max(abs(fp.x) - rad, dCap);
  // Smooth organic join between ember bed and teardrop belly (no horizontal crease).
  float dTotal = kilnSmin(dEmber, dFlame, 0.075 * env);

  // Outer warm glow halo: soft radiant bloom in c0/c2 on soft themes; crisp warm c0 rim on flat themes so
  // the settled teardrop reads unmistakably as warm fire rather than an accent-coloured shell.
  float haloR = (0.38 + 0.18 * warm) * env;
  float haloSoft = (1.0 - S) * EDGE * clamp(0.48 * warm, 0.22, 0.78) * halo(max(dTotal, 0.0), haloR);
  float dCorona = dTotal - (0.036 + 0.020 * warm) * env;
  float coronaA = S * fillw(dCorona, 0.25);

  vec3 haloCol = mix(mix(c0, c2, 0.32), c0, S);
  vec4 outCol = vec4(haloCol, max(haloSoft, coronaA));

  // Main orange flame & ember body (c0), warming subtly toward c2 at the upper flame crest.
  float bodyA = fillw(dTotal, 0.20);
  vec3 bodyCol = mix(c0, mix(c0, c2, 0.35), smoothstep(0.35, 0.96, ny));
  outCol = tinderOver(vec4(inked(bodyCol, dTotal * 1.25), bodyA), outCol);

  // Bright incandescent heart right where the first spark caught on the tinder (c1).
  float heartR = emberR * 0.62;
  vec2 hp = (uv - vec2(sway * 0.35, 0.10 * fH)) / max(vec2(heartR * 0.92, heartR * 1.38), vec2(1e-4));
  float dHeart = (length(hp) - 1.0) * heartR;
  float heartA = fillw(dHeart, 0.20);
  outCol = tinderOver(vec4(c1, heartA), outCol);

  return outCol;
}`,
});

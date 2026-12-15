import { defineShape } from '../core/define.ts';

/**
 * Forward-lunging dash afterimage silhouette facing +x.
 * c0: main leading body colour, c1: trailing plume and lower stride shade, c2: leading-edge speed rim.
 */
export const dashGhost = defineShape({
  name: 'dash-ghost',
  about: 'A crisp forward-lunging dash afterimage silhouette with swept heron plumes and a bright leading speed rim.',
  thin: '',
  params: {
    lean: 0.48,
    rim: 0.9,
    erode: 0,
    bloom: 1,
    plume: 1,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b, float r0, float r1) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r0, r1, h);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  // Forward lunge shear: upper body leans dynamically along +x with p_lean.
  vec2 p = vec2(uv.x - uv.y * p_lean * 0.42, uv.y);

  // Sculptural leaning chest, cloak-shoulders, and waist wedge.
  float torso = sdSeg(p, vec2(-0.08, -0.16), vec2(0.16, 0.26), 0.18, 0.235);
  // Crisp forward-set head with swept aerodynamic brow crest.
  float head = sdSeg(p, vec2(0.14, 0.48), vec2(0.32, 0.53), 0.155, 0.105);

  // Twin swept-back aerodynamic wing/scarf plumes tapering cleanly along -x.
  float tailReach = 0.48 + 0.24 * p_plume;
  float upperPlume = sdSeg(p, vec2(0.12, 0.30), vec2(-tailReach, 0.36 - p_lean * 0.16), 0.15, 0.04);
  float lowerPlume = sdSeg(p, vec2(-0.04, 0.02), vec2(-tailReach - 0.06, -0.05 - p_lean * 0.10), 0.14, 0.036);

  // Strong forward-driving knee/stride leg and extended push-off trailing leg.
  float frontLeg = sdSeg(p, vec2(0.05, -0.14), vec2(0.32, -0.62), 0.135, 0.06);
  float backLeg = sdSeg(p, vec2(-0.10, -0.16), vec2(-0.46, -0.62), 0.125, 0.055);

  float d = smin(torso, head, 0.085);
  d = smin(d, upperPlume, 0.085);
  d = smin(d, lowerPlume, 0.085);
  d = smin(d, frontLeg, 0.075);
  d = smin(d, backLeg, 0.075);

  // Smooth aerodynamic horizontal slice erosion as the afterimage dissolves.
  float bands = 0.5 + 0.5 * sin(uv.y * 22.0 + SEED * 6.2831853);
  d += p_erode * (0.24 + 0.12 * bands);

  // Drop sub-pixel scraps cleanly on flat/pixel themes so no lone dot lingers.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minThick = step(p_erode, 0.96) * step(0.45 * px, max(0.0, 0.25 - p_erode * 0.25));
  // fillw(d, 0.42) keeps the limb silhouette crisp in soft themes while staying hard-cut in toon and pixel.
  float cov = fillw(d, 0.42) * minThick;
  float glowA = EDGE * 0.38 * p_bloom * halo(max(d, 0.0), 0.13) * minThick;
  float a = max(cov, glowA);

  // Body colour gradient from c0 (front/upper) to c1 (trailing plumes/lower), with crisp c2 leading speed rim.
  float trailMix = clamp(0.48 - p.x * 0.76 - p.y * 0.12, 0.0, 1.0);
  float rimBand = smoothstep(-0.16, -0.01, d) * smoothstep(-0.14, 0.32, p.x);
  vec3 body = mix(c0, c1, trailMix);
  body = mix(body, c2, clamp(rimBand * p_rim, 0.0, 1.0));
  vec3 haloCol = mix(c0, c2, 0.35);

  return vec4(mix(haloCol, inked(body, d), cov), a);
}`,
});

/**
 * Aerodynamic sonic launch chevron / push-off bow wave pointing along +x.
 * c0: body colour, c1: trailing shade, c2: hot leading edge.
 */
export const dashChevron = defineShape({
  name: 'dash-chevron',
  about: 'A tapered speed chevron bow wave pointing along +x for dash launch bursts.',
  params: {
    pos: 0.25,
    sweep: 0.72,
    width: 0.24,
    height: 0.86,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float h = max(p_height, 0.08);
  float vy = abs(uv.y) / h;
  float taper = clamp(1.0 - vy * vy, 0.0, 1.0);
  float halfW = p_width * 0.5 * taper;
  float curveX = p_pos - p_sweep * vy * vy;

  float dx = abs(uv.x - curveX) - halfW;
  float dy = abs(uv.y) - h;
  float d = max(dx, dy);

  float vis = step(0.6 * px, p_width * 0.5);
  float cov = fillw(d, 0.45) * vis;
  float glowA = EDGE * 0.46 * p_bloom * halo(max(d, 0.0), p_width * 0.85 + 0.02) * vis;
  float a = max(cov, glowA);

  float front = smoothstep(-max(halfW, 0.005), max(halfW, 0.005), uv.x - curveX);
  vec3 col = mix(c1, mix(c0, c2, front), clamp(taper * 1.15, 0.0, 1.0));
  float inkD = d * max(1.0, 0.12 / max(halfW, 1e-4));

  return vec4(mix(c0, inked(col, inkD), cov), a);
}`,
});

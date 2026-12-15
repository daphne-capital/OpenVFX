// Ground fracture network and seismic ground wave for earthquakes. Drawn in ground space.
import { defineShape } from '../core/define.ts';

/**
 * Radiating angular floor cracks with crisp bevelled slab lips along their edges.
 * Uses PLAY (not SEED) so the fault lines stay fixed across every loop period.
 * Shrink `width` and `slab` to 0 over a release so flat themes close without grey ghosts or checkerboards.
 */
export const quakeCracks = defineShape({
  name: 'quake-cracks',
  about: 'Angular radiating floor cracks with raised slab edges and a pulsing seismic fissure core. Use with space: "ground".',
  params: {
    /** Main radiating fault lines from the centre (3..8, rounded). */
    cracks: 6,
    /** How far the cracks reach across the quad (0..0.95). */
    reach: 0.9,
    /** Half-width of the open cracks near the centre, in uv units. */
    width: 0.032,
    /** How sharply the cracks kink and zig-zag (0..2). */
    jagged: 1,
    /** Width of the raised bevelled slab lip bordering each crack, in uv units. */
    slab: 0.026,
    /** Tremor pulse 0..1: brightens the deep fissure core and lifts the slab edges. */
    pulse: 0.5,
    /** Soft halo glow strength on soft-edge themes. */
    bloom: 1,
  },
  glsl: `float quakeZig(float x, float fi, float sPlay, float jag) {
  // Sharp angular tectonic kinks built from triangular folded coordinates rather than soft wavy noise.
  float k1 = abs(fract(x * 2.8 + hash21(vec2(fi + 2.1, sPlay)) * 3.7) - 0.5) * 2.0 - 0.5;
  float k2 = abs(fract(x * 6.4 + hash21(vec2(fi + 7.9, sPlay)) * 5.3) - 0.5) * 2.0 - 0.5;
  float env = smoothstep(0.0, 0.14, x);
  return (k1 * 0.18 + k2 * 0.065) * jag * env;
}

vec4 shape(vec2 uv) {
  float sPlay = fract(PLAY * 13.37 + 0.17);
  float nC = clamp(floor(p_cracks + 0.5), 3.0, 8.0);
  float r = length(uv);
  float d = 9.0;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float used = step(fi + 0.5, nC);
    float a = (fi + 0.5 + (hash21(vec2(fi + 1.3, sPlay)) - 0.5) * 0.42) * 6.2831853 / nC + sPlay * 6.2831853;
    vec2 q = rot2(-a) * uv;
    float len = p_reach * (0.74 + 0.26 * hash21(vec2(fi + 5.7, sPlay)));
    float zig = quakeZig(max(q.x, 0.0), fi, sPlay, p_jagged);
    float t = clamp(q.x / max(len, 0.001), 0.0, 1.0);
    float w = p_width * (1.0 - t * t) * (0.75 + 0.25 * smoothstep(0.0, 0.12, q.x));
    float sx = clamp(q.x, 0.0, len);
    float dMain = length(vec2(q.x - sx, q.y - zig)) - w;

    // One sharp tributary fork off each main fault line.
    float bFrac = 0.34 + 0.2 * hash21(vec2(fi + 9.1, sPlay));
    float bStart = len * bFrac;
    float bSign = hash21(vec2(fi + 12.3, sPlay)) < 0.5 ? -1.0 : 1.0;
    float bZig0 = quakeZig(bStart, fi, sPlay, p_jagged);
    vec2 bp = rot2(-bSign * 0.66) * (q - vec2(bStart, bZig0));
    float bLen = max(0.0, (len - bStart) * 0.58);
    float bt = clamp(bp.x / max(bLen, 0.001), 0.0, 1.0);
    float bw = p_width * 0.58 * (1.0 - bt * bt);
    float bzig = quakeZig(max(bp.x, 0.0), fi + 8.3, sPlay, p_jagged * 0.65);
    float bsx = clamp(bp.x, 0.0, bLen);
    float dBranch = length(vec2(bp.x - bsx, bp.y - bzig)) - bw;
    float dOne = min(dMain, mix(9.0, dBranch, step(0.04, bLen)));
    d = min(d, mix(9.0, dOne, used));
  }

  // Shattered angular epicentre hub knitting the radiating faults together.
  float ang = atan(uv.y, uv.x);
  float hubPoly = 1.0 + 0.16 * p_jagged * (abs(fract(ang * 0.955 + sPlay) - 0.5) * 2.0 - 0.5);
  float dHub = r - p_width * 1.45 * hubPoly;
  d = min(d, mix(9.0, dHub, step(0.003, p_width)));

  float totalW = p_width + p_slab;
  float on = smoothstep(0.002, 0.009, totalW);
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, r);
  float lipW = p_slab * (0.85 + 0.3 * p_pulse);
  float dSlab = d - lipW;

  float slabFill = fillw(dSlab, max(totalW, 0.035));
  float crackFill = fillw(d, max(p_width, 0.022));
  float glowA = EDGE * p_bloom * (0.42 + 0.38 * p_pulse) * halo(max(d, 0.0), lipW * 2.6 + 0.07) * edgeFade;

  // Deep trench in shaded c2 with a hot pulsing centre on soft themes; crisp bevelled rock lip in c0/c1.
  float trenchHot = clamp(1.0 + d / max(p_width, 0.006), 0.0, 1.0);
  vec3 trenchRgb = mix(c2 * 0.38, c1, trenchHot * (0.22 + 0.58 * p_pulse) * (0.18 + 0.82 * EDGE));
  vec3 lipRgb = mix(c0, c1, 0.2 + 0.45 * p_pulse);
  vec3 bodyRgb = mix(lipRgb, trenchRgb, crackFill);
  // Ease out the ink outline as the cracks narrow shut so closing never leaves a thin black spiderweb.
  float inkAmt = smoothstep(0.018, 0.048, totalW);
  bodyRgb = mix(bodyRgb, inked(bodyRgb, dSlab), inkAmt);

  float cover = max(slabFill, glowA) * on * edgeFade;
  vec3 outRgb = mix(c0, bodyRgb, clamp(slabFill / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * A broken, jagged ground tremor ripple expanding outward across the shaking floor.
 * Coloured without inked() so thin ripples never turn into sterile black wireframe circles in toon or pixel.
 */
export const quakeWave = defineShape({
  name: 'quake-wave',
  about: 'A broken jagged seismic ripple expanding across the floor. Use with space: "ground".',
  params: {
    radius: 0.6,
    width: 0.06,
    jagged: 1,
    bloom: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float sPlay = fract(PLAY * 7.13 + SEED * 3.17);
  // Slightly jagged perimeter + broken seismic arcs so it reads as ground shock, not a sci-fi ring.
  float jitter = (abs(fract(ang * 1.91 + sPlay * 5.0) - 0.5) * 2.0 - 0.5) * 0.055 * p_jagged;
  float arcMask = smoothstep(0.18, 0.42, 0.5 + 0.5 * sin(ang * 5.0 + sPlay * 6.2831853));
  float d = abs(r - (p_radius + jitter));
  float w = max(p_width, PIXEL * 1.1);
  float line = stroke(d, w) * arcMask;
  float glowA = EDGE * p_bloom * 0.5 * halo(max(d - w * 0.5, 0.0), w * 2.2 + 0.04) * arcMask;
  float edgeFade = 1.0 - smoothstep(0.9, 0.99, r);
  float on = smoothstep(0.002, 0.01, p_width);
  float a = max(line, glowA) * edgeFade * on;
  vec3 col = mix(c0, c1, clamp(1.0 - d / max(w * 0.7, 0.001), 0.0, 1.0));
  return vec4(col, a);
}`,
});

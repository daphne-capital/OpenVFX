// Shapes for ui.boss-intro-title-card: dramatic cinema letterbox bars, a winged split boss sigil crest, and jagged
// branching fracture lines. Each uses only c0, c1, c2 and INK so every theme, element and game recolour reaches them.
import { defineShape } from '../core/define.ts';

/**
 * Cinema letterbox bars sliding in from the top and bottom of the screen, with lit inner framing rails, corner
 * framing brackets and a sleek velvet bevel. `bar` is each bar's height as a share of half the screen (0..0.54).
 * Paint with color 'secondary', color2 'primary', color3 'accent'. With `whole` 1 (recoloured), the bar body draws
 * in c0 deepening toward the outer edge, the inner rail in c1, and corner brackets/pinstripe in c2.
 */
export const bossLetterbox = defineShape({
  name: 'ui-boss-letterbox',
  about: 'Top and bottom cinema letterbox bars with lit inner framing rails, corner brackets and sleek edge bevel.',
  params: { bar: 0.36, rim: 0.022, px: 0, whole: 0, pulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_bar <= 0.002) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float edgeY = 1.0 - p_bar;
  float d = edgeY - abs(uv.y);
  float cover = mix(fillw(d, 0.18), step(d, 0.0), hard);
  float intro = smoothstep(0.002, 0.055, p_bar);
  float rw = max(p_rim * intro, hard * max(PIXEL, 0.01));
  float rail = mix(stroke(d, rw), step(abs(d), rw), hard) * intro;

  // Crisp inner accent pinstripe and bold corner framing brackets along the letterbox edge.
  float pinOff = rw * 3.4;
  float pinW = max(rw * 0.38, hard * max(PIXEL * 0.5, 0.006));
  float pin = mix(stroke(d + pinOff, pinW), step(abs(d + pinOff), pinW), hard) * cover * smoothstep(0.07, 0.15, p_bar);
  float ax = abs(uv.x);
  float xBr = mix(smoothstep(0.58, 0.61, ax) * (1.0 - smoothstep(0.93, 0.96, ax)), step(0.6, ax) * step(ax, 0.94), cel);
  float yBr = mix(fillw(abs(d + rw * 2.0) - rw * 1.15, 0.18), step(abs(d + rw * 2.0), rw * 1.15), hard);
  float bracket = xBr * yBr * cover * smoothstep(0.06, 0.14, p_bar);

  // Sleek cinema bevel: deeper matte darkness toward outer edges, richer glow-tinted bevel near the inner rail.
  float depth = clamp(-d / max(p_bar, 0.001), 0.0, 1.0);
  float edgeBand = mix(pow(1.0 - depth, 2.2), step(depth, 0.34), cel);
  float centerSheen = mix(exp(-ax * ax * 3.2) * (1.0 - depth) * 0.22, step(ax, 0.42) * step(depth, 0.26) * 0.16, cel);

  vec3 body = mix(INK, c0, 0.22 + 0.36 * edgeBand + centerSheen);
  if (p_whole > 0.5) {
    body = c0 * (0.48 + 0.44 * edgeBand + centerSheen);
  }
  vec3 railCol = mix(c1, c2, 0.32 * p_pulse);
  vec3 col = mix(body, c2, max(bracket * 0.92, pin * 0.68));
  col = mix(col, railCol, rail);

  // Soft rim light spilling slightly into the arena on soft-light themes only.
  float spill = (1.0 - cel) * EDGE * 0.44 * halo(max(d, 0.0), max(rw * 5.0, 0.016)) * intro * (0.8 + 0.35 * p_pulse);
  float solidA = max(cover, rail);
  vec3 outCol = mix(mix(c1, c2, 0.35), col, solidA);
  return vec4(outCol, max(solidA, spill));
}`,
});

/**
 * A bold winged geometric boss crest framed between the cinema bars: horizontal spear wings and octagonal heraldic
 * frame (c0), inner faceted diamond shield plate (c1), and central crest gem (c2). `split` shears the crest cleanly
 * into two halves along `angle` as the diagonal slash cuts through it, with continuous signed distances.
 */
export const bossSigil = defineShape({
  name: 'ui-boss-sigil',
  about: 'A bold winged heraldic boss sigil crest in three colour tiers that shears apart cleanly along a slash angle.',
  params: { angle: 0.28, split: 0, px: 0, pulse: 0 },
  glsl: `vec3 sigilDists(vec2 p) {
  // Compensate slightly for the wider 1.45:1 sigil quad so the central octagon stays round while wings span wide.
  vec2 c = vec2(p.x * 1.42, p.y);
  vec2 ac = abs(c);
  float oct = max(max(ac.x, ac.y), (ac.x + ac.y) * 0.7071068);
  float dFrame = abs(oct - 0.58) - 0.085;
  // Vertical crown spikes (top and bottom).
  float dCrown = (abs(ac.y - 0.72) * 0.54 + ac.x * 1.45) - 0.12;
  // Bold horizontal heraldic wing blades extending out into the widescreen cinema strip.
  float wx = abs(p.x);
  float wy = abs(p.y);
  float wingTaper = clamp((wx - 0.38) / 0.52, 0.0, 1.0);
  float wingHalfH = mix(0.145, 0.018, wingTaper);
  float dWingMain = max(max(wx - 0.9, 0.42 - wx), wy - wingHalfH);
  float dWingSub = max(max(wx - 0.74, 0.45 - wx), abs(wy - 0.19) - mix(0.055, 0.015, clamp((wx - 0.45) / 0.3, 0.0, 1.0)));
  float dOuter = min(min(dFrame, dCrown), min(dWingMain, dWingSub));

  // Inner faceted diamond shield ring.
  float dia = (ac.x + ac.y) * 0.7071068;
  float dPlate = abs(dia - 0.36) - 0.092;
  // Central heraldic crest gem.
  float dCore = (ac.x * 0.9 + ac.y * 1.15) - 0.23;
  return vec3(dOuter, dPlate, dCore);
}

vec4 shape(vec2 uv) {
  // Fit the winged crest, its slash split and its soft glow halo cleanly inside the quad with zero border clipping.
  vec2 su = uv * 1.34;
  vec2 dir = vec2(cos(p_angle), sin(p_angle));
  vec2 nrm = vec2(-dir.y, dir.x);
  float gap = p_split * 0.45;
  vec2 shift = dir * (p_split * 0.65) + nrm * gap;
  float cutPos = dot(su, nrm);
  vec3 dA = max(sigilDists(su - shift), vec3(gap - cutPos));
  vec3 dB = max(sigilDists(su + shift), vec3(gap + cutPos));
  vec3 ds = min(dA, dB) / 1.34;

  float hard = step(0.5, p_px);
  float fOuter = mix(fillw(ds.x, 0.36), step(ds.x, 0.0), hard);
  float fPlate = mix(fillw(ds.y, 0.36), step(ds.y, 0.0), hard);
  float fCore = mix(fillw(ds.z, 0.36), step(ds.z, 0.0), hard);

  vec3 colOuter = inked(c0, ds.x);
  vec3 colPlate = inked(c1, ds.y);
  vec3 colCore = inked(c2, ds.z);

  vec3 col = colOuter;
  float a = fOuter;
  col = mix(col, colPlate, fPlate);
  a = max(a, fPlate);
  col = mix(col, colCore, fCore);
  a = max(a, fCore);

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dAll = min(min(ds.x, ds.y), ds.z);
  float glowA = soft * EDGE * (0.42 + 0.2 * p_pulse) * halo(max(dAll, 0.0), 0.13);
  float seam = soft * EDGE * 0.6 * smoothstep(0.005, 0.03, p_split) * stroke(cutPos / 1.34, max(gap * 0.85, 0.014))
    * (1.0 - smoothstep(0.62, 0.9, abs(dot(su, dir))));
  vec3 haloCol = mix(c0, c2, 0.45);
  vec3 outCol = mix(haloCol, col, a);
  return vec4(outCol, max(a, max(glowA, seam)));
}`,
});

/**
 * Jagged branching fracture lines tearing outward from the sigil slash across the framed widescreen strip. Uses an
 * analytic segment distance over up to 8 fracture branches (main kinked vein + forked spur). Paint with color 'accent',
 * color2 'core' (or 'primary' when recoloured alone), color3 'secondary'.
 */
export const bossCracks = defineShape({
  name: 'ui-boss-cracks',
  about: 'Jagged branching fracture lines radiating outward from a slash impact with a contrasting outer fissure edge.',
  params: { count: 6, reach: 1, width: 0.034, angle: 0.28, px: 0 },
  thin: 'width',
  glsl: `float segDist(vec2 p, vec2 a, vec2 b, out float frac) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  frac = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * frac);
}

vec4 shape(vec2 uv) {
  if (p_width <= 0.0008 || p_reach <= 0.005) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float wBase = max(p_width, hard * max(PIXEL * 0.85, 0.014));
  vec2 slashDir = vec2(cos(p_angle), sin(p_angle));
  float dBest = 10.0;
  float wBest = wBase;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_count);
    float side = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float idx = floor(fi * 0.5);
    float h1 = hash21(vec2(fi * 3.17 + 0.5, fract(PLAY * 13.7) + 0.11));
    float h2 = hash21(vec2(fi * 7.31 + 1.2, fract(PLAY * 29.3) + 0.37));
    // Fan outward along the widescreen strip with crisp jagged kinks.
    float fan = (idx - 1.35) * 0.34 + (h1 - 0.5) * 0.24;
    float a0 = p_angle * 0.65 + (side < 0.0 ? 3.1415926 : 0.0) + fan;
    float len = (0.68 + 0.22 * h2) * p_reach;
    vec2 p0 = slashDir * (side * (0.08 + 0.14 * h1));
    vec2 p1 = p0 + vec2(cos(a0), sin(a0) * 0.68) * (len * 0.46);
    float bend = (h2 - 0.5) * 0.78;
    float a1 = a0 + bend;
    vec2 p2 = p1 + vec2(cos(a1), sin(a1) * 0.68) * (len * 0.54);
    float forkSign = bend >= 0.0 ? -1.0 : 1.0;
    float aFork = a0 + forkSign * (0.52 + 0.24 * h1);
    vec2 p3 = p1 + vec2(cos(aFork), sin(aFork) * 0.68) * (len * 0.38);

    float t1 = 0.0;
    float d1 = segDist(uv, p0, p1, t1);
    float w1 = wBase * mix(1.08, 0.78, t1);

    float t2 = 0.0;
    float d2 = segDist(uv, p1, p2, t2);
    float w2 = wBase * mix(0.76, 0.22, t2);

    float t3 = 0.0;
    float d3 = segDist(uv, p1, p3, t3);
    float w3 = wBase * mix(0.56, 0.16, t3);

    float n1 = d1 - w1;
    float n2 = d2 - w2;
    float n3 = d3 - w3;
    float dRay = min(n1, min(n2, n3));
    float wRay = n1 <= n2 ? (n1 <= n3 ? w1 : w3) : (n2 <= n3 ? w2 : w3);
    if (on > 0.5 && dRay < dBest) {
      dBest = dRay;
      wBest = wRay;
    }
  }

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dRim = dBest - wBest * 0.55;
  float dMain = dBest;
  float dCore = dBest + wBest * 0.5;

  float aRim = mix(fillw(dRim, 0.16), step(dRim, 0.0), hard);
  float aMain = mix(fillw(dMain, 0.16), step(dMain, 0.0), hard);
  float aCore = mix(fillw(dCore, 0.16), step(dCore, 0.0), hard);
  float glowA = soft * EDGE * 0.5 * halo(max(dMain, 0.0), max(wBest * 3.8, 0.035));

  vec3 col = mix(c2, c0, aMain);
  col = mix(col, c1, aCore);
  vec3 outCol = mix(c0, col, aRim);
  return vec4(outCol, max(aRim, glowA));
}`,
});

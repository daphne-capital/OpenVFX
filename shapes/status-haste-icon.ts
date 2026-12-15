// Haste status icon shapes: zipping forward-pointing chevrons (>>) and a tiny flapping stylized wing.
import { defineShape } from '../core/define.ts';

const SEG_GLSL = `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}`;

/**
 * Forward-pointing chevrons (>>) that relay seamlessly from left to right along +x every 1/3 of the layer period
 * (or draw a single launching chevron when `single > 0.5`, for the on-stop shoot-off).
 * Reads only `U`, never `T` or `SEED`, so loops close seamlessly.
 */
export const hasteChevrons = defineShape({
  name: 'status-haste-icon-haste-chevrons',
  about: 'Two stacked forward-pointing chevrons zipping rapidly along +x, or one chevron shooting off on stop.',
  params: {
    /** Half-thickness of each chevron arm in quad UV units. */
    thick: 0.11,
    /** Horizontal travel distance of the zipping relay inside the quad (-1..1). Keep <= 0.45 so halo stays inside quad. */
    slide: 0.34,
    /** Number of zip beats per layer period (integer, default 3 for 0.33 s beats in a 1 s loop). */
    beats: 3,
    /** 0: two relayed chevrons looping; 1: single chevron for on-stop shoot-off. */
    single: 0,
    /** Scale multiplier driven by `close` or on-stop taper (0..1). */
    scale: 1,
    /** Soft glow halo on soft-edged themes. */
    bloom: 1,
  },
  glsl: `${SEG_GLSL}
float sdChevron(vec2 p, float cx, float sc, float thick) {
  vec2 q = vec2(p.x - cx, abs(p.y));
  float depth = 0.28 * sc;
  float armY = 0.39 * sc;
  float t = thick * sc;
  // Both callers already cull tiny scales. A second branch here can break ANGLE/D3D11 in the relay loop.
  return sdSeg(q, vec2(depth * 0.55, 0.0), vec2(-depth * 0.45, armY)) - t;
}
float relayScale(float ph) {
  // Active across [0, 0.68]: with 3 slots spaced 1/3 apart, exactly two bold >> chevrons are always visible, never 1 or 3.
  if (ph >= 0.68) return 0.0;
  float rise = smoothstep(0.0, 0.08, ph);
  float drop = 1.0 - smoothstep(0.56, 0.67, ph);
  return rise * drop;
}
vec4 shape(vec2 uv) {
  if (p_scale < 0.05) return vec4(0.0);

  float d = 2.0;
  float dHot = 2.0;
  float rearMix = 0.0;

  if (p_single > 0.5) {
    d = sdChevron(uv, 0.0, p_scale, p_thick);
    dHot = sdChevron(uv, 0.0, p_scale, p_thick * 0.42);
  } else {
    float n = max(1.0, floor(p_beats + 0.5));
    // 3 slots advancing 1/3 cycle each beat = seamless 2-chevron >> relay zipping every 1/n of the period.
    float basePh = U * (n / 3.0) * 3.0;
    float bestPh = 0.5;
    for (int i = 0; i < 3; i++) {
      float ph = fract(basePh * 0.3333333 + float(i) * 0.3333333 + 0.08);
      float sc = relayScale(ph) * p_scale;
      if (sc > 0.05) {
        float t = clamp(ph / 0.67, 0.0, 1.0);
        float easeT = 1.0 - pow(1.0 - t, 1.35);
        float cx = mix(-p_slide, p_slide, easeT);
        float di = sdChevron(uv, cx, sc, p_thick);
        float dhi = sdChevron(uv, cx, sc, p_thick * 0.42);
        if (di < d) {
          d = di;
          bestPh = t;
        }
        dHot = min(dHot, dhi);
      }
    }
    // Leading chevron stays brightest (c0/c1), trailing chevron leans toward c2 (secondary) for crisp two-tone depth.
    rearMix = (1.0 - bestPh) * 0.55;
  }

  float bodyA = fillw(d, 0.32);
  float hotA = fillw(dHot, 0.24);
  float softEdge = smoothstep(0.08, 0.45, EDGE);
  float quadFade = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = softEdge * p_bloom * 0.65 * halo(max(d, 0.0), 0.16) * quadFade;

  vec3 base = mix(c0, c2, rearMix);
  vec3 filled = inked(mix(base, c1, hotA * 0.72), d);
  float finalA = max(bodyA, haloA);
  vec3 rgb = mix(base, filled, clamp(bodyA / max(finalA, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(finalA, 0.0, 1.0));
}`,
});

/**
 * A tiny stylized swept speed-wing (solid arched wing blade with three nested trailing feather scallops)
 * that flaps briskly at the back edge of the haste chevrons. Periodic in `U` so loops close seamlessly.
 */
export const hasteWing = defineShape({
  name: 'haste-wing',
  about: 'A tiny stylized swept wing with scalloped trailing feathers that flaps cleanly at the back of a haste icon.',
  params: {
    /** Flap angular sweep in radians. */
    flap: 0.34,
    /** Flaps per layer period (integer, matching the chevron zip beats). */
    beats: 3,
    /** Soft glow halo on soft-edged themes. */
    bloom: 0.85,
  },
  glsl: `${SEG_GLSL}
vec4 shape(vec2 uv) {
  float n = max(1.0, floor(p_beats + 0.5));
  float wave = sin(U * n * 6.2831853);
  // Pivot at the lower-right wing root so the swept blade flaps naturally up and down.
  vec2 pivot = vec2(0.42, -0.24);
  vec2 p = rot2(wave * p_flap) * (uv - pivot);

  // Swept wing blade: fused broad leading pinion + two closely nested scalloped trailing feathers (no stick-fork gaps).
  float t1 = smoothstep(-0.82, 0.0, p.x);
  float f1 = sdSeg(p, vec2(0.0, 0.02), vec2(-0.82, 0.54)) - mix(0.085, 0.18, t1);

  float t2 = smoothstep(-0.68, 0.0, p.x);
  float f2 = sdSeg(p, vec2(0.0, -0.02), vec2(-0.68, 0.25)) - mix(0.085, 0.165, t2);

  float t3 = smoothstep(-0.5, 0.0, p.x);
  float f3 = sdSeg(p, vec2(-0.02, -0.06), vec2(-0.5, 0.02)) - mix(0.075, 0.14, t3);

  // Subtle shoulder curve fusing the three feathers cleanly into one silhouette wing.
  float hub = length((p - vec2(-0.18, 0.06)) * vec2(1.0, 1.35)) - 0.22;
  float d = min(min(f1, f2), min(f3, hub));
  float bodyA = fillw(d, 0.32);

  // Crisp bright highlight along the upper swept pinion edge.
  float lead = fillw(f1 + 0.055, 0.25);
  float softEdge = smoothstep(0.08, 0.45, EDGE);
  float quadFade = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = softEdge * p_bloom * 0.55 * halo(max(d, 0.0), 0.15) * quadFade;

  vec3 wingBase = mix(c2, c0, smoothstep(-0.1, 0.35, p.y));
  vec3 wingCol = mix(wingBase, c1, clamp(lead * 0.55 + smoothstep(-0.65, 0.05, p.x) * 0.14, 0.0, 1.0));
  vec3 filled = inked(wingCol, d);
  float finalA = max(bodyA, haloA);
  vec3 rgb = mix(wingBase, filled, clamp(bodyA / max(finalA, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(finalA, 0.0, 1.0));
}`,
});

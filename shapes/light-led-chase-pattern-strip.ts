// Shapes for light.led-chase-pattern-strip: a workbench mounting rail with copper traces, a row of discrete hopping
// LED bulbs with stepped afterglow trails and dark gaps, and a travelling head-spot beacon.
import { defineShape } from '../core/define.ts';

/**
 * The mounting bench strip rail: rounded housing bar (c1), parallel copper trace borders (c0), and terminal end-caps
 * with solder pads (c2). Designed for a wide horizontal quad where ASPECT = width / height.
 */
export const ledRail = defineShape({
  name: 'led-rail',
  about: 'A bench mounting strip with copper trace borders and end-cap solder terminals.',
  params: {
    halfW: 0.84,
    halfH: 0.36,
    bloom: 0.72,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Use aspect-corrected coordinates so rounded corners and end-caps stay circular at any strip length.
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float hw = max(p_halfW * ASPECT, 0.25);
  float hh = max(p_halfH, 0.12);
  float rad = hh * 0.45;
  vec2 b = abs(p) - vec2(max(hw - rad, 0.02), max(hh - rad, 0.02));
  float dBody = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - rad;

  // Copper trace rails along the upper and lower borders of the bench strip.
  float dRim = abs(dBody + hh * 0.15) - hh * 0.11;

  // Two end-cap solder terminals near the ends of the strip.
  float capX = hw - hh * 0.46;
  float dCap = length(vec2(abs(p.x) - capX, p.y)) - hh * 0.36;

  float bodyA = fill(dBody);
  float rimA = fill(dRim / max(hh * 1.4, 0.05));
  float capA = fill(dCap / max(hh * 1.4, 0.05));
  float solidA = max(max(bodyA, rimA), capA);

  float edgeFade = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.95, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.42 * halo(max(dBody, 0.0), hh * 1.15 + 0.08) * edgeFade;
  float cover = max(solidA, glowA);

  vec3 bodyRgb = inked(c1, dBody * max(1.0, 0.06 / max(hh, 0.01)));
  vec3 withRim = mix(bodyRgb, c0, 0.85 * rimA);
  vec3 solidRgb = mix(withRim, c2, 0.92 * capA);
  vec3 rgb = mix(c0, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A discrete row of tiny LED lamps along the strip. A bright chase pulse hops lamp-by-lamp across the row, leaving a
 * stepped afterglow trail behind it and crisp recessed dark-gap sockets ahead of it.
 */
export const ledLamps = defineShape({
  name: 'led-lamps',
  about: 'A row of discrete LED bulbs with a hopping chase spot, stepped afterglow trail and unlit socket gaps.',
  params: {
    count: 8,
    span: 0.72,
    bulb: 0.34,
    passes: 1,
    tail: 0.34,
    pulses: 1,
    bloom: 0.95,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float n = max(2.0, floor(p_count + 0.5));
  float halfSpan = max(p_span * ASPECT, 0.25);
  float stepX = (2.0 * halfSpan) / (n - 1.0);
  float idx = clamp(floor((p.x + halfSpan) / stepX + 0.5), 0.0, n - 1.0);
  float lx = -halfSpan + idx * stepX;
  vec2 q = p - vec2(lx, 0.0);

  // Compute chase phase per discrete lamp so the bright spot hops cleanly from lamp to lamp and wraps seamlessly.
  float numPulses = max(1.0, floor(p_pulses + 0.5));
  float periodLamps = n / numPulses;
  float dir = p_passes < -0.5 ? -1.0 : 1.0;
  float absPasses = abs(floor(p_passes + (p_passes < 0.0 ? -0.5 : 0.5)));
  float lit = 0.0;
  float isHead = 0.0;
  if (absPasses < 0.5) {
    // Calm / held mode: gentle breathing marquee highlighting alternating lamps cleanly.
    float breath = 0.55 + 0.45 * sin(6.2831853 * U);
    float odd = mod(idx, 2.0);
    lit = mix(0.22, 0.95, odd * breath + (1.0 - odd) * (1.0 - 0.55 * breath));
    isHead = odd * step(0.45, breath);
  } else {
    float headPos = mod(dir * absPasses * U * n, n);
    float headIdx = floor(headPos);
    float fracStep = fract(headPos);
    // Distance behind the hopping head in lamp counts, wrapped around the pulse spacing.
    float behind = mod(dir * (headIdx - idx) + n * 4.0, periodLamps);
    float tailLamps = max(1.0, p_tail * periodLamps);
    isHead = 1.0 - step(0.5, behind);
    float trail = clamp(1.0 - behind / tailLamps, 0.0, 1.0);
    float stepFade = mix(1.0, 0.86, fracStep * 0.45);
    lit = max(isHead * stepFade, trail * trail * 0.85);
  }

  // Strong size & brightness contrast between recessed unlit dark-gap sockets, stepping afterglow bulbs, and blazing head.
  float maxR = stepX * 0.42;
  float rBase = min(p_bulb, maxR);
  float rLit = rBase * (0.58 + 0.64 * lit + 0.14 * isHead);
  float dBulb = length(q) - rLit;
  float dSocket = abs(length(q) - rBase * 0.92) - rBase * 0.16;

  float bulbA = fill(dBulb / max(rBase * 2.0, 0.05));
  float sockA = fill(dSocket / max(rBase * 2.0, 0.05));
  float solidA = max(bulbA, sockA);

  // Seamless round glow accumulated from this lamp and its immediate left/right neighbours so halos never clip at cell seams.
  float edgeFade = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.68, 0.94, abs(uv.y)));
  float glowA = 0.0;
  vec3 glowAcc = vec3(0.0);
  if (EDGE > 0.01 && p_bloom > 0.01) {
    for (int oi = -1; oi <= 1; oi++) {
      float ni = idx + float(oi);
      if (ni >= 0.0 && ni <= n - 1.0) {
        float nlx = -halfSpan + ni * stepX;
        float nd = length(p - vec2(nlx, 0.0)) - rBase * 0.9;
        float nLit = 0.0;
        float nHead = 0.0;
        if (absPasses < 0.5) {
          float br = 0.55 + 0.45 * sin(6.2831853 * U);
          float od = mod(ni, 2.0);
          nLit = mix(0.22, 0.95, od * br + (1.0 - od) * (1.0 - 0.55 * br));
          nHead = od * step(0.45, br);
        } else {
          float hp = mod(dir * absPasses * U * n, n);
          float hi = floor(hp);
          float fs = fract(hp);
          float bh = mod(dir * (hi - ni) + n * 4.0, periodLamps);
          float tl = max(1.0, p_tail * periodLamps);
          nHead = 1.0 - step(0.5, bh);
          float tr = clamp(1.0 - bh / tl, 0.0, 1.0);
          nLit = max(nHead * mix(1.0, 0.86, fs * 0.45), tr * tr * 0.85);
        }
        float hr = min(stepX * 0.92, rBase * (1.0 + 1.55 * nLit));
        float ga = EDGE * p_bloom * (0.06 + 0.94 * nLit) * 0.68 * halo(max(nd, 0.0), hr) * edgeFade;
        glowA = max(glowA, ga);
        glowAcc += mix(c0, c2, nHead * 0.78) * ga;
      }
    }
  }
  float cover = max(solidA, glowA);

  // Colouring: unlit dark-gap sockets read clearly in c1; stepped afterglow trail glows c0; active hopping head blazes c2.
  float coreSpot = 1.0 - smoothstep(0.0, rLit * 0.65, length(q));
  vec3 offCol = c1;
  vec3 trailCol = EDGE < 0.2 ? c0 : mix(c1, c0, clamp(lit * 1.4, 0.0, 1.0));
  vec3 headCol = EDGE < 0.2 ? c2 : mix(c0, c2, 0.76 + 0.24 * coreSpot);
  vec3 bulbCol = mix(mix(offCol, trailCol, smoothstep(0.08, 0.22, lit)), headCol, isHead);
  vec3 bulbInk = inked(bulbCol, dBulb * max(1.0, 0.06 / max(rLit, 0.01)));
  vec3 sockCol = inked(c1, dSocket * max(1.0, 0.05 / max(rBase * 0.2, 0.01)));
  vec3 solidRgb = mix(sockCol, bulbInk, step(dBulb, dSocket));
  vec3 glowCol = glowA > 0.001 ? clamp(glowAcc / max(glowA, 0.001), 0.0, 1.0) : mix(c0, c2, isHead * 0.78);
  vec3 rgb = mix(glowCol, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A crisp diamond-star beacon flare riding directly over the active hopping lamp so the chasing spot pops cleanly in
 * neon, toon and pixel themes alike.
 */
export const ledBeacon = defineShape({
  name: 'led-beacon',
  about: 'A four-point diamond beacon flare that hops on top of the active LED lamp.',
  params: {
    radius: 0.42,
    sharp: 2.2,
    bloom: 0.95,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ax = abs(uv.x);
  float ay = abs(uv.y);
  // Four-point crisp star beacon: horizontal/vertical rays plus diamond centre.
  float star = min(
    max(ax - p_radius * 1.15, ay - p_radius * 0.2),
    max(ay - p_radius * 1.15, ax - p_radius * 0.2)
  );
  float dia = (ax + ay) * 0.85 - p_radius * 0.62;
  float d = min(star, dia);
  float bodyA = fill(d);
  float edgeFade = (1.0 - smoothstep(0.76, 0.95, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.95, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.68 * halo(max(d, 0.0), 0.28) * edgeFade;
  float cover = max(bodyA, glowA);

  float hot = 1.0 - smoothstep(0.0, p_radius * 0.5, r);
  vec3 solidRgb = inked(mix(c0, c2, hot * 0.75), d * 1.25);
  vec3 rgb = mix(c1, solidRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

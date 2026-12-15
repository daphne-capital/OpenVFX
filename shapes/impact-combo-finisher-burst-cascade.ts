// Shapes for the brass tallybell strike rim and resonant multi-ray combo strike glint.
import { defineShape } from '../core/define.ts';

/**
 * A vibrating brass bell rim with standing-wave harmonic lobes, glowing harmonic node beads,
 * and a hot contact point where the opening tap strikes the rim.
 */
export const tallyBellRim = defineShape({
  name: 'tally-bell-rim',
  about: 'Vibrating chime rim with standing-wave harmonic nodes and a bright rim strike point.',
  params: { radius: 0.64, width: 0.085, harmonics: 6, wobble: 0.045, nodeR: 0.075, strike: 0.6, bloom: 1.0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float w = p_width * 0.5;
  float h = max(p_harmonics, 1.0);

  // Vibrating standing-wave rim profile
  float wave = sin(a * h + U * 12.56637) * p_wobble * (1.0 - U * 0.5);
  float rimR = p_radius + wave;
  float dRim = abs(r - rimR) - w;

  // Crisp harmonic node beads evenly spaced along the rim crests
  float cell = 6.2831853 / h;
  float k = floor((a - p_strike) / cell + 0.5);
  float nodeA = p_strike + k * cell;
  vec2 nodePos = p_radius * vec2(cos(nodeA), sin(nodeA));
  float dNode = length(uv - nodePos) - p_nodeR;

  // Bright focal strike point on the rim
  vec2 hitPos = p_radius * vec2(cos(p_strike), sin(p_strike));
  float dHit = length(uv - hitPos) - p_nodeR * 1.45;

  float isSoft = smoothstep(0.15, 0.35, EDGE);
  float visBand = mix(step(0.65 * px, w), 1.0, isSoft);
  float visNode = mix(step(0.65 * px, p_nodeR), 1.0, isSoft);

  float aRim = fill(dRim) * visBand;
  float aNode = fillw(dNode, max(p_nodeR * 2.2, 0.08)) * visNode;
  float aHit = fillw(dHit, max(p_nodeR * 3.0, 0.1)) * visNode;
  float solid = max(aRim, max(aNode, aHit));

  float dAll = min(dRim, min(dNode, dHit));
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
  float glowA = EDGE * 0.56 * p_bloom * halo(max(dAll, 0.0), p_width * 2.0 + 0.045) * edgeFade * visBand;
  float cover = max(solid, glowA);

  float inkScale = max(1.0, 0.11 / max(w, 1e-4));
  vec3 rimRgb = inked(mix(c0, c1, EDGE * 0.5 * clamp(-dRim / max(w, 1e-3), 0.0, 1.0)), dRim * inkScale);
  vec3 nodeRgb = inked(c2, dNode * max(1.0, 0.12 / max(p_nodeR, 1e-4)));
  vec3 hitRgb = inked(mix(c1, c2, 0.18), dHit * max(1.0, 0.12 / max(p_nodeR * 1.45, 1e-4)));

  vec3 solidRgb = rimRgb;
  solidRgb = mix(solidRgb, nodeRgb, step(dNode, dRim));
  solidRgb = mix(solidRgb, hitRgb, step(dHit, min(dRim, dNode)));
  vec3 bloomRgb = mix(c0, c2, step(dNode, dRim));
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A crisp multi-ray fighting-game chime strike star with razor-tapered rays and a hot core.
 * Shrinks cleanly to zero in flat themes with no grey dither or checker artefacts.
 */
export const chimeStar = defineShape({
  name: 'chime-star',
  about: 'Sharp multi-ray resonant impact star glint with tapered spikes and a hot centre.',
  params: { radius: 0.85, width: 0.14, core: 0.16, rays: 4, spin: 0.0, bloom: 1.0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float n = max(p_rays, 2.0);
  float sector = 6.2831853 / n;
  float a = atan(uv.y, uv.x) + p_spin;
  float fa = abs(mod(a + sector * 0.5, sector) - sector * 0.5);

  vec2 q = vec2(r * cos(fa), r * sin(fa));
  float L = max(p_radius, 0.0);
  float t = clamp(q.x / max(L, 1e-4), 0.0, 1.0);
  float halfW = p_width * pow(1.0 - t, 1.35);
  float dRay = (q.x <= L) ? (q.y - halfW) : length(vec2(q.x - L, q.y));
  float dCore = r - p_core;
  float d = min(dRay, dCore);

  float isSoft = smoothstep(0.15, 0.35, EDGE);
  float vis = mix(step(0.7 * px, max(p_width, p_core)) * step(1.2 * px, L), 1.0, isSoft);
  float solid = fill(d) * vis;
  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);
  float glowA = EDGE * 0.62 * p_bloom * halo(max(d, 0.0), p_width * 1.6 + 0.05) * edgeFade * vis;
  float cover = max(solid, glowA);

  float coreMix = 1.0 - smoothstep(0.0, max(L * 0.55, 0.05), r);
  vec3 bladeRgb = mix(c0, c2, smoothstep(0.18, 0.75, t));
  vec3 innerRgb = mix(bladeRgb, c1, coreMix * 0.85);
  float inkScale = max(1.0, 0.11 / max(p_width, 1e-4));
  vec3 solidRgb = inked(innerRgb, d * inkScale);
  vec3 rgb = mix(c2, solidRgb, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

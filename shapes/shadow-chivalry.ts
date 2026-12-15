// A glint on steel: a star whose long arms taper to nothing, with shorter diagonal arms and a hot hub.
import { defineShape } from '../core/define.ts';

/**
 * The star of light a polished plate throws back at the sun. c0 is the long arms, c1 the hub and the middle of every
 * arm, c2 the short diagonal arms. `reach` is the reach of the long arm in fractions of the quad's half-size, `thick`
 * how wide it is at the root, `diag` the diagonal arms' length as a share of it (0 for none), `sharp` how fast the
 * arms thin out, `hub` the radius of the hot middle.
 */
export const glint = defineShape({
  name: 'glint',
  about: 'A four-point glint star with short diagonal arms and a hot hub: sun on steel. c0 long arms, c1 hub, c2 diagonals.',
  params: { reach: 0.78, thick: 0.07, diag: 0.5, sharp: 1.8, hub: 0.09, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float w = max(p_thick, 1.5 * PIXEL);
  float lv = p_reach * 0.62;
  float hx = clamp(1.0 - q.x / p_reach, 0.0, 1.0);
  float hy = clamp(1.0 - q.y / lv, 0.0, 1.0);
  float armH = max(q.y - w * pow(hx, p_sharp), q.x - p_reach);
  float armV = max(q.x - w * pow(hy, p_sharp), q.y - lv);
  float mainD = min(armH, armV);
  vec2 r = abs(rot2(0.7853982) * uv);
  float ld = p_reach * 0.5 * p_diag;
  float wd = max(w * 0.8, 1.5 * PIXEL);
  float gx = clamp(1.0 - r.x / max(ld, 0.001), 0.0, 1.0);
  float gy = clamp(1.0 - r.y / max(ld, 0.001), 0.0, 1.0);
  float dgH = max(r.y - wd * pow(gx, p_sharp), r.x - ld);
  float dgV = max(r.x - wd * pow(gy, p_sharp), r.y - ld);
  float dg = min(dgH, dgV);
  float dh = length(uv) - max(p_hub, 1.5 * PIXEL);
  float d = min(min(mainD, dg), dh);
  float rr = length(uv);
  vec3 col = mix(c1, c0, smoothstep(0.02, 0.55 * p_reach, rr));
  vec3 dcol = mix(c1, c2, smoothstep(0.02, 0.5 * max(ld, 0.05), rr));
  col = mix(col, dcol, step(dg, min(mainD, dh)) * step(0.0001, p_diag));
  float a = max(fill(d), EDGE * 0.5 * p_bloom * halo(max(d, 0.0), 0.14));
  return vec4(inked(col, d * 3.0), a);
}`,
});

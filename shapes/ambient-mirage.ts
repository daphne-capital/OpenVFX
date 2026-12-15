// A small box van seen through heat: its painted panels slide sideways in thin strips, the whole thing is stretched
// tall, and the strips pull apart and swim. When `calm` reaches 1 (a cloud passes) the strips rejoin into the whole
// van. Everything that moves repeats a whole number of times per layer period (U), so a looping layer has no seam.
import { defineShape } from '../core/define.ts';

export const mirageVan = defineShape({
  name: 'mirage-van',
  about:
    'A box van swimming in heat. c0 is its body, c1 its lower stripe, roof band and wheels, c2 its serving hatch and ' +
    'windscreen. calm 1 is a whole, still van; 0 is fully broken into wavering strips.',
  params: {
    /** Number of horizontal strips the picture is cut into, rounded. */
    strips: 14,
    /** How far the strips slide sideways, in quad half-heights. */
    shimmer: 0.08,
    /** Wobble cycles every layer period, rounded. */
    cycles: 6,
    /** Vertical stretch of the van, 1 is true height. */
    stretch: 1.4,
    /** How much of each strip is cut away as the heat breaks the picture up, 0 none to 1 nearly all. */
    breakup: 0.35,
    /** 1 draws the van whole and still, 0 lets the heat have it. */
    calm: 0,
    /** A constant per-play offset of the wobble, in turns. */
    phase: 0,
  },
  thin: '',
  glsl: `
float mvBox(vec2 p, vec2 c, vec2 h, float r) {
  vec2 e = abs(p - c) - h + r;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float n = floor(p_strips + 0.5);
  float loose = 1.0 - p_calm;
  float sy = (p.y * 0.5 + 0.5) * n;
  float j = floor(sy);
  float fy = fract(sy);
  float ph = 6.2832 * (U * floor(p_cycles + 0.5) + p_phase) + j * 1.9 + hash21(vec2(j, 3.0)) * 6.2832;
  float ox = p_shimmer * loose * sin(ph) * (0.6 + 0.4 * hash21(vec2(j, 9.0)));
  vec2 q = vec2(p.x - ox, p.y);
  // The van stands on the ground line at y = -0.5 and stretches upward from it.
  q.y = (q.y + 0.5) / max(p_stretch, 0.3) - 0.5;
  float body = mvBox(q, vec2(-0.2, 0.0), vec2(0.95, 0.5), 0.12);
  float cab = mvBox(q, vec2(0.95, -0.2), vec2(0.42, 0.3), 0.1);
  float w1 = length(q - vec2(-0.7, -0.5)) - 0.2;
  float w2 = length(q - vec2(0.85, -0.5)) - 0.2;
  float wheel = min(w1, w2);
  float shell = min(body, cab);
  float d = min(shell, wheel);
  vec3 col = c0;
  col = mix(col, c1, step(q.y, -0.2) * step(0.0, -shell));
  col = mix(col, c1, step(0.34, q.y) * step(0.0, -body));
  float hatch = mvBox(q, vec2(-0.25, 0.1), vec2(0.42, 0.17), 0.04);
  float screen = mvBox(q, vec2(1.0, -0.1), vec2(0.2, 0.14), 0.04);
  col = mix(col, c2, step(hatch, 0.0));
  col = mix(col, c2, step(screen, 0.0));
  col = mix(col, c1 * 0.55, step(wheel, 0.0) * step(0.0, shell));
  float cut = smoothstep(0.0, 0.04, fy - p_breakup * loose * 0.5) * smoothstep(0.0, 0.04, 1.0 - fy - p_breakup * loose * 0.5 * 0.4);
  return vec4(inked(col, d), fill(d) * cut);
}`,
});

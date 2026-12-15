// A row of small dancers seen from the front, each lifting an arm as a wave runs down the line, and a faint echo of the
// same gesture coming back with the other arm. One fragment program draws the whole row, so the dancers share timing.
import { defineShape } from '../core/define.ts';

/**
 * Place the quad at the row's middle with size [halfWidth, halfHeight]. Dancers stand on the line y = -0.5 x `scale`
 * below the middle, spaced `gap` units apart. `front` is the wave's position along the row (0 at the first dancer, 1
 * at the last, up to 1.6 as the last arm comes down); `back` is the echo's position, counted from the last dancer.
 * With `only` 0 it draws the head and arms (c0), the legs (c2), the hot raised arm and hand (c1) and the faint echo arm (c2); with `only` 1 just the torsos, in c0.
 */
export const dancerLine = defineShape({
  name: 'dancer-line',
  about: 'A row of small front-facing dancers: head and arms (c0), legs and the echo arm (c2), the arm that the wave lifts and its hand (c1), and the echo\'s faint arm (c2).',
  params: { count: 7, gap: 0.7, scale: 1, rise: 1, front: 0, back: 0, lift: 1, echo: 0.45, only: 0 },
  glsl: `float dancerSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
// How far an arm is lifted when a front at \`front\` has passed the dancer at place t: up, held a moment, down.
float dancerUp(float front, float t) {
  return smoothstep(t, t + 0.12, front) * (1.0 - smoothstep(t + 0.3, t + 0.5, front));
}
// One dancer: x the distance (in units) to its nearest part, y which part (0 body, 1 lifted arm, 2 echo arm,
// 3 hand), z how far the arm is lifted.
vec3 dancerOne(vec2 q, float fi, float n, float gap, float sc) {
  float cx = (fi - (n - 1.0) * 0.5) * gap;
  float t = n > 1.0 ? fi / (n - 1.0) : 0.0;
  vec2 l = vec2((q.x - cx) / sc, (q.y + 0.5 * p_scale) / sc - 0.5);
  l.y += 0.012 * sin(T * 9.0 + fi * 1.7);
  float up = dancerUp(p_front, t) * p_lift;
  float ghost = dancerUp(p_back, 1.0 - t) * p_echo;
  float angR = mix(-1.3, 1.35, up);
  vec2 shR = vec2(0.11, 0.07);
  vec2 handR = shR + 0.34 * vec2(cos(angR), sin(angR));
  float angL = mix(-1.3, 1.35, clamp(ghost, 0.0, 1.0));
  vec2 shL = vec2(-0.11, 0.07);
  vec2 handL = ghost > 0.02 ? shL + 0.34 * vec2(-cos(angL), sin(angL)) : shL + 0.34 * vec2(-0.26, -0.96);
  float dTorso = dancerSeg(l, vec2(0.0, -0.14), vec2(0.0, 0.1)) - 0.115;
  float dHead = length(l - vec2(0.0, 0.27)) - 0.1;
  float dLegs = min(dancerSeg(l, vec2(0.06, -0.5), vec2(0.02, -0.15)), dancerSeg(l, vec2(-0.06, -0.5), vec2(-0.02, -0.15))) - 0.06;
  float dArmR = dancerSeg(l, shR, handR) - 0.058;
  float dArmL = dancerSeg(l, shL, handL) - (ghost > 0.02 ? 0.032 : 0.045);
  float dHand = length(l - handR) - 0.09 * smoothstep(0.1, 0.6, up);
  if (p_only > 0.5) return vec3(dTorso * sc, 4.0, up);
  float d = dLegs, part = 5.0;
  if (dHead < d) { d = dHead; part = 0.0; }
  if (dArmR < d) { d = dArmR; part = 1.0; }
  if (dArmL < d) { d = dArmL; part = ghost > 0.02 ? 2.0 : 0.0; }
  if (dHand < d && up > 0.1) { d = dHand; part = 3.0; }
  return vec3(d * sc, part, up);
}
vec4 shape(vec2 uv) {
  if (p_rise < 0.02) return vec4(0.0);
  vec2 q = uv * SIZE;
  float n = max(floor(p_count + 0.5), 1.0);
  float gap = max(p_gap, 0.2);
  float sc = max(p_scale * p_rise, 1e-3);
  float fi = clamp(floor(q.x / gap + n * 0.5), 0.0, n - 1.0);
  // Arms reach into the next cell: look at this dancer and both neighbours.
  vec3 best = vec3(1e3, 0.0, 0.0);
  for (int k = -1; k <= 1; k++) {
    float j = fi + float(k);
    float ok = step(0.0, j) * step(j, n - 1.0);
    vec3 r = dancerOne(q, clamp(j, 0.0, n - 1.0), n, gap, sc);
    if (ok > 0.5 && r.x < best.x) best = r;
  }
  float dd = best.x / SIZE.y;
  vec3 rgb = c0;
  if (best.y > 4.5) rgb = c2;
  if (best.y > 0.5 && best.y < 1.5) rgb = mix(c0, c1, smoothstep(0.0, 0.6, best.z));
  if (best.y > 1.5 && best.y < 2.5) rgb = c2;
  if (best.y > 2.5 && best.y < 3.5) rgb = c1;
  float inkD = dd * max(1.0, 0.04 / max(0.05 * sc / SIZE.y, 1e-4));
  float a = fillw(dd, 0.3 * sc / SIZE.y);
  // A faint soft halo round the raised hand (soft themes).
  float halo1 = best.y > 2.5 ? 0.0 : 0.0;
  return vec4(inked(rgb, inkD), a + halo1);
}`,
});

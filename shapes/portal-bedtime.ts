// Shapes for a lit gap under a bedroom door. Lengths are in units; x runs from the door's middle toward the bed.
import { defineShape } from '../core/define.ts';

/**
 * The light that leaks under a door: a bright strip across the door's width that, as it dims, thins and pales while its
 * tail stretches out across the floor and tapers to nothing.
 */
export const hallStrip = defineShape({
  name: 'hall-strip',
  about: 'A strip of light under a door with a tail along the floor. hw is half the door width, len where the tail ends, t the strip\'s half thickness (all units), pale 0..1 how far amber has gone pale, level 0..1 how bright, open 0..1 how far it has grown in, cx the quad centre\'s distance from the door\'s middle.',
  params: { hw: 0.8, len: 3, t: 0.07, pale: 0, level: 1, open: 1, cx: 1.5 },
  glsl: `vec4 shape(vec2 uv) {
  float S = (SIZE.x + SIZE.y) * 0.5;
  vec2 q = vec2(uv.x * SIZE.x + p_cx, uv.y * SIZE.y);
  float L = p_hw + (p_len - p_hw) * p_open;
  float s = clamp((q.x - p_hw) / max(L - p_hw, 0.01), 0.0, 1.0);
  float taper = q.x > p_hw ? mix(1.0, 0.35, s) * (1.0 - smoothstep(0.78, 1.0, s)) : 1.0;
  float h = max(p_t * p_open * taper, 0.75 * PIXEL * SIZE.y * step(0.02, taper) * step(0.02, p_open));
  float d = abs(q.y) - h;
  if (q.x < -p_hw) d = length(vec2(q.x + p_hw, q.y)) - h;
  d = max(d, q.x - L);
  float dd = d / S;
  vec3 col = mix(c0, c1, p_pale);
  float hot = 1.0 - smoothstep(0.0, max(h, 0.001), abs(q.y));
  col = mix(col, c1, hot * (0.55 + 0.35 * p_level));
  float body = mix(0.85, 1.0, p_level);
  float tail = mix(1.0, 0.55, s);
  float glowR = (0.12 + 0.3 * p_level) / S;
  float cover = max(fill(dd) * body * tail, EDGE * (0.2 + 0.4 * p_level) * halo(max(dd, 0.0), glowR) * tail);
  return vec4(col, cover);
}`,
});

/** The strip's reflection on polished floorboards: a few short streaks below it, cut where the boards meet. */
export const floorSheen = defineShape({
  name: 'portal-bedtime-floor-sheen',
  about: 'Reflection streaks on a floor under a light strip. hw, len and cx as for the strip, level 0..1 how bright, open 0..1 how far it has grown in, boards the spacing of the board joints in units, pale 0..1.',
  params: { hw: 0.8, len: 3, level: 1, open: 1, boards: 0.5, pale: 0, cx: 1.5 },
  glsl: `vec4 shape(vec2 uv) {
  float S = (SIZE.x + SIZE.y) * 0.5;
  vec2 q = vec2(uv.x * SIZE.x + p_cx, uv.y * SIZE.y);
  float L = p_hw + (p_len - p_hw) * p_open;
  float d = 9.0;
  float fade = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float yi = -0.1 - 0.12 * fi;
    float reach = p_hw + (L - p_hw) * (1.0 - 0.2 * fi) * 0.85;
    float x0 = -p_hw * 0.85;
    float x1 = max(reach, x0 + 0.05);
    float hh = max(0.028 * (1.0 - 0.18 * fi) * (0.5 + 0.5 * p_level) * p_open, 0.75 * PIXEL * SIZE.y * step(0.02, p_open));
    float cx = clamp(q.x, x0, x1);
    float di = length(vec2(q.x - cx, q.y - yi)) - hh;
    // The boards meet every p_boards units: the streak is cut there.
    float seam = abs(fract((q.x + 0.13 * fi) / max(p_boards, 0.1) + 0.5) - 0.5) * p_boards;
    di = max(di, 0.014 - seam);
    if (di < d) {
      d = di;
      fade = fi;
    }
  }
  vec3 col = mix(mix(c0, c1, p_pale), c2, 0.18 * fade);
  float dd = d / S;
  return vec4(col, max(fill(dd), EDGE * 0.15 * p_level * halo(max(dd, 0.0), 0.06 / S)) * (1.0 - 0.14 * fade));
}`,
});

/** The door itself: a plain slab with two recessed panels, lit along its foot by the strip. */
export const doorLeaf = defineShape({
  name: 'door-leaf',
  about: 'A bedroom door seen from the front. hw half width, h height above its foot (units), level 0..1 how brightly its foot is lit, open 0..1 how far it has grown in, cy the quad centre\'s height above the foot.',
  params: { hw: 0.8, h: 2, level: 1, open: 1, cy: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float S = (SIZE.x + SIZE.y) * 0.5;
  vec2 q = vec2(uv.x * SIZE.x, uv.y * SIZE.y + p_cy);
  float hh = p_h * p_open;
  vec2 b = vec2(p_hw, hh * 0.5);
  vec2 w = abs(vec2(q.x, q.y - hh * 0.5)) - b;
  float d = max(w.x, w.y);
  float dd = d / S;
  // Two recessed panels.
  vec2 pa = vec2(abs(q.x) - p_hw * 0.62, 0.0);
  float pt = max(pa.x, abs(q.y - hh * 0.75) - hh * 0.17);
  float pb = max(pa.x, abs(q.y - hh * 0.36) - hh * 0.14);
  float panel = min(pt, pb);
  vec3 col = c0 * 0.55;
  col = mix(col, c2, 0.8 * (1.0 - smoothstep(0.0, 0.05, abs(panel))));
  // Lit along the foot.
  float lit = p_level * exp(-q.y * 1.8);
  col = mix(col, c1, clamp(lit, 0.0, 0.85));
  return vec4(inked(col, dd), fill(dd));
}`,
});

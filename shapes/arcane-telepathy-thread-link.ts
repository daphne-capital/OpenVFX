// Shapes for arcane.telepathy-thread-link: forehead mind-anchor sigil and travelling thought-pulse bead.
import { defineShape } from '../core/define.ts';

/** Concentric forehead anchor sigil with an inner diamond eye and four delicate radial compass ticks. */
export const mindAnchor = defineShape({
  name: 'mind-anchor',
  about: 'A glowing psychic anchor sigil: outer halo ring in c1, inner diamond focus in c0 with a hot c2 core.',
  params: { radius: 0.56, width: 0.095, pulse: 0, spin: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_spin) * uv;
  float r = length(q);
  float ringR = p_radius * (0.86 + 0.08 * p_pulse);
  // Keep ring at least ~1.4 art pixels wide on pixel grids so it never breaks into gaps or disappears.
  float w = max(p_width * (0.9 + 0.22 * p_pulse), 1.45 * PIXEL);
  float dRing = abs(r - ringR) - w * 0.5;

  // Inner rotated diamond eye core
  vec2 a = abs(q);
  float coreR = max(p_radius * (0.40 + 0.09 * p_pulse), 1.3 * PIXEL);
  float dCore = (a.x + a.y) * 0.7071 - coreR;

  // Four crisp compass ticks projecting gently from the ring (skipped on chunky pixel grids where thin ticks alias)
  float ang = atan(q.y, q.x);
  float tickA = abs(sin(2.0 * ang));
  float tickBand = abs(r - ringR * 1.06) - w * 1.05;
  float dTick = PIXEL > 0.0 ? 1.0 : max(tickBand, tickA * r - w * 0.44);

  float d = min(min(dRing, dCore), dTick);
  float isCore = step(dCore, min(dRing, dTick));
  float hotMix = 1.0 - smoothstep(coreR * 0.15, coreR * 0.95, r);
  vec3 outerCol = mix(c1, c0, smoothstep(ringR * 0.7, ringR * 1.15, r) * 0.45);
  vec3 coreCol = mix(c0, c2, hotMix);
  vec3 col = mix(outerCol, coreCol, isCore);

  float minW = w * 0.5;
  float aCov = max(fillw(d, max(w, 0.09)), EDGE * 0.65 * halo(max(d, 0.0), 0.17));
  float inkD = d * max(1.0, 0.12 / max(minW, 0.001));
  return vec4(inked(col, inkD), aCov);
}`,
});

/** Elongated luminous thought-pulse bead travelling along the telepathy filament. */
export const thoughtBead = defineShape({
  name: 'thought-bead',
  about: 'An elongated almond-shaped thought pulse gliding along a thread: c0 outer envelope, c1 inner glow, c2 core.',
  params: { rx: 0.58, ry: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv / max(vec2(p_rx, p_ry), vec2(0.02));
  // Smooth almond wave-packet profile
  float r = length(p);
  float pinch = mix(1.0, 0.74, clamp(abs(p.x), 0.0, 1.0));
  float d = (length(vec2(p.x, p.y / pinch)) - 1.0) * min(p_rx, p_ry);
  float inner = 1.0 - smoothstep(0.15, 0.95, r);
  float hot = 1.0 - smoothstep(0.0, 0.52, r);
  vec3 col = mix(c1, c0, inner);
  col = mix(col, c2, hot);
  float a = max(fillw(d, min(p_rx, p_ry)), EDGE * 0.72 * halo(max(d, 0.0), 0.15));
  return vec4(inked(col, d), a);
}`,
});

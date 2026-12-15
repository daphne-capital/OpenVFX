// Shapes for tech.cable-tie-lacing-run: slotted nylon locking head and advancing strap-tip chevron glint.
import { defineShape } from '../core/define.ts';

/** Rounded rectangular cable-tie locking head with a recessed threading slot and glowing ratchet pawl bar. */
export const tieHead = defineShape({
  name: 'tie-head',
  about: 'A beveled cable-tie locking collar: c0 housing body, c1 raised bezel and ratchet pawl, c2 lit threading slot.',
  params: { w: 0.62, h: 0.48, corner: 0.11, slotH: 0.15, glowSlot: 0.5, pawlPulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Rounded box SDF for the outer nylon collar housing (padded inside -1..1 so halos stay off quad borders)
  vec2 b = vec2(p_w, p_h) - vec2(p_corner);
  vec2 q = abs(uv) - b;
  float dOuter = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - p_corner;

  // Inner beveled recessed face
  vec2 bIn = max(vec2(p_w * 0.78, p_h * 0.74) - vec2(p_corner * 0.65), vec2(0.02));
  vec2 qIn = abs(uv) - bIn;
  float dInner = length(max(qIn, vec2(0.0))) + min(max(qIn.x, qIn.y), 0.0) - p_corner * 0.65;

  // Horizontal threading slot passing through the collar
  vec2 slotB = vec2(p_w * 1.02, max(p_slotH, 1.2 * PIXEL));
  vec2 qSlot = abs(uv) - slotB;
  float dSlot = length(max(qSlot, vec2(0.0))) + min(max(qSlot.x, qSlot.y), 0.0);

  // Subtle recessed shadow channel hugging the slot walls for crisp mechanical contrast
  vec2 wallB = vec2(p_w * 0.96, max(p_slotH * 1.45, 2.0 * PIXEL));
  vec2 qWall = abs(uv) - wallB;
  float dWall = length(max(qWall, vec2(0.0))) + min(max(qWall.x, qWall.y), 0.0);

  // Ratchet pawl catch tooth seated directly above the slot centre
  vec2 pawlPos = uv - vec2(p_w * 0.14, p_slotH * 1.55);
  vec2 qPawl = abs(pawlPos) - vec2(p_w * 0.28, max(p_slotH * 0.52, 0.95 * PIXEL));
  float dPawl = length(max(qPawl, vec2(0.0))) + min(max(qPawl.x, qPawl.y), 0.0);

  // Colour zones: c0 outer collar housing, c1 beveled inner face, c2 illuminated threading slot and pawl glint
  float isBevel = 1.0 - smoothstep(-0.02, 0.02, dInner);
  float isWall = 1.0 - smoothstep(-0.02, 0.02, dWall);
  float isSlot = 1.0 - smoothstep(-0.02, 0.02, dSlot);
  float isPawl = 1.0 - smoothstep(-0.02, 0.02, dPawl);

  vec3 col = mix(c0, c1, isBevel * 0.55);
  col = mix(col, c0 * 0.62, isWall * 0.65);
  vec3 slotCol = mix(c2, c1, 0.15 + 0.35 * p_pawlPulse);
  col = mix(col, slotCol, isSlot * clamp(0.72 + 0.28 * p_glowSlot, 0.0, 1.0));
  col = mix(col, c2, isPawl * (0.55 + 0.45 * p_pawlPulse));

  // Crisp contained exterior halo on soft themes (zero clipping at quad border)
  float slotGlow = EDGE * 0.42 * p_glowSlot * halo(max(dSlot, 0.0), 0.16) * (1.0 - smoothstep(0.14, 0.36, max(dOuter, 0.0)));
  float bodyGlow = EDGE * 0.26 * halo(max(dOuter, 0.0), 0.13);
  float a = max(fill(dOuter), max(slotGlow, bodyGlow));
  return vec4(inked(col, dOuter), a);
}`,
});

/** Pointed directional glint riding the advancing tapered tip of the cable tie. */
export const tipSpark = defineShape({
  name: 'tip-spark',
  about: 'A sleek pointed chevron glint marking the strap tip: c0 wings, c1 hot core, c2 trailing accent.',
  params: { rx: 0.56, ry: 0.34 },
  glsl: `vec4 shape(vec2 uv) {
  // Asymmetric arrow-diamond pointed toward +x
  float stretch = uv.x > 0.0 ? p_rx : p_rx * 0.72;
  vec2 p = vec2(uv.x / max(stretch, 0.02), uv.y / max(p_ry, 0.02));
  float d = (abs(p.x) + abs(p.y) - 1.0) * min(p_rx, p_ry) * 0.72;
  float r = length(p);
  float coreMix = 1.0 - smoothstep(0.08, 0.62, r);
  float tailMix = smoothstep(0.1, -0.75, p.x);
  vec3 col = mix(c0, c2, tailMix * 0.65);
  col = mix(col, c1, coreMix);
  float a = max(fillw(d, min(p_rx, p_ry)), EDGE * 0.62 * halo(max(d, 0.0), 0.14));
  return vec4(inked(col, d), a);
}`,
});

// Notification ping shapes: a crisp UI badge dot and a breathing hold aura that adapts cleanly to flat themes.
import { defineShape } from '../core/define.ts';

/**
 * A polished UI notification dot: c0 fills the core body, c1 frames a crisp outer collar bezel, and c2 draws a
 * sleek upper-left curved gleam inside the face so the badge reads as a tactile interface ping in every theme.
 */
export const pingBadge = defineShape({
  name: 'ping-badge',
  about: 'A UI notification dot with c0 body, c1 outer collar bezel and c2 upper-left inner highlight arc.',
  params: { radius: 0.72, rim: 0.28, glint: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rad = max(p_radius, 0.001);
  float d = r - rad;
  float bodyA = fill(d);
  float glowA = EDGE * 0.45 * p_bloom * halo(max(d, 0.0), 0.24);
  float a = max(bodyA, glowA);

  // Outer collar bezel in c1 (secondary), inner face in c0 (primary).
  float innerR = rad * (1.0 - clamp(p_rim, 0.06, 0.55));
  float collarMask = fillw(innerR - r, max(rad * p_rim, 0.14));
  vec3 col = mix(c0, c1, collarMask);

  // Sleek upper-left curved highlight arc in c2 (accent) hugging the inner face.
  float arcR = innerR * 0.68;
  float arcThick = max(rad * 0.14, PIXEL * 1.1);
  float ang = atan(uv.y, uv.x);
  // Centre of highlight arc at 135 deg (2.356 rad), spanning ~55 deg each side.
  float da = abs(ang - 2.3561945);
  da = min(da, 6.2831853 - da);
  float arcEnd = max(da - 0.52, 0.0) * arcR;
  float arcD = length(vec2(abs(r - arcR), arcEnd)) - arcThick * 0.5;
  float gleamMask = fillw(arcD, arcThick * 1.4) * clamp(p_glint, 0.0, 1.0);
  col = mix(col, c2, gleamMask * 0.92);

  // Soft outer halo shifts smoothly toward c1 outside the badge edge.
  vec3 outCol = mix(c1, inked(col, d), step(d, 0.02));
  return vec4(outCol, a);
}`,
});

/**
 * Slow breathing hold aura behind the notification dot: a soft radial light in soft themes, and six gentle
 * radiating shine ticks around the badge in flat themes (solid alpha, shrinking cleanly to zero at exit).
 */
export const pingAura = defineShape({
  name: 'ping-aura',
  about: 'A breathing hold aura: soft radial glow in soft themes, or six delicate radiating shine ticks in flat themes.',
  params: { inner: 0.46, len: 0.24, thick: 0.09, power: 1.9, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (p_flat < 0.5) {
    float x = clamp(1.0 - r, 0.0, 1.0);
    vec3 col = mix(c1, c0, x);
    return vec4(col, pow(x, max(p_power, 0.5)));
  }
  // Six delicate radial shine capsules spaced evenly around the badge, with zero alpha fade.
  float seg = 6.2831853 / 6.0;
  float ang = atan(uv.y, uv.x) + 0.5235988;
  float sector = floor(ang / seg + 0.5);
  float local = ang - sector * seg;
  vec2 q = vec2(cos(local), sin(local)) * r;
  float startR = clamp(p_inner, 0.15, 0.85);
  float endR = min(0.94, startR + max(p_len, 0.0));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfT = max(p_thick * 0.5, PIXEL * 0.65);
  float cx = clamp(q.x, startR, endR);
  float d = length(q - vec2(cx, 0.0)) - halfT;
  float alive = step(px * 0.7, p_thick * 0.5) * step(px * 0.8, p_len);
  float alt = mod(abs(sector), 2.0);
  vec3 col = mix(c0, c1, step(0.5, alt));
  float inkD = d * max(1.0, 0.11 / max(halfT, 0.001));
  float a = fillw(d, max(p_thick * 1.4, 0.12)) * alive;
  return vec4(inked(col, inkD), a);
}`,
});

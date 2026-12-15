// Extra-life token shape: a crisp analytical heart outline with a nested jewel core and a specular glint.
// Painted with c0 (main heart outline), c1 (hot highlight / sheen) and c2 (inner heart badge).
import { defineShape } from '../core/define.ts';

// Hold one crisp band as the two heartbeat ripples travel outwards.
export const lifePulse = defineShape({
  name: 'life-pulse',
  about: 'A two-tone ripple with a bright inner rim that closes as the heartbeat subsides.',
  params: { radius: 0.6, width: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = min(0.21, max(p_width * 0.5, min(0.74 * px, 3.5 * p_width)));
  float r = length(uv) - p_radius;
  float d = abs(r) - w;
  vec3 col = mix(c1, c0, smoothstep(-0.58 * w - 0.001, 0.42 * w, r));
  return vec4(inked(col, d * max(1.0, 0.12 / max(0.001, w))), fill(d) * step(0.004, p_width));
}`,
});

export const lifeToken = defineShape({
  name: 'life-token',
  about: 'A heart-outline extra-life token: bold c0 heart rim, c2 nested inner heart badge and c1 specular glint.',
  params: {
    /** Overall heart radius as a share of the quad half-size; keep under 0.72 so neon glow never clips the quad. */
    radius: 0.64,
    /** Thickness of the heart outline in uv units. */
    rim: 0.17,
    /** Visibility of the nested inner heart badge (0 leaves a hollow heart outline, 1 draws the full inner gem). */
    inner: 1,
    /** Diagonal glint sweep across the heart, -1.2 to 1.2. */
    shine: -0.4,
    /** Outer neon glow strength (ignored on flat themes where EDGE is near 0). */
    bloom: 1,
  },
  glsl: `float lifeHeart(vec2 uv, float rad) {
  float sc = 0.68 / max(rad, 0.001);
  vec2 q = uv * sc;
  q.y += 0.54;
  q.x = abs(q.x);
  float dTop = length(q - vec2(0.25, 0.75)) - 0.35355339;
  vec2 d1 = q - vec2(0.0, 1.0);
  float m = max(q.x + q.y, 0.0) * 0.5;
  vec2 d2 = q - vec2(m, m);
  float sgn = q.x < q.y ? -1.0 : 1.0;
  float dBot = sqrt(min(dot(d1, d1), dot(d2, d2))) * sgn;
  return mix(dBot, dTop, step(1.0, q.x + q.y)) / sc;
}

vec4 shape(vec2 uv) {
  float dH = lifeHeart(uv, p_radius);
  float halfRim = max(p_rim * 0.5, 0.85 * PIXEL);
  float dRim = abs(dH) - halfRim;
  float gap = max(0.075, 1.2 * PIXEL);
  float dGem = dH + halfRim + gap;

  float rimA = fill(dRim);
  float gemA = clamp(p_inner, 0.0, 1.0) * fill(dGem);
  float bodyA = max(rimA, gemA);

  // Diagonal specular glint sweeping across the upper lobes and rim, plus a subtle hot centre line on soft themes.
  float diag = uv.x * 0.78 - uv.y * 0.62 - p_shine;
  float glint = fill(abs(diag) - 0.085) * smoothstep(-0.35, 0.25, uv.y);
  float hotLine = EDGE * (1.0 - clamp(abs(dH) / max(halfRim, 0.001), 0.0, 1.0));
  vec3 rimCol = inked(mix(c0, c1, clamp(hotLine * 0.6 + glint * 0.65, 0.0, 1.0)), dRim);

  // Inner heart badge in c2 with a tiny upper-left core glint.
  float dotSpec = fill(length(uv - vec2(-0.08, 0.07)) - 0.055);
  vec3 gemCol = inked(mix(c2, c1, clamp(dotSpec * 0.75 + glint * 0.45, 0.0, 1.0)), dGem);

  // Combine rim over inner gem cleanly.
  vec3 bodyRgb = mix(gemCol, rimCol, clamp(rimA / max(bodyA, 0.0001), 0.0, 1.0));

  // Soft outer glow only on soft-edge themes, tapered to zero well inside the quad edge.
  float edgeMask = 1.0 - smoothstep(0.78, 0.95, length(uv));
  float bloomA = EDGE * p_bloom * 0.55 * halo(max(dRim, 0.0), 0.18) * edgeMask;
  float cover = max(bodyA, bloomA);
  vec3 outRgb = mix(c0, bodyRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

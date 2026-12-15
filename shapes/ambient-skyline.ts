// Shapes for ambient scenery: a row of white spires on the ground, lit from the top down.
import { defineShape } from '../core/define.ts';

/**
 * A skyline of spires standing on the bottom of the quad. The quad is drawn in units, so `size` is the half-width and
 * half-height of the skyline in the world. `lead` is the tallest spire; the light runs down it as `wave` goes from 0
 * to 1 and reaches every other spire `gap` waves later for each spire it is away, so the sunrise passes from tower to
 * tower. c0 is the lit stone and the bright line, c1 the lit shade and the glow round the towers, c2 the towers still
 * in shadow. `grow` raises the towers from the ground (0 draws nothing); `glow` is the glow of the whole city.
 */
export const spireSkyline = defineShape({
  name: 'spire-skyline',
  about: 'A row of spires on the ground, lit from the top down one after another, with a bright line where the light is passing.',
  params: { count: 7, lead: 2, grow: 1, wave: 0, gap: 0.1, line: 0.12, glow: 0, girth: 0.85, sun: -0.5, bloom: 1, floor: 0.3, side: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  // The quad has a margin of p_floor under the ground line and above the tallest tip, and of p_side at each end, so the
  // glow round the towers is never cut off by the quad's edge.
  vec2 P = vec2(uv.x * SIZE.x, (uv.y + 1.0) * SIZE.y - p_floor);
  float H = 2.0 * SIZE.y - 2.0 * p_floor;
  float W = SIZE.x - p_side;
  float n = max(p_count, 1.0);
  float cw = 2.0 * W / n;
  float cell = clamp(floor((P.x / (2.0 * W) + 0.5) * n), 0.0, n - 1.0);
  float lx = P.x - ((cell + 0.5) * cw - W);
  float isLead = step(abs(cell - p_lead), 0.5);
  float h1 = hash21(vec2(cell, floor(PLAY * 97.0)));
  float h2 = hash21(vec2(cell + 31.0, floor(PLAY * 53.0)));

  // The spire: a straight body, then a cone to a point. The lead is the tallest.
  float ht = H * mix(mix(0.38, 0.74, h1), 0.96, isLead) * p_grow;
  float bw = min(0.5 * cw * p_girth * mix(0.82, 1.0, h2), 0.42);
  float yb = ht * mix(0.3, 0.66, h2);
  float t = clamp((P.y - yb) / max(ht - yb, 0.001), 0.0, 1.0);
  float hw = bw * (1.0 - pow(t, 0.8));
  float slope = bw / max(ht - yb, 0.001);
  float k = inversesqrt(1.0 + slope * slope * step(yb, P.y));
  float dT = max((abs(lx) - hw) * k, P.y - ht);
  float dU = dT / SIZE.y;
  float ground = step(0.0, P.y) * step(abs(P.x), W);
  float inT = fill(dU) * ground;

  // How far the light has come down this tower: 0 not yet, 1 all of it.
  float q = clamp(p_wave - abs(cell - p_lead) * p_gap, 0.0, 1.0);
  float yF = ht * (1.0 - q);
  float started = step(0.0001, q);
  float lit = step(yF, P.y) * started;
  float side = lx / max(bw, 0.001);
  float facing = clamp(0.5 + 0.5 * side * p_sun, 0.0, 1.0);
  vec3 litRgb = mix(c1, c0, clamp(0.3 + 0.7 * facing + 0.5 * p_glow, 0.0, 1.0));
  vec3 rgb = mix(c2, litRgb, lit);

  // The bright line at the front of the light, and a lighter stretch of stone just above it.
  float onLine = started * step(q, 0.9999);
  float dl = abs(P.y - yF);
  float ln = onLine * ground * fillw((dl - p_line * 0.5) / SIZE.y, 0.1);
  float behind = onLine * lit * (1.0 - smoothstep(0.0, p_line * 5.0, P.y - yF));
  rgb = mix(rgb, c0, max(ln, 0.65 * behind));
  rgb = inked(rgb, dU);

  // Soft themes: light spilling off the line and a glow round every lit tower. Flat themes: a solid band round them.
  float growK = smoothstep(0.0, 0.15, p_grow);
  float lq = smoothstep(0.0, 0.6, q) * growK;
  float edgeFade = smoothstep(0.0, 0.1, 0.5 * cw - abs(lx)) * smoothstep(-0.1, 0.0, P.y) * step(abs(P.x), W);
  float spill = EDGE * onLine * edgeFade * halo(length(vec2(max(abs(lx) - hw, 0.0), P.y - yF)), p_line * 2.2) * 0.6;
  float bloomA = EDGE * p_bloom * p_glow * lq * 0.7 * edgeFade * halo(max(dT, 0.0), 0.1 + 0.06 * min(p_glow, 2.0));
  float band = (1.0 - EDGE) * step(0.05, p_glow) * step(0.5, q) * smoothstep(-0.12, 0.0, P.y) * growK * fill((dT - 0.05 - 0.05 * p_glow) / SIZE.y);
  float a = max(inT, max(max(spill, bloomA), band));
  vec3 outRgb = mix(c1, c0, clamp(spill * 1.5, 0.0, 1.0));
  return vec4(mix(outRgb, rgb, clamp(inT / max(a, 0.0001), 0.0, 1.0)), a);
}`,
});

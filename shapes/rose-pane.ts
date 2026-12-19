import { defineShape } from '../core/define.ts';

// The point of the lancet is also the cutout in its matching border pane.
// Distances are in window radii, before the individual piece is turned or moved.
export const rosePane = defineShape({
  name: 'rose-pane',
  about: 'A cut glass lancet, its matching border section or the central cabochon of a rose window.',
  params: { band: 0, half: 0.39, pivot: 0.4, box: 0.4, tip: 0.73, lead: 0.012, shine: -2, angle: 0, grain: 0.5,
    offset: 0, spin: 0, growth: 1, height: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  // Opposite pieces share a draw. Fold at the diameter, then undo the flight
  // transform about the centre of the pane before cutting its edges.
  float face = p_band < 1.5 && uv.x < 0.0 ? -1.0 : 1.0;
  vec2 local = uv * vec2(p_box, p_height) * face - vec2(p_offset, 0.0);
  float cs = cos(p_spin);
  float sn = sin(p_spin);
  local = vec2(local.x * cs + local.y * sn, local.y * cs - local.x * sn) / max(0.001, p_growth);
  vec2 q = local + vec2(p_pivot, 0.0);
  float r = length(q);
  float y = abs(q.y);
  float side = y * cos(p_half) - q.x * sin(p_half);
  float slope = (p_tip - 0.43) / (0.43 * tan(p_half));
  float cut = (q.x - p_tip + y * slope) / sqrt(1.0 + slope * slope);
  float d = max(max(side, cut), 0.15 - r);
  float seam = abs(r - 0.36);
  float tint = step(0.36, r);
  if (p_band > 0.5) {
    d = max(max(side, -cut), r - 1.0);
    float rim = r - 0.84;
    float jewel = (abs(r - 0.92) + y * 0.52) * 0.88 - 0.057;
    if (PIXEL * p_height > 0.035 || p_lead > 0.019) jewel = 1.0;
    seam = min(abs(rim), abs(jewel));
    tint = step(0.0, rim) - step(jewel, 0.0);
  }
  if (p_band > 1.5) {
    d = r - 0.15;
    seam = abs(r - 0.11);
    tint = step(0.11, r);
  }
  float joint = min(-d, seam);
  vec2 glass = q * 18.0 + vec2(23.0, 9.0) * p_grain;
  float ripple = vnoise(glass) + 0.45 * vnoise(glass * 2.6);
  float facet = step(0.0, local.y + 0.54 * local.x - 0.05);
  vec3 body = mix(c0, c1, tint) * (0.68 + ripple * 0.25 + 0.11 * facet);
  float reflection = face * dot(q, vec2(cos(p_angle), -sin(p_angle)));
  float sweep = 1.0 - smoothstep(0.025, 0.17, abs(reflection - p_shine + 0.046 * ripple));
  float lead = max(p_lead, min(0.032, PIXEL * p_height * 0.54));
  float bevel = 1.0 - smoothstep(0.0, 0.022, abs(joint - lead - 0.008));
  body += mix(c0, c1, 0.5) * (0.52 * sweep + 0.32 * bevel);
  float detail = p_band > 1.5 ? 0.18 : 0.4;
  float metal = fillw((joint - lead) / detail, 0.06);
  vec3 rgb = mix(body, c2, metal);
  return vec4(inked(rgb, 2.0 * d / detail), fillw(d / detail, 0.08));
}`,
});

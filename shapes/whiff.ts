// Glancing air-slip arcs for miss and dodge effects.
import { defineShape } from '../core/define.ts';

/**
 * Two nested sideways-opening air arcs that sweep along -x and thin cleanly to zero.
 * c0 colours the lead arc, c1 the inner companion arc, and c2 the bright nose highlight.
 */
export const whiffArc = defineShape({
  name: 'whiff-arc',
  about: 'Nested sideways glancing air arcs pointing along -x, thinning smoothly to sharp tips.',
  params: { radius: 0.68, width: 0.14, span: 1.08, shift: 0.26, echo: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 sc = vec2(cos(p_span), sin(p_span));

  // Lead crescent opening toward -x, centred at (p_shift, 0).
  vec2 q1 = uv - vec2(p_shift, 0.0);
  vec2 p1 = vec2(-q1.x, abs(q1.y));
  float len1 = max(length(p1), 1e-4);
  float in1 = step(p1.y * sc.x, p1.x * sc.y);
  float dArc1 = mix(length(p1 - sc * p_radius), abs(len1 - p_radius), in1);
  float ang1 = acos(clamp(p1.x / len1, -1.0, 1.0));
  float tap1 = clamp(1.0 - pow(ang1 / max(p_span, 0.05), 1.5), 0.0, 1.0);
  float hw1 = p_width * 0.5 * (0.14 + 0.86 * tap1);
  float d1 = dArc1 - hw1;
  float vis1 = step(0.65 * px, p_width * 0.5);

  // Inner companion arc trailing slightly behind the lead arc.
  float r2 = p_radius * 0.66;
  vec2 q2 = uv - vec2(p_shift + 0.25, 0.0);
  vec2 p2 = vec2(-q2.x, abs(q2.y));
  float len2 = max(length(p2), 1e-4);
  float span2 = p_span * 0.94;
  vec2 sc2 = vec2(cos(span2), sin(span2));
  float in2 = step(p2.y * sc2.x, p2.x * sc2.y);
  float dArc2 = mix(length(p2 - sc2 * r2), abs(len2 - r2), in2);
  float ang2 = acos(clamp(p2.x / len2, -1.0, 1.0));
  float tap2 = clamp(1.0 - pow(ang2 / max(span2, 0.05), 1.4), 0.0, 1.0);
  float hw2 = p_width * 0.5 * p_echo * (0.2 + 0.8 * tap2);
  float d2 = dArc2 - hw2;
  float vis2 = step(0.65 * px, p_width * 0.5 * p_echo);

  float a1 = vis1 * max(fill(d1), EDGE * 0.5 * halo(max(d1, 0.0), p_width * 1.5 + 0.03));
  float a2 = vis2 * max(fill(d2), EDGE * 0.45 * halo(max(d2, 0.0), p_width * 1.3 + 0.025));

  float ink1 = d1 * max(1.0, 0.22 / max(p_width, 1e-4));
  float ink2 = d2 * max(1.0, 0.22 / max(p_width * 0.9, 1e-4));
  vec3 col1 = inked(mix(c0, c2, 0.35 * tap1), ink1);
  vec3 col2 = inked(c1, ink2);

  float a = max(a1, a2);
  float w2 = a2 * (1.0 - a1 * 0.35);
  vec3 col = mix(col1, col2, clamp(w2 / max(a1 + w2, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

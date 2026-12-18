import { defineShape } from '../core/index.ts';

// All the marks use the same local coordinates, including the moving reflection.
export const sashWindow = defineShape({
  name: 'sash-window',
  about: 'A bevelled sash with a projecting sill, four glass panes and slanted reflections.',
  params: { span: 1, bar: 0.08, gleam: 0 },
  glsl: `float sashBox(vec2 q, vec2 halfSize) {
  vec2 a = abs(q) - halfSize;
  return length(max(a, vec2(0.0))) + min(max(a.x, a.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 2.0 + vec2(0.0, 0.48);
  vec2 b = vec2(p_span, 0.94);
  vec2 inner = b - vec2(p_bar * 1.55);
  float box = sashBox(q, b) - 0.025;
  float sill = sashBox(q + vec2(0.0, 0.965), vec2(b.x + 0.14, 0.072)) - 0.02;
  float d = min(box, sill);
  vec2 pane = abs(q - vec2(0.0, 0.09));
  float glass = max(sashBox(q, inner), p_bar * 0.44 - min(pane.x, pane.y));
  float bevel = max(abs(q.x) - b.x, abs(q.y) - b.y);
  float ridge = max(1.0 - smoothstep(0.012, 0.032, abs(bevel + 0.045)), 1.0 - smoothstep(0.015, 0.035, abs(q.y + 0.929)));
  vec3 trim = mix(c0 * 0.49, c2, 0.05 + 0.69 * ridge);
  if (q.y < -0.965) trim = c0;
  float slope = q.x - 0.62 * q.y - p_gleam;
  float stripe = min(abs(slope + 0.41) - 0.095, abs(slope + 0.17) - 0.033);
  float reflection = 1.0 - smoothstep(-0.006, 0.014, stripe);
  vec3 tint = mix(c0, c1, 0.23 + 0.6 * smoothstep(-0.85, 0.91, q.y));
  tint = mix(tint, c2, 0.45 * reflection);
  vec3 rgb = mix(trim, tint, 1.0 - smoothstep(-0.012, 0.006, glass));
  return vec4(inked(rgb, d * 0.5), fillw(d * 0.5, 0.15));
}`,
});

export const tremblingHalo = defineShape({
  name: 'trembling-halo',
  about: 'A tilted hoop with a vibrating filament, a bright leading edge and a soft corona.',
  params: { radius: 0.92, depth: 0.32, band: 0.09, lift: 1.1, sway: 0, tilt: 0, ripple: 0, phase: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 2.0 - vec2(p_sway, p_lift);
  q.y -= p_tilt * q.x;
  q.y /= p_depth;
  float a = atan(q.y, q.x + 0.00001);
  float r = p_radius + p_ripple * (sin(7.0*a + p_phase) + 0.45*cos(11.0*a - p_phase));
  float adjust = inversesqrt(1.0 + sin(a)*sin(a) * (1.0 / (p_depth*p_depth) - 1.0));
  float dist = abs(length(q) - r) * adjust;
  float w = p_band * (0.94 - 0.2*sin(a) + 0.12*cos(3.0*a - p_phase*0.25));
  float edge = dist - max(w * 0.68, min(1.2 * PIXEL, 0.13));
  float line = fillw(edge * 0.5, 0.055);
  float shine = 1.0 - smoothstep(0.08, 0.53, dist / w);
  vec3 body = mix(c0, c1, 0.5 + 0.48 * sin(2.0*a + p_phase*0.25));
  float aura = p_bloom * halo(max(edge, 0.0)*0.5, 0.105);
  return vec4(mix(body, c2, shine), max(line, aura * 0.65));
}`,
});

export const panePing = defineShape({
  name: 'pane-ping',
  about: 'A pinprick of reflected light with four pointed rays and an expanding echo.',
  params: { x: 0, y: 0, reach: 0.3, ring: 0.1, ray: 0.1, weight: 0.02, span: 1, bar: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 2.0 - vec2(p_x, p_y);
  vec2 z = abs(q);
  float star = max(z.x, z.y) + 3.8 * min(z.x, z.y) - p_ray;
  float arc = abs(length(q) - p_ring) - p_weight;
  float ripple = fillw(arc * 0.5, 0.04) * smoothstep(0.0, 0.015, p_weight);
  float point = fillw(star * 0.22, 0.05);
  float light = halo(length(q) * 0.5, p_reach * 0.38) * clamp(EDGE, 0.0, 1.0);
  vec2 pos = uv * 2.0 + vec2(0.0, 0.48);
  vec2 outer = abs(pos) - vec2(p_span, 0.94) + vec2(p_bar * 1.55);
  float bars = p_bar * 0.44 - min(abs(pos.x), abs(pos.y - 0.09));
  float glass = fillw(0.5 * max(max(outer.x, outer.y), bars), 0.04);
  return vec4(mix(c0, c1, point), glass * max(max(ripple, point), light * 0.56));
}`,
});

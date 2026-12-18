import { defineShape } from '../core/index.ts';

// A section through the skin of the water. The two halves of the bridge share
// a waist until the break, then roll up towards their respective reservoirs.
export const liquidBridge = defineShape({
  name: 'liquid-bridge',
  about: 'A pinching meniscus and the glossy bead pulled from it.',
  params: { height: 1, radius: 0.2, waist: 0.06, gap: 0, lean: 0, foot: 0.5, bead: 1, span: 2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_span + vec2(0., p_span * 0.80);
    float h = p_height;
    float v = clamp(q.y / h, 0., 1.);
    float x = q.x - p_lean * v * v * (3. - 2. * v);
    float top = h * (0.55 + 0.45 * p_gap);
    float bottom = h * 0.55 * (1. - p_gap);
    float a = clamp(q.y / max(bottom, 0.001), 0., 1.);
    float b = clamp((h - q.y) / max(h - top, 0.001), 0., 1.);
    float r = p_radius * p_bead;
    float toe = p_foot * pow(1. - a, 3.) + p_waist;
    float lip = r * 0.86 * (1. - b) * (1. - b) + p_waist * p_bead;
    float base = max(-q.y - 0.018, length(vec2(x, max(0., q.y - bottom))) - toe);
    float stem = max(q.y - h, length(vec2(x, max(0., top - q.y))) - lip);
    vec2 bulb = vec2(q.x - p_lean, q.y - h);
    float orb = length(bulb) - r;
    float d = min(base, min(stem, orb));
    float w = max(0.001, max(toe, max(lip, sqrt(max(0., r*r - bulb.y*bulb.y)))));
    float side = clamp(x / w, -1., 1.);
    float shine = smoothstep(0.28, 0.85, -side) + 0.72 * smoothstep(0.68, 1., side);
    vec3 body = mix(c1, c0, clamp(0.45 - side * 0.53 + 0.22 * cos(8. * v), 0., 1.));
    vec2 glint = (bulb + vec2(0.35, -0.38) * r) * vec2(1.15, 1.6);
    float gleam = fillw((length(glint) - 0.31 * r) / SIZE.y, 0.05);
    body = mix(body, c2, max(gleam, clamp(shine, 0., 1.)));
    return vec4(inked(body, 4. * d / SIZE.y), fillw(d / SIZE.y, 0.09));
  }`,
});

export const tensionPool = defineShape({
  name: 'tension-pool',
  about: 'A foreshortened lens of water with a curling reflected rim.',
  params: { radius: 1, depth: 0.2, ripple: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(p_radius, p_depth);
    q.y += 0.055 * sin(8. * q.x + p_phase) + 0.11 * cos(5. * q.x - p_phase);
    float r = length(q);
    float d = (r - 1.) * p_depth;
    float wave = cos(14. * r - p_phase);
    float reflection = smoothstep(0.2, 0.72, wave + 0.35 * q.y);
    vec3 water = mix(c1, c0, 0.25 + 0.48 * reflection + 0.19 * q.y);
    float crest = smoothstep(0.80, 0.96, r) * smoothstep(-0.65, 0.45, q.y - q.x);
    float lip = smoothstep(0.75, 1., wave) * smoothstep(0.14, 0.4, abs(q.x)) * p_ripple;
    return vec4(inked(mix(water, c2, max(crest, lip)), d * 2.5), fillw(d, 0.13));
  }`,
});

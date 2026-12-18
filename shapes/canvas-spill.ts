import { defineShape } from '../core/define.ts';

// Both layers use the same bowed sheet coordinates. The middle of the low hem is (0.76, 0).
export const wetCanvas = defineShape({
  name: 'wet-canvas',
  about: 'A sagging canvas with a stitched hem, eyelets and a pool sliding towards one edge.',
  params: { sag: 0.2, water: 0, slide: 0, drain: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (uv.x - 0.18 * uv.y) / 0.76;
  float y = (uv.y + p_sag * (1.0 - x*x)) / (0.69 - 0.29 * p_sag);
  vec2 q = vec2(x, y);
  vec2 edge = abs(q) - vec2(0.97);
  float cloth = length(max(edge, vec2(0.0))) + min(max(edge.x, edge.y), 0.0) - 0.03;
  if (p_water < 0.5) {
    float fold = pow(abs(x), 2.0) * sin(15.0 * y + 5.0 * abs(x) + p_phase);
    vec3 col = mix(c0, c1, 0.19 + 0.13 * y + 0.12 * fold);
    col = mix(col, c2, 0.76 * fillw(-cloth - 0.145, 0.06));
    float along = abs(x) > abs(y) ? y : x;
    float seam = stroke(cloth + 0.095, 0.041) * step(0.28, fract(6.0 * along));
    col = mix(col, c0, seam);
    float eye = length((abs(q) - vec2(0.88, 0.78)) * vec2(1.8, 1.0));
    col = mix(col, c2, fillw(eye - 0.135, 0.12));
    col = mix(col, c0, fillw(eye - 0.068, 0.08));
    return vec4(inked(col, cloth * 1.7), fillw(cloth, 0.2));
  }
  float r = 1.0 - p_drain;
  vec2 centre = vec2(mix(-0.06, 1.0 - 0.34 * r, p_slide), 0.0);
  vec2 radii = vec2(mix(0.71, 0.57, p_slide), 0.66) * max(r, 0.001);
  vec2 z = (q - centre) / radii;
  float a = atan(z.y, z.x);
  float rim = length(z) - 0.94 - 0.055 * sin(5.0 * a + p_phase) - 0.04 * sin(3.0 * a - p_phase);
  float d = max(rim * r, x - 1.0);
  vec3 col = mix(c1, c0, smoothstep(-0.95, 0.15, z.y + 0.19 * sin(z.x * 5.0 + p_phase)));
  col = mix(col, c2, stroke(rim + 0.12, 0.069) * smoothstep(-0.32, 0.2, z.y - z.x));
  float fleck = length((z - vec2(-0.29, 0.24)) * vec2(1.0, 3.8));
  col = mix(col, c2, fillw(fleck - 0.25, 0.12));
  return vec4(inked(col, d * 2.1), fillw(d, 0.12) * step(0.012, r));
}`,
});

export const canvasRunoff = defineShape({
  name: 'canvas-runoff',
  about: 'A broad tongue of water curling over a lip, stretching into rivulets and finally pinching off.',
  params: { head: 1, tail: 0, phase: 0, flow: 0.29 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.5 - uv.y / 1.42;
  float s = clamp(h, p_tail, p_head);
  float bend = 1.0 - pow(1.0 - s, 3.0);
  float rip = sin(16.0 * s - p_phase);
  float x = uv.x - mix(-0.32, 0.32, bend) - 0.035 * rip * sin(s * 3.14159);
  float w = p_flow * (1.28 - 0.68 * bend + 0.09 * rip + 0.17 * s);
  float z = x / max(0.001, w);
  float cap = max(p_tail - h, h - p_head) * 2.95;
  float d = length(vec2(x, max(0.0, cap))) - w;
  float vein = abs(z + 0.32 + 0.23 * sin(8.0 * s - p_phase * 0.56));
  vec3 col = mix(c1, c0, smoothstep(-0.85, 0.3, z));
  col = mix(col, c2, (1.0 - smoothstep(0.09, 0.23, vein)) * smoothstep(-0.9, 0.4, rip));
  col = mix(col, c2, stroke(z - 0.77, 0.12));
  return vec4(inked(col, d * 2.0), fillw(d, 0.08));
}`,
});

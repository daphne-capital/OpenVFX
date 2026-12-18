import { defineShape } from '../core/define.ts';

export const umbrella = defineShape({
  name: 'tumbling-umbrella',
  about: 'A five-panel rain canopy with bowed seams, wet piping and a crook handle.',
  params: { crown: 0.7, billow: 0, reach: 0.63 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.91;
  float y = (uv.y - 0.015 - p_billow * x * x) / p_crown;
  // The seams fan out from the ferrule, meeting the five scallops at the hem.
  float spread = sqrt(max(0.001, 1.0 - max(y, 0.0) * max(y, 0.0)));
  float panel = abs(x) / max(0.08, spread);
  float fold = abs(fract(panel * 2.5 + 0.5) - 0.5) * 2.0;
  float hem = 0.115 * (1.0 - fold * fold) - y;
  float shell = (length(vec2(x, max(y, 0.0))) - 1.0) * p_crown;
  float cloth = max(shell, hem * p_crown);
  vec3 fabric = mix(c0, c1, smoothstep(0.19, 0.21, panel));
  fabric = mix(fabric, c2, smoothstep(0.59, 0.61, panel));
  fabric *= 1.0 - 0.23 * fold * fold;
  fabric = mix(fabric, c0, 0.35 * smoothstep(0.25, 0.95, y));
  float piping = max(stroke(hem * p_crown + 0.046, 0.024), stroke((fold - 1.0) * spread * 0.18, 0.014));
  fabric = mix(fabric, c2, 0.82 * piping);
  float sheen = stroke(shell + 0.075, 0.032) * smoothstep(0.12, 0.34, -x) * smoothstep(0.38, 0.68, y);
  fabric = mix(fabric, c2, sheen);
  float shaft = length(vec2(uv.x, uv.y - clamp(uv.y, -p_reach, p_crown + 0.098))) - max(0.042, min(0.07, 0.68 * PIXEL));
  vec2 q = uv - vec2(0.14, -p_reach);
  float crook = abs(length(vec2(q.x, min(0.0, q.y))) - 0.14);
  float grip = length(vec2(crook, max(0.0, q.y - 0.072))) - 0.055;
  float metal = min(shaft, grip);
  vec3 handle = mix(c1, c2, smoothstep(-0.028, 0.012, uv.x));
  handle = mix(handle, c0, step(grip, shaft));
  vec3 paint = mix(inked(handle, metal * 2.6), inked(fabric, cloth * 1.8), fillw(cloth, 0.18));
  return vec4(paint, fillw(min(cloth, metal), 0.19));
}`,
});

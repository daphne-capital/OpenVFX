import { defineShape } from '../core/define.ts';

export const cityPlate = defineShape({
  name: 'city-plate',
  about: 'Bevelled diamond foundation of a district.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv * 1.08 + vec2(0.0, 0.04));
  float edge = q.x * 0.51 + max(0.0, q.y - 0.04) - 0.51;
  float top = q.x * 0.51 + abs(uv.y * 1.08) - 0.51;
  vec3 col = mix(c0 * 0.45, mix(c2,c1,step(uv.x,0.0)) * 0.78, step(0.0,top));
  col = mix(col,c2 * 0.8,stroke(edge + 0.024,0.011));
  return vec4(inked(col,edge * 3.0),fillw(edge,0.1));
}`,
});

export const cityLines = defineShape({
  name: 'city-lines',
  about: 'Avenue lights with transformer nodes and a moving trip front.',
  params: { blocks: 5, width: 0.045, wave: 0, outage: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.08;
  vec2 cell = (vec2(q.x,-q.x) + q.y / 0.51 + 1.0) * (0.5 * p_blocks);
  vec2 d = abs(fract(cell + 0.5) - 0.5);
  float road = min(d.x,d.y) - p_width;
  float hub = length(d) - p_width * 2.4;
  float edge = abs(q.x) * 0.51 + abs(q.y) - 0.51;
  float mask = max(edge - 0.009,min(road,hub) / p_blocks);
  float time = p_wave - (q.x * 0.48 + 0.52);
  float live = 1.0 - smoothstep(-0.03,0.04,time) * p_outage;
  vec3 col = mix(c0,c1,step(d.x,d.y));
  col = mix(col,c2,fillw(hub / p_blocks,0.02));
  col *= 0.17 + live * 0.83;
  return vec4(col, max(fillw(mask,0.03),EDGE * live * 0.5 * halo(max(mask,0.0),0.027)));
}`,
});

export const cityTower = defineShape({
  name: 'city-tower',
  about: 'Isometric office tower with a roof parapet and rows of lit windows.',
  params: { height: 1, top: 0.8, count: 5, blocks: 5, rowY: 0, wave: 0, outage: 1, slope: 16, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float index = (uv.x + 1.0) * 0.5 * p_count;
  float x = (floor(index) * 2.0 + 1.0 - p_count) / p_blocks;
  float skyline = max(0.0,1.0 - length(vec2(x,p_rowY * 1.8)));
  float seed = hash21(vec2(floor(index),p_phase * 19.0));
  float high = p_height * (0.055 + skyline * (0.09 + seed * 0.42) + 0.2 * pow(skyline,5.0));
  float w = 0.64 / p_blocks;
  float h = high * 0.5 / w;
  float live = 1.0 - p_outage * clamp((p_wave - 0.48 - x * 0.48 - seed * 0.08) * p_slope,0.0,1.0);
  vec2 q = vec2((fract(index) - 0.5) * 2.0 / p_blocks,
    uv.y * (p_top * 0.5 + 0.4 / p_blocks) + (p_top - high) * 0.5) / w;
  float side = abs(q.x);
  float edge = max(side - 1.0, abs(q.y) - h + (side - 1.0) * 0.51);
  float roof = abs(q.y - h) + (side - 1.0) * 0.51;
  vec3 face = mix(c0,c1,step(q.x,0.0) * 0.88);
  vec3 col = face * (0.26 + 0.47 * live);
  float level = (q.y + h + (1.0 - side) * 0.51) / (2.0 * h);
  vec2 pane = vec2(side * 3.0, level * max(1.0,floor(high * 15.0 + 0.5)));
  vec2 gap = abs(fract(pane) - 0.5) - vec2(0.34,0.29);
  float window = max(max(gap.x,gap.y), abs(level-0.5)-0.47);
  float occupied = step(0.21, hash21(floor(pane) + SEED * 13.0));
  col = mix(col,c2,fillw(window,0.1) * live * occupied);
  vec3 cap = mix(c0,c2,0.82) * (0.32 + live * 0.65);
  cap = mix(cap,c2,stroke(roof + 0.08,0.055) * (0.2 + 0.6 * live));
  col = mix(col,cap,fillw(roof,0.09));
  return vec4(inked(col,edge * 1.3),fillw(edge,0.16));
}`,
});

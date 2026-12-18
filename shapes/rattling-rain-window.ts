import { defineShape } from '../core/index.ts';

// The outer casing stays put. The loose sash, reflections and water all use
// the same pane coordinates, so a knock moves even the smallest pinprick.
export const rainSash = defineShape({
  name: 'rain-sash',
  about: 'Recessed window casing, loose wet sash and a projecting sill.',
  params: { x: 0, y: 0, trim: 0.05 },
  glsl: `float boxEdge(vec2 q, vec2 halfSize) {
  vec2 b = abs(q) - halfSize;
  return length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x, p_y);
  float casing = abs(boxEdge(uv, vec2(0.834, 0.866))) - p_trim * 0.53;
  float sash = abs(boxEdge(q, vec2(0.757, 0.793))) - p_trim * 0.47;
  float sill = boxEdge(uv + vec2(0.0, 0.906), vec2(0.922, p_trim * 0.74)) - 0.009;
  float d = min(min(casing, sash), sill);
  vec3 rgb = mix(c1, c0, step(casing, sash) * 0.4);
  if (sash < casing) {
    rgb = mix(c0, c2, 0.68 * step(0.0, boxEdge(q, vec2(0.757, 0.793))));
  }
  if (sill < min(casing, sash)) rgb = mix(c1, c0, step(-0.902, uv.y));
  return vec4(inked(rgb, 3.8*d), fillw(d, 0.065));
}`,
});

export const rainSheen = defineShape({
  name: 'rain-sheen',
  about: 'A pair of diagonal sky reflections clipped to the moving pane.',
  params: { x: 0, y: 0, glint: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x, p_y);
  float edge = max(abs(q.x) - 0.746, abs(q.y) - 0.78);
  float a = q.x - 0.59*q.y - p_x*1.7;
  float stripe = min(abs(a + 0.635) - p_glint, abs(a + 0.44) - p_glint*0.24);
  float corner = abs(a - 0.876) - p_glint*0.47;
  float d = max(edge, min(stripe, corner));
  float shine = fillw(d, 0.14);
  float wash = fillw(edge, 0.05) * (0.12 + 0.11*(q.y + 0.8));
  if (EDGE < 0.2) return vec4(mix(c1, c0, 0.29), shine);
  return vec4(mix(c1, c0, shine*0.8), wash + shine*0.32);
}`,
});

export const rainTracks = defineShape({
  name: 'rain-tracks',
  about: 'Wavering wet trails with heavy droplet tips that catch the sky.',
  params: { x: 0, y: 0, lanes: 12, radius: 0.023, reach: 0.6, phase: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x, p_y);
  float lane = (q.x + 0.72) * p_lanes / 1.44;
  float id = floor(lane);
  vec2 key = vec2(id + 1.0, p_seed);
  float r = hash21(key);
  float t = fract(p_phase + r);
  float f = hash21(key + 2.81);
  float tail = p_reach * (0.47 + f*0.84);
  float run = t - 0.068*sin(12.56637*t)*sin(3.141593*t);
  float y = 0.84 - (1.68 + tail)*run;
  float h = q.y - y;
  float bend = sin(q.y*9.0 + r*15.0) + 0.34*sin(q.y*25.0 + f*15.0);
  float room = 1.44 / p_lanes;
  float x = (fract(lane) - 0.5 + 0.27*(f-0.5) + 0.075*bend)*room;
  float rad = max(PIXEL*0.7, min(0.264*room, p_radius*(0.75 + 0.5*r)));
  float tip = length(vec2(x, h*0.72)) - rad;
  float width = max(PIXEL*0.48, rad*(0.77 - 0.48*clamp(h/tail, 0.0, 1.0)));
  float line = max(abs(x) - width, max(-h, h-tail));
  float edge = max(abs(q.x)-0.719, abs(q.y)-0.753);
  float d = max(edge, min(tip, line));
  float spec = length(vec2(x + rad*0.28, h - rad*0.36)) - rad*0.44;
  vec3 rgb = mix(c1, c0, smoothstep(-rad, 0.2*rad, -x));
  rgb = mix(rgb, c2, max(fillw(spec, 0.018), 0.56*step(0.0,h)*step(x,0.0)));
  return vec4(rgb, fillw(d, 0.026));
}`,
});

export const rainPearls = defineShape({
  name: 'rain-pearls',
  about: 'Scattered beads of condensation with a sky glint and a darker foot.',
  params: { x: 0, y: 0, seed: 0, radius: 0.023, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x, p_y);
  vec2 grid = (q + 1.0)*vec2(6.0, 5.3);
  vec2 key = floor(grid) + p_seed;
  float n = hash21(key);
  vec2 center = 0.22 + 0.56*vec2(hash21(key + 1.7), hash21(key + 3.2));
  vec2 p = (fract(grid) - center)/vec2(6.0,5.3);
  float life = 0.5 + 0.5*sin(6.283185*(p_phase + n));
  float r = p_radius * (0.35 + 0.94*hash21(key+6.1)) * (0.5+0.5*life);
  float d = max(length(p*vec2(1.0,0.87))-r, max(abs(q.x)-0.712,abs(q.y)-0.746));
  vec3 rgb = mix(c1,c0,step(-0.31*r,p.y));
  rgb = mix(rgb,c2,fillw(length(p+vec2(0.24,-0.27)*r)-r*0.52,0.012));
  return vec4(rgb, fillw(d,0.02));
}`,
});

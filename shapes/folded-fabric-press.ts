import { defineShape } from '../core/define.ts';

export const pressedPleat = defineShape({
  name: 'pressed-pleat',
  about: 'A plump turn of cloth with a tucked opening, double woven border and running stitches.',
  params: { side: 1, phase: 0, slack: 1, border: 0.18, roll: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_side;
  float ripple = 0.10 * sin(6.0*x + p_phase) + 0.045 * sin(12.0*x - p_phase);
  float y = uv.y - p_slack * ripple * (1.0 - x*x);
  float r = p_roll;
  vec2 q = vec2((abs(x) - 0.92 + r) / r, y / 0.79);
  float d = (length(vec2(max(q.x, 0.0), q.y)) - 1.0) * max(r, 0.16);
  float wall = smoothstep(0.92-r, 0.92, abs(x));
  float roll = clamp(0.52 + 0.39*y - 0.26*wall + 0.19*cos(3.7*y), 0.0, 1.0);
  float fold = y - 0.05 + 0.17 * sin(4.0*x + p_phase) * p_slack;
  float lip = abs(fold) - (0.035 + 0.19 * smoothstep(0.34, 0.86, x));
  float slit = max(lip, max(0.30 - x, x - 0.85 + 0.32*fold*fold));
  float seam = abs(x + 0.04*y*y - 0.02 * p_slack * sin(4.0*y + p_phase)) - (0.90 - p_border);
  float bands = max(fillw(abs(seam) - 0.042, 0.12), fillw(abs(seam + 0.083) - 0.012, 0.04));
  vec3 cloth = mix(c1, c0, roll);
  cloth = mix(cloth, c2, bands*0.87);
  float thread = abs(fract((x + 0.02*y) * 17.0) - 0.5) - 0.29;
  float stitches = fillw(max(abs(y+0.44) - 0.041, thread*0.25), 0.09);
  cloth = mix(cloth, c2, 0.72*stitches);
  cloth = mix(cloth, c2, 0.26 * fillw(abs(y - 0.43 + wall*0.3) - 0.075, 0.16));
  cloth *= (0.72 + 0.28*roll) * (1.0 - 0.34 * smoothstep(0.52, 0.8, abs(y)));
  cloth = mix(cloth, 0.34*c1, fillw(slit, 0.13));
  return vec4(inked(cloth, d*2.6), fillw(d, 0.21));
}`,
});

export const pressingBoard = defineShape({
  name: 'pressing-board',
  about: 'A rigid board seen over its front edge, with a bevel and grain bending around an oval knot.',
  params: { knot: 0.33, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float depth = clamp((uv.y + 0.15) / 0.97, 0.0, 1.0);
  float x = (uv.x - 0.065 * depth) / (1.0 - 0.092*depth);
  vec2 q = abs(vec2(x, uv.y*0.18)) - vec2(0.895, 0.122);
  float d = length(max(q, vec2(0.0))) + min(0.0, max(q.x,q.y)) - 0.026;
  vec2 v = vec2((x - p_knot)*6.0, (uv.y - 0.34)*3.9);
  float ring = length(v);
  float grainY = uv.y + 0.075*sin(4.0*x + p_grain) + 0.24*v.y*exp(-0.55*ring*ring);
  float grain = sin(15.0*grainY + 0.9*sin(8.0*x + grainY*5.0));
  vec3 top = mix(c0, c2, 0.19 + 0.12*depth);
  top *= 1.0 - 0.26*smoothstep(0.36, 0.94, grain);
  top = mix(top, 0.43*c0, 0.94*max(fillw(ring-0.47, 0.3), fillw(abs(ring-1.04)-0.17, 0.3)));
  vec3 edge = mix(c1, c0, 0.54 + 0.19*uv.y + 0.06*grain);
  edge *= 0.74 + 0.13*uv.y - 0.18*smoothstep(0.84, 0.90, abs(x));
  vec3 plank = mix(edge, top, smoothstep(-0.17, -0.13, uv.y));
  plank = mix(plank, c2, 0.75 * fillw(abs(uv.y + 0.15) - 0.05, 0.08));
  return vec4(inked(plank, d*2.5), fillw(d, 0.2));
}`,
});

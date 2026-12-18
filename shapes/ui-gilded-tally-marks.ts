import { defineShape } from '../core/define.ts';

export const gildedStroke = defineShape({
  name: 'gilded-stroke',
  about: 'A split brush tip with a travelling front of polished metal.',
  params: { dx: 0, dy: 0.7, pen: 0.09, sweep: 0, shine: 1, bend: 0.01 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 tip = vec2(p_dx, p_dy);
  float span = length(tip);
  vec2 axis = tip / span;
  float y = dot(uv, axis);
  float t = clamp(y / span, -1.0, 1.0);
  float x = dot(uv, vec2(axis.y, -axis.x)) - p_bend * (1.0 - t*t);
  float nib = max(0.54 * PIXEL, p_pen * (0.99 - 0.22*t*t + 0.09*sin(8.0*t + SEED*6.0)));
  float d = max(abs(x) - nib, abs(y - x*0.46) - span);
  float bevel = x / nib;
  float wave = (t*0.5 + 0.5) - p_sweep;
  float gold = 1.0 - smoothstep(-0.045, 0.045, wave);
  float glint = 1.0 - smoothstep(0.0, 0.115, abs(wave));
  float bright = 1.0 - smoothstep(0.0, 0.33, abs(bevel + 0.43));
  vec3 base = mix(c0, c1, gold);
  vec3 body = mix(base * (0.63 + 0.37*smoothstep(-0.9, -0.45, -bevel)), c2, min(1.0, bright*0.58 + glint));
  float coverage = fillw(d, nib);
  float light = EDGE * halo(max(d, 0.0), 1.75*nib) * (0.45 + 0.48*glint);
  return vec4(mix(base, inked(body, d*2.9), coverage)*p_shine, max(coverage, light));
}`,
});

export const tallyPaper = defineShape({
  name: 'tally-paper',
  about: 'A torn score slip with a folded corner and ruled lines.',
  params: { ruling: 0.2, shade: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.025*uv.y, -0.025*uv.x);
  float tear = abs(fract(q.y*8.0)-0.5)*0.058;
  float edge = max(abs(q.x) - 0.91 + tear, abs(q.y) - 0.87);
  float cut = q.x + q.y - 1.53;
  float d = max(edge, cut*0.707);
  float rule = stroke(abs(fract(q.y*3.3+0.5)-0.5)/3.3, 0.013);
  float margin = stroke(abs(q.x + 0.67), 0.018);
  float binding = 1.0 - smoothstep(-0.72, -0.71, q.x);
  float foot = 1.0 - smoothstep(-0.79, -0.78, q.y);
  vec3 sheet = mix(c0, c1, 0.05 + 0.09*(1.0-q.y)) * p_shade;
  sheet = mix(sheet, c0, max(foot, 0.42*smoothstep(0.48, 0.83, abs(q.y))));
  sheet = mix(sheet, c1, p_ruling*rule*0.38);
  sheet = mix(sheet, c2, max(binding, p_ruling*margin*0.85));
  float flap = fill(max(0.66-q.x, 0.62-q.y));
  sheet = mix(sheet, mix(c0, c1, 0.52), flap);
  return vec4(inked(sheet, d), fillw(d, 0.18));
}`,
});

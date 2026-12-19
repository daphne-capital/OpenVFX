import { defineShape } from '../core/define.ts';

export const exhibition = defineShape({
  name: 'gallery-woodcut',
  about: 'A nail and wire, mitred moulding and a small woodcut of pines across water.',
  params: { pass: 0, rail: 0.1, span: 0.5, moon: 0.3, tree: -0.4, shift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.09);
  vec2 box = vec2(p_span, 0.66);
  if (p_pass < 0.5) {
    vec2 a = vec2(abs(uv.x), 0.86 - uv.y);
    vec2 b = vec2(0.73 * p_span, 0.32);
    float wire = length(a - b * clamp(dot(a,b) / dot(b,b), 0.0, 1.0)) - max(0.036, PIXEL * 0.58);
    float stud = length(a) - 0.072;
    float d = min(wire, stud);
    vec3 brass = mix(c1, c2, fillw(length(a - vec2(0.01,-0.017))-0.035,0.07));
    return vec4(inked(mix(c0, brass, fillw(stud,0.12)), d*3.0), fillw(d,0.18));
  }
  vec2 edge = box - abs(q);
  float rim = min(edge.x, edge.y);
  if (p_pass < 1.5) {
    float d = max(-rim, rim - p_rail - 0.019);
    float bevel = rim / p_rail;
    float side = edge.x < edge.y ? -sign(q.x) : sign(q.y);
    vec3 wood = mix(c1, c0, 0.62 + side * 0.26);
    wood = mix(wood, c2, fillw(abs(bevel-0.25)*p_rail-0.014,0.09));
    wood = mix(wood, c1, fillw(abs(bevel-0.73)*p_rail-0.013,0.1));
    wood = mix(wood, c2, fillw(rim * -1.0 + p_rail*0.87,0.1));
    wood = mix(wood, c1, fillw(abs(edge.x-edge.y)-0.012,0.1));
    return vec4(inked(wood, d*2.5), fillw(d,0.25));
  }
  vec2 p = q / (box - p_rail);
  vec3 sky = mix(c0, c1, 0.25 + 0.6*smoothstep(0.0,1.0,p.y));
  vec2 lunar = (p-vec2(p_moon,0.43))*(box-p_rail);
  float radius = min(0.145, (p_span-p_rail)*0.52);
  float disc = length(lunar) - radius;
  if (p_moon < 0.0) {
    disc = max(disc, radius*0.89 - length(lunar-vec2(0.083,0.046)));
  }
  vec3 col = mix(sky, c2, fillw(disc,0.14));
  float ridge = 0.03 + 0.21*sin(3.8*p.x+p_shift) + 0.065*sin(9.0*p.x+p_shift);
  col = mix(col, mix(c0,c1,0.68), fillw((p.y-ridge)*0.45,0.18));
  float lake = fillw((p.y+0.28)*0.45,0.15);
  col = mix(col, mix(c0,c2,0.28), lake);
  float glint = abs(p.x-p_moon+0.12*sin(25.0*p.y)) - 0.24*(1.0+p.y);
  col = mix(col,c2,lake*fillw(glint*0.4,0.1)*smoothstep(0.1,0.8,sin(26.0*p.y)));
  float x = abs(p.x-p_tree);
  float pine = max(x - 0.49*(0.70-p.y), 0.08-p.y);
  pine = min(pine, max(x - 0.67*(0.33-p.y), -0.20-p.y));
  pine = min(pine, max(x - 0.85*(0.04-p.y), -0.48-p.y));
  pine = min(pine, max(x-0.055, p.y+0.38));
  float bank = p.y+0.61+0.14*sin(2.9*p.x+p_shift);
  col = mix(col, c1*0.48, fillw(min(pine,bank)*0.4,0.13));
  return vec4(inked(col, (p_rail-rim)*2.0), fillw(p_rail-rim,0.2));
}`,
});

export const strainedWire = defineShape({
  name: 'gallery-wire-creak',
  about: 'A pair of broken, tapering vibration strokes at a strained picture hook.',
  params: { spread: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float t = clamp((q.y+0.15)/0.94,0.0,1.0);
  float notch = 0.17 * max(0.0, 1.0-abs(t-0.52)*5.0);
  float line = abs(q.x - (0.26+p_spread+0.38*t-notch)) - (0.14-0.065*t);
  float d = max(line, abs(q.y-0.32)-0.47);
  return vec4(inked(mix(c0,c1,t),d*3.0),fillw(d,0.18));
}`,
});

import { defineShape } from '../core/define.ts';

export const outcrop = defineShape({
  name: 'flood-outcrop',
  about: 'A slab with a chipped rim, a light upper plane and a split face.',
  params: { chip: 0, grain: 1, natural: 1, flip: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y * p_flip);
    float tilt = 0.14 * sin(p_chip);
    q.y += tilt * q.x;
    float grain = vnoise(q * 8.0 + p_chip) - 0.5;
    float cut = abs(q.x + 0.12 * q.y) + 0.53 * abs(q.y - 0.08) - 1.04;
    float d = max(max(abs(q.x) - 0.88, abs(q.y) - 0.76), cut);
    d += (0.035 * grain + 0.04 * sin(8.0*q.x + p_chip) * cos(3.0*q.y)) * p_grain;
    float edge = q.y - 0.31 + 0.24 * abs(q.x + 0.25) + 0.08 * sin(p_chip + 4.5*q.x) + 0.05*grain;
    float seam = q.x - 0.26*sin(p_chip) + 0.28 * abs(q.y + 0.14) + 0.09 * grain;
    float plane = 0.32 + 0.23 * step(0.0, seam) - 0.21*step(0.56, q.x - 0.27*q.y);
    plane += 0.09 * p_grain * grain - 0.19 * (1.0-smoothstep(0.0,0.05,abs(seam)));
    vec3 stone = mix(c1, c0, clamp(plane,0.0,1.0));
    stone = mix(stone, mix(c0,c2,0.51 + 0.22*grain), smoothstep(-0.015,0.015,edge));
    stone = mix(stone, c2, 0.48 * (1.0-smoothstep(0.0,0.055,abs(edge))));
    float grey = (stone.r + stone.g + stone.b) / 3.0;
    stone = mix(stone * (0.49 + 0.27 * step(0.0,edge)), mix(vec3(grey),stone,0.18) * (0.63 + 0.28 * step(0.0,edge)), p_natural);
    return vec4(inked(stone,d), fillw(d,0.35));
  }`,
});

// Gold and the warm warning role give the unstyled syrup its hue. The three
// ordinary paint slots take over together when the game supplies a palette.
const syrup = `vec3 syrup(float lightness, float gloss) {
  vec3 body = mix(c0, mix(c0,c1,0.39)*0.54, p_natural);
  vec3 shade = mix(c1, mix(c0,c1,0.53)*0.20, p_natural);
  vec3 shine = mix(c2, mix(c0,c2,0.33), p_natural);
  return mix(mix(shade,body,clamp(lightness,0.0,1.0)),shine,clamp(gloss*p_shine,0.0,1.0));
}`;

export const chocolateChute = defineShape({
  name: 'chocolate-chute',
  about: 'A widening sheet of viscous liquid rolls across two shelves in rounded folds.',
  params: { seed: 1, flip: 1, tilt: 0, front: 1, drain: 0, flow: 0, spread: 1, folds: 5, shine: 1, natural: 1 },
  glsl: `${syrup}
  vec4 shape(vec2 uv) {
    float t = (0.82 - uv.y * p_flip) / 1.56;
    float fall = clamp(t,0.0,1.0);
    float ledge = smoothstep(0.23,0.39,t) - smoothstep(0.54,0.69,t);
    float arc = 0.04 * sin(7.0*t+p_seed) - 0.115*ledge + p_tilt*fall;
    float stream = t*9.0 - p_flow;
    float radius = (0.31 + 0.28*fall + 0.04*ledge + 0.026*sin(stream*1.8+p_seed))*p_spread;
    float x = (uv.x - arc) / radius;
    float eddy = 1.18*sin(4.7*x + p_seed + stream*0.67) + 0.46*sin(8.6*x - stream*0.87);
    float lane = x*p_folds*3.14 + eddy + 0.83*sin(9.0*t+3.0*x-p_flow*0.57+p_seed) + 0.52*sin(stream+5.0*x);
    float rib = cos(lane);
    float roll = sin(stream*1.65 + x*2.0 + rib*0.48 + 0.72*eddy);
    float lip = min(abs(t-0.31+0.037*x), abs(t-0.625-0.058*x));
    float bend = 1.0 - smoothstep(0.0,0.095,lip);
    float ends = max(p_drain-t+0.052*x*x, t-p_front+0.052*x*x-0.031*rib-0.023*roll);
    float side = abs(uv.x-arc)-radius + 0.014*roll;
    float d = length(max(vec2(side,ends*1.56)+0.072,vec2(0.0))) + min(max(side,ends*1.56)+0.072,0.0)-0.072;
    float sheen = smoothstep(0.78,1.0,sin(lane+0.85)) * smoothstep(-0.18,0.95,roll);
    float ridge = 1.0-smoothstep(0.002,0.027,lip+0.008*rib);
    float gloss = 0.69*sheen + 0.54*ridge*smoothstep(-0.6,0.9,rib) + 0.52*(1.0-smoothstep(0.0,0.022,abs(d+0.041)));
    vec3 paint = syrup(0.55+0.29*rib+0.19*roll+0.34*bend-0.26*abs(x),gloss);
    return vec4(inked(paint, d*2.3),fillw(d,0.12));
  }`,
});

export const floodPool = defineShape({
  name: 'chocolate-runout',
  about: 'A low spreading pool with a folded edge and reflected arcs at the impact.',
  params: { flip: 1, flow: 0, seed: 0, shine: 1, natural: 1 },
  glsl: `${syrup}
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y*p_flip);
    float a = atan(q.y,q.x);
    float r = length(q);
    float d = r - 0.84 + 0.058*sin(7.0*a+p_seed+0.23*p_flow) + 0.046*cos(4.0*a-p_flow*0.4);
    float tide = sin(r*17.0-p_flow*1.6 + 0.61*sin(3.0*a));
    float edge = 1.0-smoothstep(0.01,0.086,abs(d+0.15));
    float gloss = (0.58*edge + 0.49*smoothstep(0.76,1.0,tide)) * smoothstep(-0.75,0.82,sin(5.0*a+p_seed));
    vec3 paint = syrup(0.51+0.23*tide-0.28*q.y+0.27*edge,gloss);
    return vec4(inked(paint,d),fillw(d,0.31));
  }`,
});

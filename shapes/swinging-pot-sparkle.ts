import { defineShape } from '../core/define.ts';

export const slingJar = defineShape({
  name: 'sling-jar', about: 'Round glazed jar with a rolled mouth, a foot and a painted chevron band.',
  params: { depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float x = abs(q.x);
    float bowl = max(length(vec2(q.x, (q.y+0.16)*1.14))-0.84, q.y-0.31);
    float neck = max(x-0.60, abs(q.y-0.34)-0.16);
    float lip = length(vec2(q.x, (q.y-0.49)*2.72))-0.73;
    float foot = length(vec2(max(x-0.38,0.0),q.y+0.83))-0.083;
    float d = min(min(bowl,neck),min(foot,lip));
    float band = q.y-0.14*q.x*q.x;
    float lightSide = smoothstep(-0.82,0.24,-q.x+0.21*q.y);
    vec3 clay = mix(c1*0.48,c0,0.18+0.78*lightSide);
    clay *= 0.73+0.27*smoothstep(-0.8,-0.26,q.y);
    float zig = abs(fract(3.25*q.x+0.5)-0.5)*0.22;
    float trim = max(fillw(abs(band+0.14+zig)-0.029,0.04),fillw(abs(abs(band+0.19)-0.122)-0.021,0.03));
    clay = mix(clay,c2,trim);
    float shine = length((q-vec2(-0.48,0.10))*vec2(1.0,0.52))-0.074;
    clay = mix(clay,c2,0.69*fillw(shine,0.1));
    clay = mix(clay,mix(c1,c0,0.36),fillw(foot,0.1));
    vec3 rim = mix(c1*0.5,c0,0.54+0.46*lightSide);
    rim = mix(rim,c2,fillw(abs(lip+0.064)-0.036,0.05));
    return vec4(inked(mix(clay,rim,fillw(lip,0.1)),d),fillw(d,0.22));
  }`,
});

export const slingWater = defineShape({
  name: 'sling-water', about: 'An oval of sloshing water with moving bands of reflected light.',
  params: { tilt: 0, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.2;
    q.y += p_tilt*q.x + 0.09*sin(5.0*q.x+p_sweep);
    float d = length(q)-0.91;
    float streak = abs(q.y+0.17*sin(q.x*5.0+p_sweep)+0.20*cos(p_sweep));
    vec3 rgb = mix(c1,c0,smoothstep(-0.77,0.47,q.y));
    float wave = max(fillw(streak-0.105,0.14),fillw(abs(d+0.125)-0.055,0.08));
    rgb = mix(rgb,c2,wave*(0.68+0.29*sin(p_sweep+3.0*q.x)));
    return vec4(rgb,fillw(d,0.15));
  }`,
});

export const waterTwinkle = defineShape({
  name: 'water-twinkle', about: 'A four-point reflection with a pin of white at the crossing.',
  params: { waist: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv)*vec2(1.22,1.0);
    float d = min(q.x,q.y) - p_waist*pow(max(0.0,1.0-max(q.x,q.y)),2.0)*2.0;
    d = max(d,max(q.x,q.y)-0.92);
    float a = fillw(d,0.09);
    float r = length(q);
    vec3 rgb = mix(c1,c0,1.0-smoothstep(0.18,0.68,r));
    return vec4(rgb,max(a,0.48*EDGE*halo(r,0.48)));
  }`,
});

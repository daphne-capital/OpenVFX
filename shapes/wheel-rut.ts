import { defineShape } from '../core/index.ts';

// Each pass uses the same axle and rolling front. The rubber pattern stays
// in ground coordinates while the meniscus moves away from the wheel.
export const wheelRut = defineShape({
  name: 'wheel-rut',
  about: 'A pair of staggered chevron tire marks with scalloped water and spreading side ripples.',
  params: { pass: 0, gauge: 0.29, tyre: 0.11, count: 11, water: 0.09, bend: 0.09, travel: 0.44, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y - p_bend * (0.45 - x*x*1.7);
    float lane = sign(y);
    float q = abs(y) - p_gauge;
    float r = abs(q);
    float run = (x + 0.84) / 1.68;
    float t = mix(U - p_travel * run, U - 0.08, p_calm);
    float end = (1.0 - smoothstep(0.53, 0.94, U + (1.0-run)*0.19)) * mix(1.0,smoothstep(0.07,0.22,U),p_calm);
    float seed = PLAY*13.0 + lane*3.2;
    float fleck = vnoise(vec2(x*53.0 + seed, y*49.0));
    float swell = vnoise(vec2(x*9.0 + seed, y*11.0));
    float reach = max(max(abs(x)-0.84, -t*2.6) + 2.4*r*r + (fleck-0.5)*0.045, 0.085-end);
    if (p_pass < 0.5) {
      float bank = (p_tyre + p_water*(0.34 + 1.1*swell)) * end;
      float edge = r - bank + (fleck-0.5)*0.034;
      float pool = max(edge, reach + r*r*1.6 + (swell-0.5)*0.13);
      float gleam = fillw(abs(edge+0.018)-0.007, 0.02) * smoothstep(0.36,0.65,swell);
      vec3 base = mix(c1,c0,0.25 + 0.62*swell);
      return vec4(mix(base,c2,gleam), fillw(pool,0.09));
    }
    if (p_pass < 1.5) {
      float side = r / p_tyre;
      float phase = run * p_count + lane * 0.21 + side * 0.46;
      float pitch = 1.68 / p_count;
      float bar = (abs(fract(phase)-0.5)-0.29*end)*pitch;
      float tread = max(bar, max(0.055-side, side-end)*p_tyre);
      float lug = max((abs(fract(phase-0.28)-0.5)-0.22*end)*pitch, (abs(side-1.09*end)-0.13*end)*p_tyre);
      float mud = max(reach,min(tread,lug) + (fleck-0.5)*0.013);
      vec3 earth = mix(c0,c1,0.085 + 0.22*fleck)*(0.42+0.31*swell);
      earth = mix(earth,c2,fillw(abs(bar+0.012)-0.006,0.018)*0.25);
      return vec4(earth,fillw(mud,0.042));
    }
    float cell = x*3.6 + seed;
    float id = floor(cell);
    float h = hash21(vec2(id,lane+PLAY));
    float cx = (id + 0.5 - seed) / 3.6;
    float age = U - p_travel*(cx+0.84)/1.68 - 0.06*h;
    float life = clamp(age/0.39,0.0,1.0);
    float growth = 1.0 - (1.0-life)*(1.0-life);
    float radius = (0.034 + 0.085*mix(growth,0.65,p_calm))*(0.73 + 0.27*h);
    vec2 local = vec2(x-cx, q - p_tyre - p_water*(0.42+h));
    float arc = abs(length(local)-radius) - 0.022*(1.0-life);
    float droplet = length(local-vec2(0.064,0.106+0.07*h)) - 0.028*(1.0-life);
    float d = min(max(arc, -local.y-0.018),droplet);
    d = max(d,max(abs(cx)-0.83,max(-age,age-0.38)));
    return vec4(mix(c0,c1,smoothstep(-0.06,0.07,local.x)),fillw(d,0.024));
  }`,
});

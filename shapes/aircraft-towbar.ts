import { defineShape } from '../core/define.ts';

export const towTube = defineShape({
  name: 'tow-tube',
  about: 'Cylindrical towbar with reflective diagonal bands and steel ends.',
  params: { bands: 4, shine: 0, aspect: 10 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x) * 1.25;
    float y = uv.y * 2.5;
    float end = smoothstep(0.66, 0.67, x);
    float stripe = fract((uv.x * 1.25 + 0.48 + y * 0.36 / p_aspect) * p_bands / 0.96);
    float paint = step(0.48, stripe) * (1.0 - step(0.48, x));
    vec3 metal = mix(mix(c0,c1,paint), c2, end);
    metal = mix(metal,c1,step(0.85,x));
    metal *= 0.56 + 0.44 * smoothstep(-0.69, 0.18, y);
    metal = mix(metal, c2, 0.58 * (1.0-smoothstep(0.04,0.18,abs(y-0.32))));
    metal = mix(metal,c2,0.72 * (1.0-smoothstep(0.01,0.14,abs(x-p_shine))));
    float lip = step(0.51, x) * (1.0-step(0.65,x));
    float d = max(abs(y) - (0.64 + 0.22 * lip - 0.14 * end), (x-0.98)*p_aspect);
    return vec4(inked(metal,d),fillw(d,0.24));
  }`,
});

export const towGear = defineShape({
  name: 'tow-gear',
  about: 'A pair of grooved nose wheels with a transverse axle, steering head and fork.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x,abs(uv.y));
    vec2 tread = abs(q-vec2(-0.19,0.57))-vec2(0.47,0.14);
    float rubber = length(max(tread,0.0))+min(max(tread.x,tread.y),0.0)-0.14;
    float axle = max(abs(q.x+0.19)-0.13,q.y-0.55);
    float fork = max(abs(q.x-0.24)-0.5, abs(q.y-0.19+q.x*0.15)-0.086);
    float hub = length(q-vec2(-0.19,0.0))-0.28;
    float d = min(min(rubber,axle),min(fork,hub));
    vec3 col = mix(c0,c2,step(0.11,abs(q.x+0.19)));
    if (rubber < min(fork,axle)) {
      float ridge = abs(q.y-0.57);
      float sheen = 1.0-smoothstep(0.21,0.58,abs(q.x+0.27));
      col = c1*(0.4+0.55*sheen);
      col *= 1.0-0.52*step(0.075,ridge)*(1.0-step(0.116,ridge));
      col = mix(col,c2,0.52*step(0.18,q.y-0.57)*sheen);
    }
    col = mix(col,c1,1.0-smoothstep(-0.11,-0.09,hub));
    return vec4(inked(col,d),fillw(d,0.23));
  }`,
});

export const tugPlate = defineShape({
  name: 'tug-plate',
  about: 'Chamfered tug bumper with hazard chevrons and a recessed draw eye.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x,abs(uv.y));
    float plate = max(max(abs(q.x-0.23)-0.53,q.y-0.89),abs(q.x-0.23)+q.y-1.24);
    float tongue = max(abs(q.x+0.35)-0.49,q.y-0.25);
    float d = min(plate,tongue);
    float stripe = step(0.51,fract((q.y-0.54*q.x)*2.5));
    vec3 col = mix(c0,c1,stripe);
    if (q.x > 0.48 || q.x < -0.18 || q.y > 0.77) col = c1 * 0.64;
    if (q.x > 0.50 && q.x < 0.61) col = c2;
    if (tongue < 0.0) col = mix(c2,c1,step(0.16,q.y));
    return vec4(inked(col,d),fillw(d,0.23));
  }`,
});

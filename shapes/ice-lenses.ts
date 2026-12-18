import { defineShape } from '../core/define.ts';

// A band of light seen through the curved front surface folds back at the rim.
// Small changes to the surface normal at the cleavage planes split its image.
export const iceLens = defineShape({
  name: 'ice-lens',
  about: 'A round ice lens with cleaved interior planes and a bent reflection.',
  params: { sweep: 0, turn: 0, rim: 0.1, bend: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.91;
    float r = length(q);
    float z = sqrt(max(0.0, 1.0 - dot(q,q)));
    vec2 v = rot2(p_turn) * q;
    vec2 n = v / (0.54 + z);
    float a = n.y + 0.56 * n.x - 0.07;
    float b = n.x - 0.34 * n.y + 0.16;
    float c = n.y - 0.84 * n.x + 0.27;
    float cut = step(0.0,a) - step(0.0,b) * 0.64 + step(0.0,c) * 0.42;
    float light = dot(q,vec2(0.47,0.88));
    float lens = light * (1.0 - 1.42 * p_bend * z) + cut * 0.14 + p_sweep;
    float band = 1.0 - smoothstep(0.045,0.16,abs(lens - 0.16));
    float shade = clamp(0.21 + 0.33 * z - 0.42 * light + 0.36 * cut,0.0,1.0);
    if (EDGE < 0.2) {
      shade = floor(shade * 4.0 + 0.5) * 0.25;
      band = step(0.5,band);
    }
    vec3 body = mix(c1,c0,shade) * (0.54 + 0.46 * shade);
    body = mix(body,c2,0.68 * band);
    float caustic = abs(length(q - vec2(-0.18,0.19)) - 1.03);
    body = mix(body,c2,0.82 * fillw(caustic - 0.05,0.10) * smoothstep(0.24,0.62,-q.y));
    float seam = min(abs(a),min(abs(b),abs(c)));
    body = mix(body,c2,0.44 * fillw(seam - 0.009,0.035) * smoothstep(0.18,0.75,r));
    float edge = smoothstep(1.0 - p_rim,1.0 - p_rim * 0.26,r);
    body = mix(body,mix(c0,c2,clamp(0.52 - light,0.0,1.0)),edge);
    float d = length(uv) - 0.91;
    return vec4(inked(body,d),fillw(d,0.22));
  }`,
});

export const iceFocus = defineShape({
  name: 'ice-focus',
  about: 'Split shafts widening beyond the focal point on the far side of a sphere.',
  params: { fan: 0.2, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.0;
    float t = (q.x - 0.52) / p_reach;
    float spread = 0.049 + abs(t - 0.26) * p_fan * 1.42;
    float side = q.y + 0.05;
    float outer = abs(side) - spread;
    float tip = max(-t,t - 1.0);
    float prism = max(outer,tip);
    float split = abs(side) - (0.4 + 0.6 * smoothstep(0.67,1.0,t)) * spread;
    float mask = fillw(max(prism,min(-split,t-0.32)),0.06);
    vec3 ray = mix(c0,c1,smoothstep(-0.04,0.04,side));
    ray = mix(ray,c2,1.0 - smoothstep(0.0,0.2,abs(t-0.26)));
    float strength = EDGE < 0.2 ? 1.0 : 0.88 * (1.0-smoothstep(0.28,1.0,t));
    return vec4(ray,mask * strength);
  }`,
});

export const iceGleam = defineShape({
  name: 'ice-gleam',
  about: 'A curved reflection and four-point glint on the incoming side of the ice.',
  params: { flash: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.32;
    float arc = max(abs(length(q)-0.76) - 0.054,abs(q.x + 0.38) - 0.22);
    float reflection = fillw(max(arc,0.28-q.y),0.12);
    vec2 v = abs(q - vec2(-0.63,0.57));
    float star = sqrt(v.x) + sqrt(v.y) - sqrt(p_flash);
    float glint = fillw(star,0.09);
    return vec4(mix(c0,c1,glint),max(reflection,glint));
  }`,
});

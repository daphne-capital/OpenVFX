import { defineShape } from '../core/index.ts';

export const dewLeaf = defineShape({
  name: 'dew-leaf',
  about: 'A curved blade with a folded midrib and finer veins that arch out to the edge.',
  params: { breadth: 0.37, slope: 0.28, sun: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.94;
  float y = uv.y - p_slope * uv.x - 0.08 + 0.14 * uv.x * uv.x;
  float h = p_breadth * max(0.0, 1.0 - x*x);
  float d = max(abs(y) - h, abs(uv.x) - 0.94);
  float v = y / max(h, 0.01);
  float branch = abs(fract((x - 0.76 * abs(y) - 0.16 * v*v) * 4.1) - 0.5);
  float veins = (1.0 - smoothstep(0.008, 0.048, branch)) * (1.0 - smoothstep(0.35, 1.0, abs(v)));
  float ridge = fillw(abs(y) - 0.011 * (1.0 - 0.75*x), 0.04);
  float beam = 1.0 - smoothstep(0.0, 0.45, abs(uv.x + 0.37*y - p_sun));
  vec3 leaf = mix(c1*0.67, c0, 0.23 + 0.34*smoothstep(-0.01, 0.01, y) + 0.14*abs(v) + 0.19*veins);
  leaf = mix(leaf, c2, min(1.0, 0.09 + 0.54*ridge + 0.39*beam + 0.28*smoothstep(0.74, 1.0, v)));
  return vec4(inked(leaf, d), fillw(d, 0.18));
}`,
});

export const dewBead = defineShape({
  name: 'dew-bead',
  about: 'A domed water lens with a reversed horizon, a pool of focused light and a double reflection.',
  params: { gleam: 0.5, tilt: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.22, 1.34);
  q.x += p_tilt * q.y + 0.08*q.x*q.y;
  float r = length(q);
  float d = r - 1.0;
  float shadow = length((uv - vec2(0.09, -0.18)) * vec2(1.18, 1.32)) - 0.94;
  float rim = smoothstep(0.74, 0.97, r);
  float horizon = smoothstep(-0.14, 0.13, -q.y + 0.25*q.x*q.x - 0.14*q.x);
  float pool = 1.0 - smoothstep(0.04, 0.46, length((q - vec2(0.22, -0.55)) * vec2(0.85, 1.55)));
  float edge = smoothstep(0.61, 0.82, r) * (1.0 - smoothstep(0.86, 1.0, r));
  vec3 tint = mix(c1*0.56, c0, 0.05 + 0.68*horizon + 0.21*rim);
  tint = mix(tint, c2, (0.68 + 0.32*p_gleam) * max(pool, edge * max(0.0, -q.y + 0.36*q.x)));
  vec2 g = q - vec2(-0.34 + 0.12*p_gleam, 0.45);
  float fleck = length(vec2(g.x - 0.45*g.y, 1.55*g.y)) - 0.19 - 0.08*p_gleam;
  float dot2 = length(q - vec2(0.12, 0.57)) - 0.075;
  tint = mix(tint, c2, fillw(min(fleck, dot2), 0.17));
  float body = fillw(d, 0.46);
  return vec4(mix(c1*0.48, inked(tint, d), body), max(body, fillw(shadow, 0.4) * (EDGE > 0.2 ? 0.55 : 1.0)));
}`,
});

export const dewStar = defineShape({
  name: 'dew-star',
  about: 'Four tapering glint rays with a hot centre and a warm penumbra.',
  params: { width: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv) * vec2(1.3, 1.0);
  float l = max(a.x, a.y);
  float d = max(l - 0.94, min(a.x, a.y) - p_width*pow(max(0.0, 1.0 - l), 3.0));
  float crossLight = fillw(d, 0.13);
  float aura = halo(length(uv), 0.62);
  float cover = EDGE > 0.2 ? max(crossLight, 0.48*aura) : crossLight;
  return vec4(mix(c0, c1, crossLight*(1.0 - smoothstep(0.15, 0.72, l))), cover);
}`,
});

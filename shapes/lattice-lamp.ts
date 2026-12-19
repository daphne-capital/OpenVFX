import { defineShape } from '../core/define.ts';

export const lampShaft = defineShape({
  name: 'lattice-lamp-shaft',
  about: 'Diverging slivers of light between the ribs of a hanging shade.',
  params: { aim: 0, radius: .7, shade: .24, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.25;
  float t = clamp((.49 - q.y) / .92, 0., 1.);
  float halfSpan = mix(p_shade * .68, p_radius * .87, t);
  float x = (q.x - t * p_aim) / halfSpan;
  float edge = max((abs(x) - 1.) * halfSpan, max(q.y - .5, -.43 - q.y));
  float ray = cos(15.7 * x + .5) * .5 + .5;
  float strength = (1. - .64 * t) * (1. - .55 * abs(x));
  vec3 col = mix(c1 * .5, c0, .36 + .64 * strength);
  col = mix(col, c2, .42 * (1. - t) * ray);
  float a = fillw(edge, .34) * (.24 + .54 * ray) * strength;
  if (EDGE < .2) {
    a = fillw(edge, .2);
    float stripe = step(.57 + .26 * t, ray);
    col = mix(c0 * .56, c0, .3 + .48 * stripe + .22 * (1. - t));
    col = mix(col, c2, .32 * step(t, .36) * stripe);
  }
  return vec4(col * p_power, a);
}`,
});

export const lampFootprint = defineShape({
  name: 'lattice-lamp-footprint',
  about: 'An oval falloff with a hot centre and a dim rim on the receiving surface.',
  params: { power: 1, aim: 0, radius: .79, depth: .43, tinted: 0 },
  glsl: `vec4 shape(vec2 v) {
  vec2 uv = (v * 1.25 - vec2(p_aim, -.43)) / vec2(p_radius, p_depth);
  float r = length(uv);
  float h = length(uv - vec2(0., .19));
  float light = 1. - smoothstep(.16, 1., r);
  float hot = 1. - smoothstep(0., .79, h);
  if (EDGE < .2) {
    light = .48 * step(r, .85) + .52 * step(r, .68);
    hot = .75 * step(h, .46);
  }
  vec3 col = mix(c1 * .4, c0, .32 + .68 * light);
  col = mix(col, c2, .59 * hot);
  // A custom palette gives the pool its own rim, middle band and reflected centre.
  if (p_tinted > .5) {
    float rim = EDGE < .2 ? step(.63, r) : smoothstep(.43, .74, r);
    float centre = EDGE < .2 ? step(h, .43) : 1. - smoothstep(.22, .54, h);
    col = mix(mix(c0, c1, rim), c2, centre);
  }
  float a = EDGE < .2 ? fillw(r - .94, .25) : 1. - smoothstep(.55, .99, r);
  return vec4(col * p_power, a);
}`,
});

export const lampGrille = defineShape({
  name: 'lattice-lamp-grille',
  about: 'Two crossing sets of bars project into perspective, blurring towards the far rim.',
  params: { count: 4, bar: .12, shift: 0, skew: 0, aim: 0, radius: .79, depth: .43 },
  glsl: `vec4 shape(vec2 v) {
  vec2 uv = (v * 1.25 - vec2(p_aim, -.43)) / vec2(p_radius, p_depth);
  float r = length(uv);
  float inv = 1. / max(.4, 1. - .21 * uv.y);
  vec2 plane = vec2(uv.x + p_shift + p_skew * uv.y, uv.y * .69) * inv;
  vec2 grid = vec2(plane.x + plane.y, plane.x - plane.y) * p_count + .5;
  vec2 wire = abs(fract(grid + .5) - .5);
  float d = (min(wire.x, wire.y) - p_bar) / p_count;
  float penumbra = .009 + .019 * r;
  float shadow = 1. - smoothstep(-penumbra, penumbra, d);
  float a = shadow * (1. - smoothstep(.56, .97, r));
  if (EDGE < .2) a = fillw(max(d, r - .935), .065);
  float knot = 1. - smoothstep(.06, .23, max(wire.x, wire.y));
  vec3 col = mix(c0 * .27, c1 * .48, smoothstep(-.042, .01, d));
  return vec4(col * (1. - .53 * knot), a);
}`,
});

export const lampHood = defineShape({
  name: 'lattice-lamp-hood',
  about: 'A suspended fluted bell with a rolled lip, a brass cap and a short cord.',
  params: { shade: .27 },
  glsl: `vec4 shape(vec2 v) {
  vec2 uv = (v * 1.25 - vec2(0., .49 + p_shade * .34)) / p_shade;
  float x = abs(uv.x);
  float t = clamp((uv.y + .28) / .79, 0., 1.);
  float span = .28 + .59 * pow(1. - t, 1.65);
  float hood = max(x - span, max(-.28 - uv.y, uv.y - .51));
  float lip = length(vec2(max(x - .86, 0.), uv.y + .29)) - .075;
  float cap = max(x - .205, abs(uv.y - .56) - .127);
  float cord = max(x - .043, abs(uv.y - .81) - .15);
  float d = min(min(hood, lip), min(cap, cord));
  float flute = .5 + .5 * cos(13. * uv.x / span);
  float sheen = halo(abs(uv.x / span + .36), .19);
  vec3 col = mix(c1 * .23, c0 * .84, .17 + .36 * flute + .42 * sheen);
  if (lip < 0. || cap < 0.) col = mix(c0 * .58, c2, .74 - .55 * x);
  if (cord < 0.) col = c1 * .38;
  return vec4(inked(col, d), fillw(d, .18));
}`,
});

export const lampGlass = defineShape({
  name: 'lattice-lamp-glass',
  about: 'A luminous elliptical reflector and the rounded bulb below its rim.',
  params: { power: 1, shade: .27 },
  glsl: `vec4 shape(vec2 v) {
  vec2 uv = (v * 1.25 - vec2(0., .49 + p_shade * .34)) / p_shade;
  float rim = length(vec2(uv.x, (uv.y + .335) * 5.)) - .82;
  float bulb = length(uv + vec2(0., .39)) - .295;
  float d = min(rim, bulb);
  vec3 col = mix(c0, c1, .88 * (1. - smoothstep(.1, .76, abs(uv.x))));
  float a = fillw(d, .19);
  if (EDGE > .2) a = max(a, .65 * halo(max(0., d), .25));
  return vec4(col * p_power, a);
}`,
});

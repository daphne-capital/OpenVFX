import { defineShape } from '../core/define.ts';

export const passage = defineShape({
  name: 'folding-wall-passage',
  about: 'A bevelled tunnel with repeat bays, overhead lamps and two guide rails receding to an offset exit.',
  params: { bays: 5, shift: 0, travel: 0, rail: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(0.73, 0.69);
    vec2 v = vec2(p_shift, 0.09);
    vec2 a = abs(q - v);
    float r = max(max(a.x, a.y), (a.x + a.y) * 0.595);
    vec2 ray = (q - v) / max(r, 0.001);
    float z = -log(max(0.09, r)) * p_bays * 0.45 + p_travel;
    float bay = fract(z);
    float rib = 1.0 - smoothstep(0.04, 0.105, abs(bay - 0.2));
    float lit = smoothstep(0.06, 0.93, r);
    float floorSide = smoothstep(0.94, 0.98, -ray.y);
    vec3 base = mix(c1, c0, 0.23 + floorSide * 0.43);
    vec3 rgb = base * (0.16 + lit * (0.23 + 0.13 * bay + floorSide * 0.22));
    rgb += c1 * (0.16 + lit * 0.27) * rib;
    float tracks = abs(abs(ray.x) - 0.51);
    float rail = fillw(tracks - p_rail, 0.1) * floorSide;
    float side = fillw(abs(ray.y + 0.43) - p_rail, 0.12) * step(0.98, abs(ray.x));
    float lamp = fillw(abs(ray.x) - 0.36, 0.1) * step(0.98, ray.y) * rib;
    float corner = fillw(abs(abs(ray.x) - 0.84) - p_rail * 0.58, 0.1) * step(0.72, ray.y);
    rgb = mix(rgb, c2 * (0.42 + lit * 0.58), max(max(rail, lamp), max(side, corner)));
    rgb = mix(rgb, c0 * 0.12, fillw(r - 0.118, 0.12));
    rgb = mix(rgb, c2, fillw(max(a.x - 0.055, a.y - 0.09), 0.08));
    float d = max(abs(uv.x) - 0.74, abs(uv.y) - 0.70);
    return vec4(rgb, fillw(d, 0.1));
  }`,
});

export const guideLights = defineShape({
  name: 'folding-wall-guides',
  about: 'Pairs of lamps fitted to the tunnel ribs frame a lit opening at the far end.',
  params: { bays: 5, shift: 0, travel: 0, rail: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv / vec2(0.73, 0.69) - vec2(p_shift, 0.09));
    float r = max(a.x, 0.09);
    float bay = fract(-log(r) * p_bays * 0.45 + p_travel);
    float bar = max(abs(bay - 0.2) * r * 0.4 - p_rail * r, a.y - r * 0.22);
    float lamps = fillw(max(max(bar, 0.13 - r), abs(uv.x) - 0.706), 0.05);
    float door = max(a.x - 0.045, a.y - 0.08);
    float light = max(lamps, fillw(door, 0.07));
    return vec4(mix(c1, c0, light), max(light, 0.54 * EDGE * halo(max(0.0, door), 0.2)));
  }`,
});

export const jamb = defineShape({
  name: 'folding-wall-jamb',
  about: 'A fixed surround with chamfered corners, recessed uprights, a lintel and a foreshortened sill.',
  params: { rail: 0.04, light: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float outer = max(max(a.x - 0.96, a.y - 0.91), (a.x + a.y - 1.71) * 0.707);
    float inner = max(a.x - 0.721, a.y - 0.68);
    float d = max(outer, -inner);
    float bevel = smoothstep(0.0, 0.07, inner);
    vec3 frame = mix(c0, c1, bevel);
    float fascia = smoothstep(0.68, 0.76, a.y) * (1.0 - smoothstep(0.81, 0.91, a.y));
    vec3 rgb = mix(frame, c2, 0.78 * fascia) * (0.52 + 0.23 * step(0.0, uv.y) + 0.2 * step(a.x, a.y));
    float trim = fillw(abs(inner - 0.019) - 0.012, 0.07);
    float groove = fillw(max(abs(a.x - 0.85) - 0.055, a.y - 0.56), 0.1);
    rgb = mix(rgb, c1 * 0.22, groove);
    float strip = fillw(max(abs(a.x - 0.85) - p_rail * 0.53, a.y - 0.47), 0.1);
    float joint = fillw(abs(a.x - a.y - 0.042) - 0.009, 0.08);
    rgb = mix(rgb, c1 * 0.17, joint);
    float sill = fillw(abs(a.x - 0.36 - 0.75 * (a.y - 0.68)) - p_rail * 0.64, 0.1) * step(uv.y, -0.68);
    float crown = fillw(max(abs(uv.y - 0.802) - 0.025, a.x - 0.31), 0.1);
    rgb = mix(rgb, c2, max(max(strip, crown) * p_light, max(sill, trim * 0.65)));
    return vec4(inked(rgb, d), fillw(d, 0.13));
  }`,
});

export const pleats = defineShape({
  name: 'folding-wall-pleats',
  about: 'Mirrored hinged panels buckle into ridges; the height and shading follow the hinge depth.',
  params: { open: 0, leaves: 4, depth: 0.17, rail: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float gap = 0.605 * p_open;
    float w = (0.73 - gap) / p_leaves;
    float t = clamp((x - gap) / w, 0.0, p_leaves);
    float ridge = 1.0 - abs(mod(t, 2.0) - 1.0);
    float tilt = sqrt(max(0.0, p_open * (2.0 - p_open)));
    float h = 0.685 + p_depth * tilt * ridge;
    float y = abs(uv.y) / h;
    float d = max(max(gap - x, x - 0.73), abs(uv.y) - h);
    float face = step(1.0, mod(t, 2.0));
    float edge = min(fract(t), 1.0 - fract(t));
    vec3 rgb = mix(c0, c1, 0.23 + (0.23 + tilt * 0.45) * face);
    float cap = smoothstep(0.68, 0.73, y) * (1.0 - smoothstep(0.9, 0.96, y));
    rgb = mix(rgb, c2, 0.8 * cap + 0.18 * tilt * (1.0 - face));
    rgb *= (0.64 + 0.24 * ridge + 0.11 * uv.y) * (1.0 - 0.39 * tilt * face);
    float seam = fillw(edge * w - 0.007, 0.04);
    float groove = fillw(abs(y - 0.68) - 0.045, 0.08);
    float inset = max(abs(fract(t) - 0.5) - 0.35, y - 0.53);
    rgb *= 1.0 - 0.23 * fillw(inset, 0.08) - 0.52 * groove;
    float stripe = fillw(abs(y - 0.68) - p_rail * 0.44, 0.06);
    rgb = mix(rgb, c2, stripe * (0.82 - 0.44 * face * tilt));
    rgb = mix(rgb, c1 * 0.22, seam);
    float hinge = fillw(abs(t - 1.0 - 2.0 * floor(t * 0.5)) * w - 0.012, 0.04);
    rgb = mix(rgb, c2, hinge * tilt * 0.65);
    return vec4(inked(rgb, d * 2.0), fillw(d, 0.09));
  }`,
});

export const splitLatch = defineShape({
  name: 'folding-wall-latch',
  about: 'Two keyed halves of a diamond lock that travel with the leading panel edges.',
  params: { open: 0, charge: 0, size: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x) - 0.605 * p_open;
    vec2 q = vec2(x / (1.0 - 0.78 * p_open), abs(uv.y));
    float r = q.x + q.y * 0.82;
    float d = max(-x, (r - p_size) * 0.68);
    vec3 rgb = mix(c1 * 0.32, c0, fillw(abs(r - 0.75 * p_size) - 0.018, 0.08));
    rgb = mix(rgb, c2, fillw(r - 0.38 * p_size, 0.1) * (0.4 + 0.6 * p_charge));
    return vec4(inked(rgb, d * 2.0), fillw(d, 0.07));
  }`,
});

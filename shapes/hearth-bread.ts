import { defineShape } from '../core/define.ts';

export const brickMouth = defineShape({
  name: 'bread-brick-mouth',
  about: 'Radial wedge bricks over a dark oven with a bed of coals and low dancing flames.',
  params: { heat: 0.5, flicker: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.16 + vec2(0.0, 0.11);
    float r = length(vec2(q.x, max(0.0, q.y)));
    float wall = max(r - 0.9, -0.52 - q.y);
    float ledge = max(abs(q.x) - 0.96, abs(q.y + 0.55) - 0.086);
    float d = min(wall, ledge);
    float arch = atan(q.x, max(q.y, 0.001)) * 2.865;
    float cell = q.y > 0.0 ? arch + 0.5 : -q.y * 4.3;
    float joint = min(fract(cell), 1.0 - fract(cell));
    vec3 masonry = mix(c0, c1, 0.22 + 0.18 * cos(floor(cell) * 3.2));
    masonry *= 0.66 + 0.30 * smoothstep(0.02, 0.095, joint);
    masonry *= 0.64 + 0.36 * smoothstep(0.67, 0.74, r);
    float bed = q.y + 0.44;
    float waves = 0.5 + 0.5 * sin(17.0*q.x + p_phase + sin(p_flicker));
    float tongue = waves * waves * (0.65 + 0.35 * sin(9.0*q.x - p_flicker));
    float h = p_heat * (0.16 + 0.65*tongue) * (1.0 - q.x*q.x);
    vec3 inside = c0 * (0.12 + 0.34 * max(0.0, 1.0 - bed));
    inside += c1 * (0.48 * p_heat * halo(max(0.0, bed - h), 0.34));
    vec3 fire = mix(c1, c2, 1.0 - smoothstep(0.04, 0.18, bed - h * 0.36));
    inside = mix(inside, fire, fillw(bed - h, 0.16));
    vec3 col = mix(masonry, inside, fillw(r - 0.645, 0.22));
    col = mix(col, mix(c0 * 0.55, c1, smoothstep(-0.59, -0.45, q.y)), fillw(ledge, 0.14));
    return vec4(inked(col, d), fillw(d, 0.3));
  }`,
});

export const scoredBread = defineShape({
  name: 'bread-scored-crust',
  about: 'A vaulted loaf with a baked foot, slanting flour cuts and small toasted blisters.',
  params: { cuts: 3, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y += 0.19;
    q.y *= q.y < 0.0 ? 1.85 : 0.93;
    float d = length(q * vec2(1.1, 1.0)) - 0.91;
    float t = uv.y + 0.16 * uv.x * uv.x;
    float baked = smoothstep(-0.63, 0.32, t - 0.14*uv.x);
    vec3 crust = mix(c0 * 0.42, c0, baked);
    crust = mix(crust, c2, 0.34 * smoothstep(0.26, 0.74, t - 0.12*uv.x));
    crust *= 0.94 + 0.06 * sin(uv.x * 15.0 + uv.y * 9.0 + p_grain);
    crust = mix(crust, c1 * 0.38, 0.36 * (1.0 - smoothstep(-0.52, -0.36, t)));
    vec2 grain = uv * vec2(12.0, 6.0) + p_grain;
    float spot = length(fract(grain) - 0.5);
    float toast = hash21(floor(grain));
    crust *= 1.0 - 0.29 * step(0.76, toast) * fillw(spot - 0.19, 0.1);
    float x = (uv.x - 0.21 * t + 0.08 * t * t) * p_cuts / 1.23 + p_cuts * 0.5;
    float slit = fract(x) - 0.5;
    float cut = length(vec2(slit * 1.68, t - 0.42)) - 0.39;
    cut = max(cut, (abs(x - p_cuts*0.5) - p_cuts*0.5) * 0.5);
    vec3 crumb = mix(c2, c1 * 0.36, smoothstep(0.02, 0.15, slit));
    crust = mix(crust, c1 * 0.39, fillw(cut - 0.047, 0.12));
    crust = mix(crust, crumb, fillw(cut, 0.13));
    return vec4(inked(crust, d), fillw(d, 0.35));
  }`,
});

export const bakersPeel = defineShape({
  name: 'bread-bakers-peel',
  about: 'A broad oval paddle tapering into a long grip with a hanging hole.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    uv *= vec2(1.16, 1.24);
    vec2 q = uv + vec2(0.29, 0.0);
    float blade = length(vec2(q.x, q.y * 0.77)) - 0.665;
    float handle = length(vec2(uv.x - clamp(uv.x, 0.18, 0.90), uv.y * 0.30)) - 0.078;
    float hole = length(vec2(uv.x - 0.895, uv.y * 0.30)) - 0.033;
    float d = max(min(blade, handle), -hole);
    vec3 wood = mix(c0, c1, 0.46 + 0.22 * sin(uv.y*16.0 + 3.0*uv.x));
    wood *= 0.53 + 0.47 * smoothstep(-0.65, -0.42, uv.y);
    wood = mix(wood, c2, 0.4 * fillw(abs(uv.y - 0.13) - 0.035, 0.08));
    return vec4(inked(wood, 1.5*d), fillw(d, 0.11));
  }`,
});

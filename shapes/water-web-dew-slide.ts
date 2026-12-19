import { defineShape } from '../core/define.ts';

export const dewSurface = defineShape({
  name: 'dew-surface',
  about: 'Scalloped silk with condensation at the knots, or a grid of glazed tiles.',
  params: { turn: 0, sag: 0.11, thread: 0.013, tiles: 0, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    if (p_tiles > 0.5) {
      vec2 q = uv / 0.58;
      vec2 cell = floor(q + 0.5);
      vec2 f = fract(q + 0.5) - 0.5;
      vec2 b = abs(f) - 0.412;
      float d = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.064;
      float trim = smoothstep(-0.056, -0.012, d);
      float face = 0.13 + 0.13 * f.y + 0.07 * hash21(cell + 3.0);
      float shine = smoothstep(0.29, 0.30, f.x - f.y) * (1.0 - smoothstep(0.38, 0.41, f.x - f.y));
      vec3 rgb = mix(c1, c0, face + 0.1 * shine);
      rgb = mix(rgb, mix(c1, c2, 0.65), trim * smoothstep(-0.12, 0.12, f.y - f.x));
      float edge = max(abs(uv.x), abs(uv.y)) - 0.88 * p_reveal;
      return vec4(inked(rgb, d * 0.58), fillw(max(d * 0.58, edge), 0.05));
    }
    vec2 v = uv - vec2(0.0, 0.10);
    float r = length(v);
    float a = atan(v.x, -v.y + 0.00001) - p_turn;
    float sector = a / 0.52359878;
    float spoke = floor(sector + 0.5);
    float local = sector - spoke;
    float axis = abs(sin(local * 0.52359878)) * r;
    float reach = 0.86 - 0.10 * sin(a - 1.57079633 + p_turn) + 0.035 * sin(3.0 * a);
    float bow = 4.0 * abs(local) * (1.0 - abs(local));
    float ring = r / (reach * (1.0 - p_sag * bow));
    float rings = PIXEL > 0.033 ? 3.4 : 5.6;
    float row = floor(ring * rings + 0.5);
    float crossD = abs(ring - row / rings) * reach;
    float thread = p_thread;
    float radial = stroke(axis, thread * 1.35);
    float spiral = stroke(crossD, thread) * step(0.5, row) * step(row, rings);
    float cut = fillw(r - reach * p_reveal, 0.08);
    float n = hash21(vec2(mod(spoke, 12.0), row) + PLAY * 5.0);
    float pearl = length(vec2(axis, r - row * reach / rings)) - (0.010 + 0.019 * n);
    float bead = fillw(pearl, 0.024) * step(0.44, n) * step(row, rings);
    vec3 silk = mix(c1, c0, 0.28 + 0.65 * radial);
    silk = mix(silk, c2, bead * 0.9);
    return vec4(silk, max(max(radial, spiral), bead) * cut);
  }`,
});

export const dewLens = defineShape({
  name: 'dew-lens',
  about: 'A round lens with a pinched neck, a reflected sky and a bright lower caustic.',
  params: { pull: 0.15, roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv / 0.52;
    v.x *= 1.0 + p_pull * smoothstep(-0.3, 1.2, v.y);
    float d = length(v) - 1.0;
    float rim = smoothstep(-0.29, -0.03, d);
    float horizon = smoothstep(-0.16, 0.12, v.y + 0.32 * v.x * v.x + p_roll);
    vec3 body = mix(c0, c1, 0.13 + 0.73 * horizon);
    float arc = abs(length(v - vec2(-0.14, 0.22)) - 0.89) - 0.086;
    body = mix(body, c2, 0.80 * fillw(arc, 0.13) * smoothstep(0.12, 0.52, -v.y));
    body = mix(body, c1, rim * 0.79);
    vec2 l = v - vec2(-0.31 + p_roll, 0.43);
    float spot = length(vec2(l.x + 0.38 * l.y, l.y * 1.37)) - 0.245;
    float point = length(v - vec2(0.17 + p_roll, 0.59)) - 0.102;
    body = mix(body, c2, fillw(min(spot, point), 0.18));
    return vec4(inked(body, d * 0.52), fillw(d * 0.52, 0.31));
  }`,
});

export const dewStar = defineShape({
  name: 'dew-star',
  about: 'A four-point glint with long tapering rays.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = abs(uv) * vec2(1.32, 1.0);
    float d = (p.x + p.y + 8.0 * p.x * p.y - 0.87) / (1.0 + 8.0 * length(p));
    return vec4(mix(c0, c1, smoothstep(0.09, 0.65, length(p))), fillw(d, 0.11));
  }`,
});

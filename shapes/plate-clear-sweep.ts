import { defineShape } from '../core/index.ts';

export const glazedPlate = defineShape({
  name: 'glazed-plate',
  about: 'A shallow dish with a rolled lip, a shaded well and two arcs of reflected light.',
  params: { tilt: 0.8, rim: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_tilt);
    float r = length(q);
    float edge = r - 0.91;
    float well = 0.91 - p_rim;
    float facing = dot(q, vec2(-0.45, 0.89));
    float glaze = 0.48 + 0.28 * facing - 0.20 * smoothstep(0.3, well, r);
    vec3 bowl = mix(c1, c0, glaze);
    float lip = (r - well) / p_rim;
    vec3 rim = mix(c1, c0, 0.4 + 0.37 * facing + 0.22 * sin(lip * 3.14));
    vec3 col = mix(bowl, rim, smoothstep(-0.02, 0.02, r - well));
    col = mix(col, c1, stroke(r - well, 0.036));
    col = mix(col, c2, stroke(r - well + 0.036, 0.022) * smoothstep(-0.18, 0.3, -facing));
    float shine = smoothstep(0.46, 0.8, abs(facing)) * stroke(r - 0.856, 0.045);
    col = mix(col, c2, shine);
    return vec4(inked(col, edge), fillw(edge, 0.22));
  }`,
});

export const plateResidue = defineShape({
  name: 'plate-residue',
  about: 'Irregular dried spots and a film clipped at the advancing front of a wipe.',
  params: { tilt: 0.8, rim: 0.18, slope: 0.3, front: -1.1, spots: 4, clear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_tilt);
    float across = dot(q, normalize(vec2(1.0, -p_slope)));
    vec2 grid = q * p_spots + PLAY * 4.0;
    grid += 0.22 * sin(grid.yx * 2.4 + PLAY * 5.0);
    vec2 cell = floor(grid);
    float seed = hash21(cell + 3.5);
    vec2 delta = fract(grid) - 0.5 + (vec2(seed, hash21(cell)) - 0.5) * 0.30;
    float stain = length(delta * vec2(1.0, 1.16)) - 0.07 - seed * 0.26;
    float film = length(q) - (0.91 - p_rim) + 0.065 + 0.045 * sin(q.x * 15.0 + q.y * 6.0);
    float d = max(film + p_clear, p_front - across);
    vec3 col = mix(c0, c1, 0.29 + 0.14 * sin(q.y * 8.0 + q.x * 3.0));
    col = mix(col, c0, fillw(stain / p_spots, 0.12));
    col = mix(col, c2, stroke(stain / p_spots, 0.013) * smoothstep(0.3, 0.9, seed));
    return vec4(col, fillw(d, 0.18));
  }`,
});

export const plateSweep = defineShape({
  name: 'plate-sweep',
  about: 'A bright moving chord with a coloured shoulder and narrow trailing reflection.',
  params: { tilt: 0.8, slope: 0.3, front: 0, breadth: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_tilt);
    float x = dot(q, normalize(vec2(1.0, -p_slope))) - p_front;
    float w = max(PIXEL, p_breadth);
    float band = abs(x + w * 0.28) - w * 0.64;
    float echo = abs(x + w * 1.28) - max(0.5 * PIXEL, w * 0.09);
    float d = max(length(q) - 0.917, min(band, echo));
    vec3 col = mix(c1, c0, smoothstep(-w, 0.0, x));
    col = mix(col, c2 * 1.22, fillw(abs(x) - 0.27 * w, 0.08));
    return vec4(col, fillw(d, 0.16));
  }`,
});

export const polishStar = defineShape({
  name: 'polish-star',
  about: 'A sharp four-point reflection at the edge of a polished surface.',
  params: { cx: 0, cy: 0, reach: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv - vec2(p_cx, p_cy)) * vec2(1.22, 1.0) / max(0.001, p_reach);
    float d = (sqrt(q.x) + sqrt(q.y) - 0.95) * p_reach * 0.55;
    return vec4(mix(c0, c1, fillw(d + 0.09 * p_reach, 0.035)), fillw(d, 0.06));
  }`,
});

import { defineShape } from '../core/define.ts';

export const playingBoard = defineShape({
  name: 'lift-playing-board',
  about: 'A foreshortened checkerboard with a bevelled rail and a shaded inner rim.',
  params: { columns: 7 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / (1.0 - 0.09 * uv.y), uv.y);
    vec2 b = abs(q) - vec2(0.835, 0.78);
    float edge = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.05;
    vec2 cell = (q / vec2(0.81, 0.69) + 1.0) * vec2(p_columns, 3.0) * 0.5;
    float check = mod(floor(cell.x) + floor(cell.y), 2.0);
    vec2 gap = abs(fract(cell) - 0.5);
    float tile = fillw(max(gap.x, gap.y) - 0.467, 0.22);
    vec3 felt = mix(c1, c0, (0.28 + 0.43 * check) * tile);
    felt *= 0.66 + 0.18 * q.y;
    float inner = max(abs(q.x) - 0.81, abs(q.y) - 0.69);
    vec3 rail = mix(c1, c2, 0.54 + 0.2 * q.y);
    rail = mix(rail, c2, fillw(0.026 - inner, 0.08));
    vec3 paint = mix(rail, felt, fillw(inner, 0.1));
    return vec4(inked(paint, edge), fillw(edge, 0.14));
  }`,
});

export const airCard = defineShape({
  name: 'lift-heart-card',
  about: 'A rounded playing card with mirrored heart indices, a double border and a travelling reflection.',
  params: { pip: 0.37, curl: 0, glint: -2 },
  glsl: `float heartPip(vec2 v) {
    v.x = abs(v.x);
    v.y -= 0.29;
    vec2 lobe = v - vec2(0.43, 0.0);
    float arc = length(lobe) - 0.55;
    float point = dot(v, vec2(0.765, -0.644)) - 0.879;
    return lobe.y < -0.84 * lobe.x ? point : arc;
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / (1.0 - p_curl * uv.y), uv.y - p_curl * (uv.x * uv.x - 0.18));
    vec2 b = abs(q) - vec2(0.49, 0.77);
    float edge = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.105;
    vec3 paper = mix(c0, c2, 0.06 + 0.09 * (1.0 - q.y));
    paper = mix(paper, c1, fillw(-edge - 0.074, 0.09));
    paper = mix(paper, c2, stroke(edge + 0.116, 0.032));
    vec2 indexPos = (q.y > 0.0 ? q : -q) - vec2(-0.338, 0.579);
    float small = heartPip(indexPos / 0.094) * 0.094;
    float pip = heartPip(q / p_pip) * p_pip;
    vec3 suit = mix(c1, c2, 0.25 - 0.55 * q.y);
    paper = mix(paper, suit, fillw(min(small, pip), 0.15));
    float gleam = abs(q.x - q.y * 0.46 - p_glint);
    float sheen = 0.28 * fillw(gleam - 0.075, 0.2);
    paper = mix(paper, max(c0, c1), sheen);
    return vec4(inked(paper, edge), fillw(edge, 0.14));
  }`,
});

export const liftShadow = defineShape({
  name: 'lift-card-shadow',
  about: 'A rounded footprint with a penumbra that widens as the card lifts.',
  params: { air: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 b = abs(uv) - vec2(0.49, 0.74) + p_air * 0.095;
    float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.105;
    float blur = 0.025 + 0.21 * p_air;
    float a = EDGE > 0.2 ? halo(max(d, 0.0), blur) * (0.94 - 0.26 * p_air) : fill(d);
    return vec4(mix(c0, c1, 0.18 + 0.09 * p_air) * 0.52, a);
  }`,
});

export const cardCorners = defineShape({
  name: 'lift-card-corners',
  about: 'Four open corner brackets marking the space a card is about to occupy.',
  params: { weight: 0.065 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) - vec2(0.61, 0.79);
    float d = max(abs(max(q.x, q.y)) - p_weight, -min(q.x, q.y) - 0.26);
    return vec4(mix(c0, c1, fillw(max(q.x, q.y), 0.06)), fillw(d, 0.08));
  }`,
});

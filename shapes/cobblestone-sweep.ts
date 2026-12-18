import { defineShape } from '../core/define.ts';

export const cobbleLight = defineShape({
  name: 'cobble-light',
  about: 'A raking pool of light, staggered setts and the reflection on their worn shoulders.',
  params: { rows: 6, span: 7, gap: 0.05, rake: 0.2, beam: 0.32, trail: 0.7, front: 0, seed: 0, pass: 0, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The far edge recedes. Bend each course a little towards the crown of the lane.
  vec2 road = vec2(uv.x / (1.0 - 0.13 * uv.y), uv.y + 0.06 * uv.x * uv.x);
  float across = uv.x + p_rake * uv.y + 0.12 * uv.y * uv.y - p_front;
  float radial = length(vec2(across / p_beam, uv.y * 1.12));
  float hot = 1.0 - smoothstep(0.0, 1.05, radial);
  float outer = 1.0 - smoothstep(0.76, 0.98, abs(uv.x));
  if (p_pass < 0.5) {
    float pool = 1.0 - smoothstep(0.08, 1.07, radial);
    float rim = radial + 0.88 * (1.0 - outer) - 0.68 * p_strength;
    float opacity = EDGE > 0.2 ? pool * 0.46 * outer : fillw(rim * p_beam, 0.1);
    return vec4(mix(c0, c1, hot), opacity);
  }
  vec2 grid = vec2(p_span, p_rows) / vec2(1.65, 1.52);
  float line = road.y * grid.y + 0.5 * p_rows;
  float row = floor(line);
  float stagger = 0.5 * mod(row, 2.0) + 0.17 * hash21(vec2(row, p_seed));
  float along = road.x * grid.x + stagger + 0.5 * p_span;
  vec2 id = vec2(floor(along), row) + p_seed;
  float grain = hash21(id);
  float cut = hash21(id + 5.4);
  vec2 q = fract(vec2(along, line)) - 0.5;
  q += vec2((cut - 0.5) * q.y, (grain - 0.5) * q.x) * 0.095;
  float radius = 0.13 + 0.13 * cut;
  vec2 bevel = abs(q) - vec2(0.5 - p_gap - radius) + vec2(0.022 * cut, 0.028 * grain);
  float stone = length(max(bevel, 0.0)) + min(max(bevel.x, bevel.y), 0.0) - radius;
  float laneDistance = length(road * vec2(1.03, 1.14));
  float wake = 1.0 - smoothstep(0.12, 0.2 + p_trail, -across);
  float caught = 1.0 - smoothstep(-0.02, p_beam * 0.95, across);
  float reveal = caught * wake * (1.0 - smoothstep(0.72, 0.96, laneDistance)) * outer;
  float cover = EDGE > 0.2 ? reveal : 1.0;
  vec2 centre = road - q / grid;
  float fadeLane = across - q.x / grid.x - p_rake * q.y / grid.y;
  float fadeStone = (1.0 - smoothstep(0.08, 0.13 + p_trail, -fadeLane))
    * (1.0 - smoothstep(0.0, p_beam, fadeLane))
    * (1.0 - smoothstep(0.69, 0.93, length(centre * vec2(1.03, 1.14))));
  float solid = smoothstep(0.14, 0.65, fadeStone * p_strength) * outer;
  float edge = stone + (EDGE > 0.2 ? 0.0 : (1.0 - solid) * 0.56);
  float d = edge / grid.y;
  float painted = fillw(d, 0.11) * cover;
  float shoulder = smoothstep(-0.17, -0.035, stone);
  float high = smoothstep(-0.16, 0.39, q.y - 0.45 * q.x);
  float facet = 0.23 + 0.4 * grain + 0.27 * high;
  if (p_pass < 1.5) {
    vec3 rock = mix(c0, c1, facet) * (0.38 + 0.49 * hot + 0.1 * grain);
    rock *= 1.0 - 0.46 * shoulder * (1.0 - high);
    rock = mix(rock, c2, high * shoulder * (0.28 + 0.55 * hot));
    return vec4(inked(rock, d * 4.5), painted);
  }
  // Only the faces turned into the light catch its sharp travelling reflection.
  float shine = hot * (0.28 + 0.72 * high) * (0.54 + 0.46 * cut);
  float band = abs(stone + 0.103) - max(0.085, PIXEL * grid.y * 0.95) * shine;
  float glint = fillw(band / grid.y, 0.034) * smoothstep(0.14, 0.48, shine);
  float sheen = EDGE > 0.2 ? max(glint, shine * 0.55) : step(0.5, max(glint, shine));
  return vec4(mix(c0, c1, glint), painted * sheen);
}`,
});

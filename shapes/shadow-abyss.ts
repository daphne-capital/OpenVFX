// Shapes for the deep sea: a mineral chimney and a lamp's beam seen through a cloud.
import { defineShape } from '../core/define.ts';

/**
 * A black smoker's chimney: a tower of layered mineral, broad at the foot and narrow at a rough lip, drawn in the
 * layer's own units so a quad of any proportion keeps its shape. c0 is the rock, c1 the crust on its ridges, c2 the hot
 * lip. The rock is darkened and lit from the left, the side the lamp is on. `grow` takes the lip down from the top (0
 * is nothing, 1 the whole chimney) so it can rise from the sea floor or settle back into it.
 */
export const smokerSpire = defineShape({
  name: 'smoker-spire',
  about: 'A tapered mineral chimney with a rough rim and ridged layers; grow cuts it off from the top.',
  params: { top: 0.94, grow: 1, base: 0.7, tip: 0.26, mound: 0.5, rough: 0.5, bands: 5, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  // 0 at the foot of the quad, 1 at the full height of the chimney.
  float y01 = clamp((uv.y + 0.93) / (p_top + 0.93), 0.0, 1.3);
  float seed = SEED * 7.0 + PLAY * 11.0;
  float jag = vnoise(vec2(w.y * 2.3, seed)) + 0.5 * vnoise(vec2(w.y * 6.1, seed + 4.0)) - 0.75;
  float ledge = (hash21(vec2(floor(w.y * 3.4), seed)) - 0.5) * 0.5;
  float half_ = mix(p_base, p_tip, pow(clamp(y01, 0.0, 1.0), 0.62)) + p_mound * pow(max(1.0 - y01, 0.0), 5.0);
  half_ += p_rough * (jag * 0.22 + ledge * 0.12);
  float lean = 0.06 * sin(w.y * 1.3 + seed);
  float cut = -1.0 + (p_top + 1.0) * p_grow;
  float dx = abs(w.x - lean) - half_;
  float dy = (uv.y - cut) * SIZE.y;
  float dfoot = (-0.93 - uv.y) * SIZE.y;
  float d = max(max(dx, dy), dfoot) / SIZE.y;
  // Layers of mineral: ridges that run across the tower.
  float ridge = vnoise(vec2(w.x * 1.4, w.y * p_bands + seed));
  float crust = smoothstep(0.45, 0.8, ridge);
  float lit = clamp(0.5 - 0.5 * (w.x - lean) / max(half_, 0.05), 0.0, 1.0);
  vec3 base = mix(vec3(dot(c0, vec3(0.34))), c0, 0.55);
  vec3 rock = base * mix(0.3, 0.7, lit);
  rock = mix(rock, c1 * mix(0.35, 0.8, lit), crust * 0.7);
  // The lip is hot: the last stretch of the tower glows from inside.
  float lip = (1.0 - smoothstep(0.0, 0.18, (cut - uv.y) * SIZE.y)) * p_heat;
  float hot = clamp(lip, 0.0, 1.0) * (0.5 + 0.5 * y01);
  rock = mix(rock, c2, hot * 0.85);
  return vec4(inked(rock, d), fill(d));
}`,
});

/**
 * A lamp's beam, drawn only where it crosses a cloud. The lamp sits at (lx, ly) in the quad's units and shines at
 * angle `ang`; what it lights is the column of smoke above the vent, which is `col` wide at the vent and widens by
 * `flare` for each unit it climbs. The beam fades as the plume climbs (`fade`) and is broken up by drifting
 * grains of scatter, which close on themselves over one layer period. In soft themes it is a smooth shaft of
 * light; in flat ones it is cut into solid bands at `cut`.
 */
export const lampBeam = defineShape({
  name: 'shadow-abyss-lamp-beam',
  about: 'A lamp beam seen through a rising cloud: bright where it crosses the smoke, fading with height.',
  params: { lx: -2.4, ly: 0, ang: 0.45, half: 0.16, reach: 7, vy: -1, rise: 3.5, col: 0.4, flare: 0.3, strength: 1, fade: 0.7, cut: 0.3, amb: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  vec2 r = w - vec2(p_lx, p_ly);
  float dist = length(r);
  float da = abs(atan(r.y, r.x) - p_ang);
  float perp = dist * sin(min(da, 1.5));
  float wid = 0.18 + dist * tan(p_half);
  float cone = 1.0 - smoothstep(0.0, 1.0, perp / wid);
  cone *= cone * (step(0.0, dot(r, vec2(cos(p_ang), sin(p_ang)))));
  float along = (1.0 - smoothstep(0.35 * p_reach, p_reach, dist)) * smoothstep(0.1, 0.9, dist);
  float up = w.y - p_vy;
  float h = clamp(up / max(p_rise, 0.1), 0.0, 1.2);
  float cw = p_col + p_flare * max(up, 0.0);
  float body = exp(-(w.x * w.x) / (cw * cw)) * smoothstep(-0.25, 0.15, up);
  // Scatter: two samples of drifting noise crossfaded, so the pattern repeats exactly once per period.
  vec2 q = w * vec2(1.6, 1.2);
  float n0 = vnoise(q - vec2(0.0, U * 3.0)) * 0.65 + vnoise(q * 2.3 + 5.0 - vec2(0.0, U * 6.0)) * 0.35;
  float n1 = vnoise(q - vec2(0.0, (U - 1.0) * 3.0)) * 0.65 + vnoise(q * 2.3 + 5.0 - vec2(0.0, (U - 1.0) * 6.0)) * 0.35;
  float scat = 0.45 + 0.9 * mix(n0, n1, U);
  float i = cone * along * (p_amb + (1.0 - p_amb) * body) * scat * (1.0 - p_fade * clamp(h, 0.0, 1.0)) * p_strength * 1.5;
  float soft = clamp(i, 0.0, 1.0);
  float d = (p_cut - i) * 0.5;
  float a = mix(fill(d), soft, EDGE);
  return vec4(mix(c0, c1, smoothstep(0.35, 1.0, i)), a);
}`,
});

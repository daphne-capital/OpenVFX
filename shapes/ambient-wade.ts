// Shapes for a wader crossing a shallow sheet of water: rings that spread from each footfall, a column of wavering
// sky reflection standing at each footfall, and the pale film of the sheet itself. The footfalls repeat every
// `period` seconds in `steps` steps along a line out and back, so a looping layer closes exactly.
import { defineShape } from '../core/define.ts';

/**
 * Rings spreading over the ground from each recent footfall, in effect units (the quad is square, `SIZE` its half
 * width). Footfall j of the walk is at x = (0.5 - tri) * span, where tri runs 1..0..1 along the walk out and back.
 * Soft styles fade a ring with alpha; flat styles thin it to nothing instead. `live` scales both.
 */
export const wadeRings = defineShape({
  name: 'wade-rings',
  about: 'Rings from each footfall of a wader: c0 the ring, c1 the hot first ring and the footprint, c2 the outer rings. Units are effect units.',
  params: { span: 2, steps: 4, period: 3, life: 1.8, reach: 1.5, spacing: 0.3, count: 3, width: 0.09, live: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float soft = step(0.2, EDGE);
  float stepT = p_period / p_steps;
  float t = mod(T, p_period);
  float s0 = floor(t / stepT + 0.0001);
  float cov = 0.0;
  vec3 col = c0;
  for (int j = 0; j < 8; j++) {
    float sj = s0 - float(j);
    float age = t - sj * stepT;
    float a = clamp(age / p_life, 0.0, 1.0);
    float on = step(age, p_life) * step(0.0, age);
    float ph = (mod(sj, p_steps) + 0.25) / p_steps;
    float x0 = (0.5 - abs(2.0 * ph - 1.0)) * p_span;
    float r = length(q - vec2(x0, 0.0));
    float head = p_reach * (1.0 - pow(1.0 - a, 2.2));
    // The footprint: a small hot dimple that closes in the first fifth of the ring's life.
    float dr = 0.11 * (1.0 - a / 0.2);
    float dOn = on * step(a, 0.2) * step(0.02, dr);
    float dd = (r - dr) / SIZE.x;
    float dc = dOn * fillw(dd, 0.05);
    if (dc > cov) { cov = dc; col = inked(c1, dd); }
    for (int k = 0; k < 4; k++) {
      float rk = head - float(k) * p_spacing;
      float kOn = on * step(float(k), p_count - 0.5) * step(0.03, rk);
      float left = clamp(1.0 - a * (1.0 + 0.3 * float(k)), 0.0, 1.0);
      float hold = clamp(left * 2.2, 0.0, 1.0);
      float w = p_width * mix(1.0, 0.55, a) * mix(hold * p_live * 1.35, 1.0, soft);
      float al = mix(1.0, left * left * p_live, soft);
      float d = (abs(r - rk) - 0.5 * w) / SIZE.x;
      float wuv = w / SIZE.x;
      float cv = kOn * step(0.012, w) * fillw(d, clamp(wuv * 2.0, 0.02, 1.0)) * al;
      if (cv > cov) {
        cov = cv;
        vec3 base = mix(c1, c0, clamp(a * 1.6 + 0.25 * float(k), 0.0, 1.0));
        base = mix(base, c2, step(0.5, float(k)) * 0.8);
        float inkD = d * max(1.0, 0.12 / max(wuv, 1e-4));
        col = inked(base, inkD);
      }
    }
  }
  return vec4(col, cov);
}`,
});

/**
 * Sky reflected in the water: at each footfall a column of horizontal bands stands up from the water and waves
 * sideways as it rises, then thins away. Coordinates are effect units with y up from the water line: the quad's
 * middle sits at y = `cy`.
 */
export const skyColumn = defineShape({
  name: 'ambient-salt-flats-sky-column',
  about: 'A wavering column of sky reflection at each footfall of a wader: c0 the sky, c1 its deep tone, c2 the bright foot.',
  params: { span: 2, steps: 4, period: 3, life: 1.8, height: 1.4, waver: 0.6, width: 0.32, live: 1, cy: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE + vec2(0.0, p_cy);
  float soft = step(0.2, EDGE);
  float stepT = p_period / p_steps;
  float t = mod(T, p_period);
  float s0 = floor(t / stepT + 0.0001);
  float cov = 0.0;
  vec3 col = c0;
  float colLife = p_life * 0.8;
  for (int j = 0; j < 8; j++) {
    float sj = s0 - float(j);
    float age = t - sj * stepT;
    float a = clamp(age / colLife, 0.0, 1.0);
    float on = step(age, colLife) * step(0.0, age);
    float idx = mod(sj, p_steps);
    float ph = (idx + 0.25) / p_steps;
    float x0 = (0.5 - abs(2.0 * ph - 1.0)) * p_span;
    float grow = 1.0 - pow(1.0 - clamp(age / (0.3 * p_life), 0.0, 1.0), 2.0);
    float h = p_height * grow;
    float yy = clamp(q.y / max(h, 0.001), 0.0, 1.0);
    float sway = p_waver * 0.22 * sin(q.y * 4.2 - age * 6.0 + idx * 2.1) * smoothstep(0.0, 0.6, yy);
    float left = clamp(1.0 - a, 0.0, 1.0);
    float hw = 0.5 * p_width * (1.0 - 0.5 * yy) * mix(clamp(left * 2.2, 0.0, 1.0) * p_live * 1.2, 1.0, soft);
    float dx = abs(q.x - x0 - sway) - hw;
    // Bands of sky drifting up the column: gaps between them are cut out.
    float bands = abs(fract(q.y * 3.2 - age * 0.9 + idx * 0.37) - 0.5) - 0.45;
    float d = max(max(dx, bands / 3.2), max(-q.y, q.y - h)) / SIZE.x;
    float al = mix(1.0, left * p_live * (1.0 - 0.45 * yy), soft);
    float cv = on * step(0.012, hw) * fillw(d, clamp(hw * 2.0 / SIZE.x, 0.02, 1.0)) * al;
    if (cv > cov) {
      cov = cv;
      vec3 base = mix(c0, c1, smoothstep(0.05, 0.85, yy));
      base = mix(c2, base, smoothstep(0.0, 0.3, yy));
      col = inked(base, d * max(1.0, 0.12 / max(hw / SIZE.x, 1e-4)));
    }
  }
  return vec4(col, cov);
}`,
});

/**
 * The film of rain water the heron wades in: a pale oval plate. Soft styles draw it as a faint sky-coloured sheen with
 * a brighter rim; flat styles as a thin solid outline with a few short dashes of reflection inside.
 */
export const wadeFilm = defineShape({
  name: 'wade-film',
  about: 'The oval film of a shallow pool: c0 the rim, c1 the sheen inside, c2 reflection dashes.',
  params: { grow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float soft = step(0.2, EDGE);
  float r = length(uv);
  float k = p_grow;
  float d = r - 0.9 * k;
  float rimD = abs(d) - mix(0.022, 0.012, soft) * step(0.02, k);
  float rim = fillw(rimD, 0.05) * step(0.04, k);
  // Dashes of reflected sky: short horizontal bars at fixed rows inside the plate.
  float dash = 0.0;
  for (int i = 0; i < 3; i++) {
    float fy = -0.35 + 0.35 * float(i);
    vec2 c = vec2(0.12 * sin(float(i) * 2.3 + PLAY * 6.0), fy) * k;
    vec2 e = abs(uv - c) - vec2(0.32 - 0.07 * abs(fy), 0.018) * k;
    float dd = max(e.x, e.y);
    dash = max(dash, fillw(dd, 0.04));
  }
  float body = soft * halo(max(d, 0.0), 0.9) * step(r, 0.9 * k) * 0.45 * (1.0 - 0.7 * r / max(k, 0.01));
  float cv = max(max(rim * mix(1.0, 0.55, soft), dash * mix(1.0, 0.25, soft)), body);
  vec3 col = mix(c1, mix(c1, c0, soft), step(0.0001, rim));
  col = mix(col, c2, step(rim, 0.001) * step(0.001, dash));
  return vec4(col, cv);
}`,
});

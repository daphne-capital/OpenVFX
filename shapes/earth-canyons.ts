// Shapes for a canyon wall in early light: the striped rock face, the warm band of sun sliding down it, and the ledges
// that flare as it crosses them. All three share one quad and one description of the wall (its height, its ledges and
// its rim), so the band and the flares land exactly on the rock. Sizes are in effect units, read through sx and sy (the
// quad's full half-size), so a shrinking quad shrinks what is on it. The wall stands on y = 0; cy is the middle of the
// quad.
import { defineShape } from '../core/define.ts';

const WALL = `
float ledgeY(float k, float x) {
  float gap = (p_hh * 2.0 - 0.3) / (p_n + 1.0);
  float base = (k + 1.0) * gap + 0.15;
  float j = (hash21(vec2(k, floor(PLAY * 89.0))) - 0.5) * 0.5 * gap;
  return base + p_rough * (j + (vnoise(vec2(x * 2.2 + k * 7.3, k * 3.1 + PLAY * 5.0)) - 0.5) * 0.16);
}
float topY(float x) {
  return p_hh * 2.0 - 0.1 + (vnoise(vec2(x * 2.5 + PLAY * 9.0, 1.7)) - 0.5) * (0.1 + 0.3 * p_rough);
}
float wallD(vec2 p) {
  return max(max(abs(p.x) - p_hw, p.y - topY(p.x)), -p.y);
}
`;

const COMMON = { hw: 1.4, hh: 1.8, n: 5, rough: 0.6, sx: 1.5, sy: 1.9, cy: 1.8 };

/**
 * A canyon wall of rock strata: bands of c0 and c1 between ledges, a lit lip of c2 on each ledge, shadow under it, and
 * a ragged rim.
 */
export const canyonWall = defineShape({
  name: 'canyon-wall',
  about: 'A canyon wall hw wide and 2 x hh tall, standing on y = 0, with n ledges: c0 and c1 the strata, c2 the lip of each ledge. rough 0 smooth, 1 ragged.',
  params: { ...COMMON },
  thin: '',
  glsl: `${WALL}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_sx, p_sy) + vec2(0.0, p_cy);
  float s = max(p_sx, p_sy);
  float d = wallD(p) / s;
  float px = PIXEL * p_sy;
  float band = 0.0;
  float above = 99.0;
  float below = 99.0;
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    if (fk < p_n - 0.5) {
      float yk = ledgeY(fk, p.x);
      band += step(yk, p.y);
      if (yk >= p.y) above = min(above, yk - p.y);
      else below = min(below, p.y - yk);
    }
  }
  float odd = mod(band, 2.0);
  float tone = hash21(vec2(band, floor(PLAY * 31.0)));
  vec3 col = mix(c0, c1, odd);
  col = mix(col, mix(c1, c0, odd), 0.25 * tone);
  // Erosion streaks down the face; flat styles step them so they stay flat paint.
  float streak = vnoise(vec2(p.x * 5.0 + band * 3.1, p.y * 0.5));
  if (EDGE < 0.2) streak = floor(streak * 3.0) / 3.0;
  col *= 0.82 + 0.3 * streak;
  // Shadow under each ledge, a lit lip on top of the band below it.
  float shade = EDGE < 0.2 ? step(above, 0.16) * 0.35 : 0.4 * exp(-above * 7.0);
  col *= 1.0 - shade;
  float lip = step(below, max(0.045, 1.0 * px)) * step(0.5, band);
  col = mix(col, c2, lip * 0.85);
  return vec4(inked(col, d), fillw(d, 0.03));
}`,
});

/**
 * One warm stripe of sun on the wall, slanted by `tilt`, centred where `y` says, `w` wide each side, hot (c1) down its
 * middle and c0 at its edges. It lies only on the rock.
 */
export const sunBand = defineShape({
  name: 'sun-band',
  about: 'A slanted band of light across the canyon wall, centre height y, half-width w, slope tilt: c1 hot centre, c0 edges. It draws only on the rock.',
  params: { ...COMMON, y: 4, w: 0.3, tilt: 0.18 },
  thin: '',
  glsl: `${WALL}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_sx, p_sy) + vec2(0.0, p_cy);
  float s = max(p_sx, p_sy);
  if (p_w < 0.01) return vec4(0.0);
  float bd = abs(p.y - p_y - p_tilt * p.x) - p_w;
  float d = max(bd, wallD(p)) / s;
  float mid = abs(p.y - p_y - p_tilt * p.x) / max(p_w, 0.01);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.65, mid));
  return vec4(col, fillw(d, 0.03));
}`,
});

/** The ledges flaring as the stripe crosses them. */
export const ledgeFlares = defineShape({
  name: 'ledge-flares',
  about: 'A bright flare along each ledge of the wall as a stripe centred at y (half-width w, slope tilt) crosses it: c0 the flare, c1 its hot core. strength scales it.',
  params: { ...COMMON, y: 4, w: 0.3, tilt: 0.18, strength: 1 },
  thin: '',
  glsl: `${WALL}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_sx, p_sy) + vec2(0.0, p_cy);
  float s = max(p_sx, p_sy);
  float px = PIXEL * p_sy;
  if (p_w < 0.02 || p_strength <= 0.0) return vec4(0.0);
  float best = 0.0;
  float dmin = 1.0;
  float hot = 0.0;
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    if (fk < p_n - 0.5) {
      float h1 = hash21(vec2(fk, floor(PLAY * 17.0)));
      float h2 = hash21(vec2(fk + 9.0, floor(PLAY * 23.0)));
      float yk = ledgeY(fk, p.x);
      float cx = (h1 - 0.5) * p_hw * 1.3;
      float nr = p_y + p_tilt * cx - ledgeY(fk, cx);
      float f = exp(-nr * nr / (0.09 + 0.6 * p_w * p_w)) * smoothstep(0.02, 0.2, p_w);
      float halfw = p_hw * (0.35 + 0.5 * h2) * (0.5 + 0.5 * f);
      float th = max(0.02 + 0.055 * f * p_strength, 1.0 * px);
      float dk = max(max(abs(p.y - yk) - th, abs(p.x - cx) - halfw), wallD(p) + 0.03);
      float on = step(0.05, f);
      if (on > 0.5 && dk < dmin) { dmin = dk; hot = clamp(f * p_strength, 0.0, 1.0); }
    }
  }
  if (dmin > 0.5) return vec4(0.0);
  vec3 col = mix(c0, c1, hot);
  return vec4(col, fillw(dmin / s, 0.03));
}`,
});

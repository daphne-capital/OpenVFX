import { defineShape } from '../core/define.ts';

/**
 * A row of gunpowder dots on a paper strip. The effect animates `front`, the number of dots that have snapped so far:
 * a dot not yet reached is a plain dot in the first colour; the dot the front has just passed burns hot in the third
 * colour and leaves a scorch of the second colour, darkened, which stays. Sized in units, so the dots keep their size
 * whatever the length of the row.
 */
export const capStrip = defineShape({
  name: 'cap-strip',
  about: 'A row of evenly spaced dots that burn one after another: unfired in c0, burning in c2, scorched in a dark c1.',
  params: { count: 7, gap: 0.3, dot: 0.065, front: 0, hot: 1.5, scorch: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float n = p_count;
  float idx = clamp(floor(q.x / p_gap + n * 0.5), 0.0, n - 1.0);
  vec2 c = vec2((idx + 0.5 - n * 0.5) * p_gap, 0.0);
  float k = SIZE.y;
  float r = length(q - c);
  float fired = p_front - idx;
  float lit = step(0.0, fired);
  // The dot itself, or the hot spot where it went off.
  float hotT = clamp(1.0 - fired / max(p_hot, 0.01), 0.0, 1.0) * lit;
  float swell = 1.0 + 0.9 * hotT;
  float dDot = (r - p_dot * swell) / k;
  float aDot = fillw(dDot, p_dot / k);
  vec3 dotRgb = mix(c0, c2, lit);
  // The scorch it leaves, a dark smudge that grows as the flash dies.
  float sr = min(p_dot * (1.0 + 0.8 * p_scorch), 0.48 * p_gap) * (0.6 + 0.4 * (1.0 - hotT));
  float dSc = (r - sr) / k;
  float aSc = fillw(dSc, sr / k) * lit * 0.9 * step(0.001, p_scorch);
  vec3 scRgb = c1 * 0.3;
  // A fired dot shows the hot spot while it burns, then only the scorch.
  float showDot = mix(1.0, step(0.01, hotT), lit);
  vec3 body = mix(scRgb, dotRgb, showDot * aDot);
  float a = max(aDot * showDot, aSc);
  body = inked(body, mix(dDot, dSc, 1.0 - showDot * step(0.5, aDot)));
  return vec4(body, a);
}`,
});

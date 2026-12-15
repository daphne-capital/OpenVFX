// A shell of panels laid in rings around a centre, locking in one after another from a launch point.
import { defineShape } from '../core/define.ts';

/**
 * Up to three rings of rectangular panels around the centre. c0 is a panel, c1 the flash of a panel that has
 * just locked, c2 the colour a panel dims toward. radius, spacing and thick are fractions of the quad's half-size.
 * fill is how far the building has gone: panel i of a ring locks when fill passes i / count, each ring a little later
 * than the one inside it, and fill 3 means everything has long been in place. dim (0 to 1) darkens panels that have
 * been in place a while and, with hole, punches a window in them. sweep (0 to 1, below 0 for none) is a bright glint
 * travelling once round the shell.
 */
export const panelShell = defineShape({
  name: 'panel-shell',
  about: 'Rings of panels that unfold and lock edge to edge in turn, flash as they lock, then dim and open a window.',
  params: { radius: 0.5, spacing: 0.12, thick: 0.035, count: 18, rows: 2, gap: 0.14, fill: 3, dim: 0, hole: 0.8, dark: 0.6, flash: 1, sweep: -1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = fract(atan(uv.y, uv.x) / 6.2831853);
  float bestD = 1.0;
  vec3 bestC = c0;
  float th = max(p_thick, 1.5 * PIXEL);
  for (int k = 0; k < 3; k++) {
    if (float(k) < p_rows) {
      float rk = p_radius + float(k) * p_spacing;
      float n = p_count + 4.0 * float(k);
      float cell = floor(a * n);
      float local = fract(a * n);
      float idx = cell / n + 0.12 * float(k);
      float age = p_fill - idx;
      float sc = clamp(age * n, 0.0, 1.0);
      float arcLen = 6.2831853 * rk / n;
      float hw = 0.5 * arcLen * (1.0 - p_gap) * sc;
      float h = th * sc;
      vec2 q = vec2(abs(r - rk) - h, abs((local - 0.5) * arcLen) - hw);
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
      d = mix(1.0, d, step(0.001, sc));
      float dimP = p_dim * smoothstep(0.0, 0.5, age);
      float hd = p_hole * dimP * sc;
      vec2 qh = vec2(abs(r - rk) - h * 0.5 * hd, abs((local - 0.5) * arcLen) - hw * 0.6 * hd);
      float dh = length(max(qh, 0.0)) + min(max(qh.x, qh.y), 0.0);
      d = mix(d, max(d, -dh), step(0.03, hd));
      float hot = exp(-max(age, 0.0) * n * 0.45) * p_flash;
      float cen = (cell + 0.5) / n;
      float da = abs(fract(cen - p_sweep + 0.5) - 0.5);
      float sw = exp(-da * da * 140.0) * step(0.0, p_sweep);
      vec3 col = mix(c0, c2, dimP * p_dark);
      col = mix(col, c1, clamp(max(hot, sw * 0.7 * (0.3 + dimP)), 0.0, 1.0));
      if (d < bestD) { bestD = d; bestC = col; }
    }
  }
  return vec4(inked(bestC, bestD * 2.0), fill(bestD));
}`,
});

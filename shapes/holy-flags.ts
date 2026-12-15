// Shapes for a string of prayer flags blown by a gust that runs along it.
import { defineShape } from '../core/define.ts';

/**
 * Every fifth flag of a string, hung from a sagging line and swung out by a gust that runs along the line from the
 * first knot to the last. Work in units: the quad is `SIZE` units across, the line's ends are `top` units above the
 * quad's middle, and the string is `n` flags of `spacing` units each, centred on x = 0. `time` is the seconds into a
 * three second period (the gust reaches flag j at j / `rate` seconds; `gust` scales how hard it blows, live), and `group`
 * says which flags this layer draws (those whose number is `group` modulo 5), so five layers draw five colours. c0 is
 * the cloth, c1 its sunlit hem and the light it catches as it swings out.
 */
export const prayerFlags = defineShape({
  name: 'prayer-flags',
  about: 'A string of cloth flags swung out in turn by a gust running along the line; layer five of these for five colours.',
  params: {
    n: 8, spacing: 0.7, flag: 0.56, time: 0, rate: 9, swing: 1.2, breeze: 0.25, ripple: 1, fray: 0.4, sag: 0.3, top: 0.5, gust: 1, group: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float L = 0.5 * p_n * p_spacing;
  float s = max(p_flag, 0.02);
  float live = step(0.04, p_flag);
  float cell = floor((P.x + L) / p_spacing);
  float best = 9.0;
  float lift = 0.0;
  float pos = 0.0;
  float depth = 0.0;
  float wave = 0.0;
  for (int k = 0; k < 3; k++) {
    float j = cell - float(k);
    float ok = step(0.0, j) * step(j + 0.5, p_n) * (1.0 - step(0.5, abs(mod(j, 5.0) - p_group)));
    float hx = -L + j * p_spacing + 0.5 * (p_spacing - s);
    float mx = hx + 0.5 * s;
    float hy = p_top - p_sag * (1.0 - (mx * mx) / max(L * L, 0.01));
    float dt = p_time - j / p_rate;
    // A quick rise, a drop back and a soft ripple dying away: the snap and the settle.
    float env = dt < 0.0 ? 0.0 : 1.5 * (1.0 - exp(-dt * 16.0)) * exp(-dt * 2.4) * (0.7 + 0.3 * cos(dt * 9.0));
    float brz = p_breeze * (0.55 + 0.45 * sin(12.566371 * p_time / 3.0 + j * 0.9 + PLAY * 6.2831853));
    float al = clamp(brz + p_swing * p_gust * min(env, 1.0), 0.0, 1.38);
    float sn = sin(al);
    float cs = max(cos(al), 0.12);
    vec2 q = vec2(P.x - hx, P.y - hy);
    float d = -q.y / cs;
    float a = q.x - d * sn;
    // A ripple along the hanging length, wider while the gust is on it.
    float amp = p_ripple * (0.3 + 0.7 * min(1.0, env + brz)) * 0.16;
    a += amp * s * (d / s) * sin(9.0 * d / s - 8.37758 * p_time + j * 1.7);
    float dh = s * (1.0 - p_fray * 0.4 * vnoise(vec2(a / s * 13.0 + 3.0, j * 3.1 + PLAY * 9.0)));
    float side = p_fray * 0.05 * s * (vnoise(vec2(d / s * 9.0, j + PLAY * 5.0)) - 0.5);
    float dx = max(-(a + side), a - s - side);
    float dy = max(-d, d - dh);
    float dist = max(dx, dy) * 0.92 * mix(1.0, cs, 0.5);
    dist = mix(9.0, dist, ok * live);
    if (dist < best) { best = dist; lift = min(1.0, al); pos = a / s; depth = d / s; wave = sin(9.0 * d / s - 8.37758 * p_time + j * 1.7); }
  }
  float du = best / max(SIZE.y, 0.05);
  float hem = 1.0 - smoothstep(0.0, 0.16, depth);
  vec3 col = mix(c0, c1, clamp(0.5 * hem + 0.3 * lift + 0.08 * wave * lift, 0.0, 0.8));
  return vec4(inked(col, du), fill(du));
}`,
});

/**
 * The line the flags hang from: a sagging cord with a knot at each flag. Same units as prayerFlags: `half` is half the
 * line's length, `top` the height of its ends above the quad's middle.
 */
export const flagLine = defineShape({
  name: 'flag-line',
  about: 'A sagging cord with a knot at the top corner of every flag.',
  params: { n: 8, spacing: 0.7, flag: 0.56, sag: 0.3, top: 0.5, width: 0.03, over: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float L = 0.5 * p_n * p_spacing;
  float px = max(PIXEL * SIZE.y, 0.7071 * length(fwidth(P)));
  float w = max(p_width * 0.5, 0.8 * px);
  float x = clamp(P.x, -L - p_over, L + p_over);
  float y = p_top - p_sag * (1.0 - (x * x) / max(L * L, 0.01));
  float d = length(vec2(P.x - x, P.y - y)) - w;
  // A knot where each flag is tied on.
  float cell = floor((P.x + L) / p_spacing);
  float kx = -L + cell * p_spacing + 0.5 * (p_spacing - p_flag);
  float mx = kx + 0.5 * p_flag;
  float ky = p_top - p_sag * (1.0 - (mx * mx) / max(L * L, 0.01));
  float knot = (length(vec2(P.x - kx, P.y - ky)) - w * 2.2) * step(0.0, cell) * step(cell + 0.5, p_n) + 9.0 * (1.0 - step(0.0, cell) * step(cell + 0.5, p_n));
  float dd = min(d, knot);
  return vec4(c0, fill(dd / max(SIZE.y, 0.05)));
}`,
});

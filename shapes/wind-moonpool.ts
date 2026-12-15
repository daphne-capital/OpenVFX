// Shape for the moonpool: a tilted forest pool, the moon's reflection, the rings a pebble sends over it and the
// reeds round its bank. One shader draws all four, so the rings can slice the reflection and shake the reeds with the
// same wave; each layer asks for one `part`.
import { defineShape } from '../core/define.ts';

/**
 * Pool coordinates P = (x, y / tilt) make the tilted pool a circle of `radius`. The ripple is a packet of waves behind
 * `front`, `lambda` apart, `rings` long. Part 0 is the pool, 1 the moon (cut into slices where the waves are), 2 the
 * crests, 3 the reeds (which lean with the wave that reaches the bank). Colours: c0, c1, c2 are given per part.
 */
export const moonpool = defineShape({
  name: 'moonpool',
  about: 'A tilted pool with a reflected moon, widening ripple rings that slice it, and reeds on the bank. part: 0 pool, 1 moon, 2 rings, 3 reeds.',
  params: {
    part: 0, radius: 0.78, tilt: 0.5, lambda: 0.16, rings: 4, front: 0, amp: 0, mx: 0.3, my: 0.2, moonR: 0.2,
    reedN: 14, reedH: 0.2, lineW: 0.025,
  },
  glsl: `float poolD(vec2 P, float rad) {
  float r = length(P);
  vec2 g = vec2(P.x, P.y / p_tilt) / max(r, 0.0001);
  return (r - rad) / max(length(g), 0.05);
}
float packet(float s) {
  float lead = smoothstep(0.0, 0.4, s);
  float tail = 1.0 - smoothstep(max(p_rings - 1.5, 0.2), p_rings, s);
  return lead * tail;
}
vec4 shape(vec2 uv) {
  float a = p_radius;
  float k = 0.5 * (1.0 + p_tilt);
  float crisp = 1.0 - smoothstep(0.1, 0.3, EDGE);
  vec2 P = vec2(uv.x, uv.y / p_tilt);
  float r = length(P);
  float dPool = poolD(P, a);
  float amp = clamp(p_amp, 0.0, 1.6);
  float lw = max(p_lineW, 1.1 * PIXEL);

  if (p_part < 0.5) {
    // The pool: a body in the second colour, a bright bank line, the first colour's glow near the bank.
    float bodyA = mix(1.0, 0.74, EDGE);
    float rimT = smoothstep(a * 0.55, a, r);
    vec3 body = mix(c0, c1, 0.35 * rimT);
    float dRim = abs(dPool + 0.014) - lw * 0.35;
    float rimA = fillw(dRim, 0.1);
    vec3 col = mix(inked(body, dPool), c1, rimA);
    return vec4(col, max(fill(dPool) * bodyA, rimA));
  }

  float s = (p_front - r) / p_lambda;
  float win = packet(s);
  vec2 dir = P / max(r, 0.0001);
  float wave = sin(6.2831853 * s) * win * amp * (1.0 - 0.45 * clamp(r / a, 0.0, 1.2));
  vec2 M = vec2(p_mx, p_my);
  float inside = fill(dPool + 0.012);

  if (p_part < 1.5) {
    // The reflection, pushed about by the wave and cut into slices where the wave is.
    vec2 Pm = P - dir * wave * 0.45 * p_lambda;
    float dm = (length(Pm - M) - p_moonR) * k;
    float env = clamp(amp, 0.0, 1.0) * step(0.0, s) * (1.0 - smoothstep(p_rings - 1.0, p_rings - 0.2, s));
    float band = smoothstep(-0.2, 0.3, cos(6.2831853 * s));
    float cut = env * (1.0 - band);
    cut = mix(cut, step(0.5, cut), crisp);
    float lit = fill(dm) * (1.0 - cut);
    float haloA = EDGE * 0.4 * halo(max(dm, 0.0), 0.3 + p_moonR) * (1.0 - 0.8 * env);
    float t = smoothstep(0.0, p_moonR, length(Pm - M));
    vec3 col = inked(mix(c1, c0, t), dm);
    // A little of the second ring colour where the moon is hit hardest: the slices glow at their edges.
    col = mix(col, c1, 0.5 * env * (1.0 - band) * EDGE);
    return vec4(col, max(lit, haloA) * inside);
  }

  if (p_part < 2.5) {
    // The ring crests: lines where the wave peaks, hot over the moon and at the leading edge.
    float f = fract(s - 0.25);
    float dn = min(f, 1.0 - f) * p_lambda;
    float w = max(lw * (0.45 + 0.55 * clamp(amp, 0.0, 1.0)) * (1.0 - 0.45 * smoothstep(0.0, p_rings, s)), 0.9 * PIXEL);
    float dC = (dn - w * 0.5) * k;
    float cover = fillw(dC, 0.1);
    float w2 = mix(win, step(0.3, win), crisp);
    float onMoon = 1.0 - smoothstep(p_moonR * 0.8, p_moonR * 2.2, length(P - M));
    vec3 col = mix(c0, c2, smoothstep(0.6, p_rings, s) * 0.95);
    col = mix(col, c1, 0.5 * onMoon);
    return vec4(col, cover * w2 * inside * smoothstep(0.02, 0.12, amp));
  }

  // The reeds: two rows of blades on the back and front bank. The wave that reaches the bank leans them.
  float N = max(p_reedN, 1.0);
  float cw = 2.0 * a / N;
  float base = floor((uv.x + a) / cw);
  float se = (p_front - a) / p_lambda;
  float lean = sin(6.2831853 * se) * packet(se) * amp * 0.5;
  float bestD = 10.0;
  vec3 bestC = c0;
  for (int row = 0; row < 2; row++) {
    float sgn = row == 0 ? 1.0 : -1.0;
    float rowH = row == 0 ? 1.0 : 0.55;
    for (int o = -1; o <= 1; o++) {
      float i = base + float(o);
      float valid = step(0.0, i) * step(i, N - 1.0);
      float h1 = hash21(vec2(i, 7.0 + float(row) * 13.0));
      float h2 = hash21(vec2(i * 1.7, 3.0 + float(row) * 5.0));
      float bx = -a + (i + 0.5 + (h1 - 0.5) * 0.7) * cw;
      float by = sgn * p_tilt * sqrt(max(a * a - bx * bx, 0.0));
      float hgt = p_reedH * (0.45 + 0.7 * h2) * rowH;
      float sway = (h2 - 0.5) * 0.05 + lean * 0.11 * (0.6 + h1) + sin(6.2831853 * (U * 2.0 + h1)) * 0.012;
      vec2 b = vec2(bx, by);
      vec2 ba = vec2(sway, hgt);
      vec2 pa = uv - b;
      float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      float hw = max(0.3 * lw, 0.8 * PIXEL);
      float d = length(pa - ba * hh) - mix(hw, hw * 0.25, hh) + (1.0 - valid) * 10.0;
      // Seed heads on some of the reeds: a dark oval near the tip.
      vec2 hc = pa - ba * 0.86;
      float dh = (length(vec2(hc.x, hc.y * 0.42)) - hw * 1.5) + (1.0 - valid) * 10.0 + step(h1, 0.5) * 10.0;
      float pick = step(d, bestD);
      bestC = mix(bestC, mix(c1, c0, hh), pick);
      bestD = min(bestD, d);
      float pickH = step(dh, bestD);
      bestC = mix(bestC, c2, pickH);
      bestD = min(bestD, dh);
    }
  }
  return vec4(inked(bestC, bestD), fillw(bestD, 0.05));
}`,
});

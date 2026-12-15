// A painted band that a moving light lifts out of stone: Greek key, braided wave or a chain of rosettes.
import { defineShape } from '../core/define.ts';

/**
 * A row of painted ornament revealed by a light that grazes it. `reveal` is where the light touches the band (-1 the
 * left end of the quad, 1 the right), `win` how far ahead of that the paint begins to show, and `trail` how far
 * behind it the paint stays lit; both in quad halves. `life` multiplies everything (a share, 0 for none). The
 * ornament is `kind` 0 (a Greek key: a line with hooked turns), 1 (two braided waves) or 2 (a chain of discs on a
 * thread). `cells` is how many repeats span the quad and `line` the half-width of the line, in the quad's half-heights.
 * Flat themes draw it as solid lines that thin and shrink away instead of fading.
 */
export const paintedHem = defineShape({
  name: 'painted-hem',
  about: 'A band of Greek ornament (key, braided wave or rosette chain) shown only where a light has just touched it: c0 the paint, c1 its lit centre.',
  params: { kind: 0, cells: 6, line: 0.1, reveal: -1, win: 0.3, trail: 0.5, life: 1 },
  glsl: `float hemSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float asp = max(ASPECT, 0.1);
  vec2 P = vec2(uv.x * asp, uv.y);
  float cw = 2.0 * asp / max(p_cells, 1.0);
  float lx = mod(P.x + asp, cw) - cw * 0.5;
  float lw = p_line;
  float sd;
  if (p_kind < 0.5) {
    // Greek key: rails above and below, a wall, and a hook turning inwards.
    float K = min(cw, 1.2);
    vec2 k = vec2(lx, P.y) / K + 0.5;
    float r0 = 0.5 - 0.5 * cw / K;
    float r1 = 0.5 + 0.5 * cw / K;
    float d = hemSeg(k, vec2(r0, 0.0), vec2(r1, 0.0));
    d = min(d, hemSeg(k, vec2(r0, 1.0), vec2(r1, 1.0)));
    d = min(d, hemSeg(k, vec2(0.0, 0.0), vec2(0.0, 1.0)));
    d = min(d, hemSeg(k, vec2(0.8, 1.0), vec2(0.8, 0.25)));
    d = min(d, hemSeg(k, vec2(0.8, 0.25), vec2(0.25, 0.25)));
    d = min(d, hemSeg(k, vec2(0.25, 0.25), vec2(0.25, 0.7)));
    d = min(d, hemSeg(k, vec2(0.25, 0.7), vec2(0.55, 0.7)));
    sd = d * K - lw;
  } else if (p_kind < 1.5) {
    // Two braided waves, half a turn apart.
    float amp = 0.38;
    float ph = 6.2831853 * P.x / (cw * 0.6);
    float d1 = abs(P.y - amp * sin(ph)) * 0.8;
    float d2 = abs(P.y + amp * sin(ph)) * 0.8;
    sd = min(d1, d2) - lw;
  } else {
    // Rosette chain: a disc in each cell on a thread.
    float r = min(0.26 * cw, 0.55);
    float disc = length(vec2(lx, P.y)) - r;
    float thread = abs(P.y) - lw * 0.7;
    sd = min(disc, thread);
  }

  // The light: full where it touches (reveal), ramping off ahead of it over win, and dying away behind it.
  float x = uv.x;
  float behind = exp(-max(p_reveal - x, 0.0) / max(p_trail, 0.01));
  float ahead = 1.0 - smoothstep(p_reveal, p_reveal + max(p_win, 0.01), x);
  float lit = behind * ahead * p_life * (1.0 - smoothstep(0.86, 0.96, abs(x)));
  float isFlat = EDGE < 0.2 ? 1.0 : 0.0;
  float shown = isFlat > 0.5 ? step(0.3, lit) : lit;
  // A flat style thins the line as the light leaves it, rather than fading it.
  float thin = isFlat > 0.5 ? clamp(lit * 1.5, 0.0, 1.0) : 1.0;
  float d = sd + lw * (1.0 - thin);
  float cover = fill(d) * shown;
  float hot = smoothstep(0.6, 1.0, lit) * 0.7;
  return vec4(mix(c0, c1, hot), cover);
}`,
});

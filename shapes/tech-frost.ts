// Shapes for tech.generation-ships: frost growing in feathered fans over a round pod window, and the pale sleeper
// behind it. Colour only through c0, c1, c2 (the layer's roles).
import { defineShape } from '../core/define.ts';

/**
 * Frost on a round window: feathered fans that grow inward from the rim (a spine with herringbone branches), and a
 * milky haze between them. c0 is the bright tip of the crystals, c1 the haze, c2 the body of the crystals.
 * Soft themes lay the haze as a see-through film; flat ones (EDGE under 0.2) stipple it with dots that swell as the
 * frost thickens, because a flat theme has no see-through paint inside a shader.
 * radius is the window's radius as a fraction of the quad's half-size; cover is how far the haze has reached
 * (0 clear glass, 1 the whole window); grow how much of its length each fan has grown; thick how heavy the
 * crystals have become; fans the number of nucleation sites on the rim; reach the fans' length as a share of the
 * radius; cell the spacing of the branches; haze the strength of the film.
 */
export const frostPane = defineShape({
  name: 'frost-pane',
  about: 'Feathered frost fans growing inward from the rim of a round window, with a milky haze between them.',
  params: { radius: 0.78, cover: 1, grow: 1, thick: 1, fans: 9, reach: 1, cell: 0.07, haze: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float R = p_radius;
  float r = length(uv);
  float depth = clamp((R - r) / R, 0.0, 1.0);
  float inside = fill(r - R);
  float N = clamp(floor(p_fans + 0.5), 3.0, 16.0);
  float turn = atan(uv.y, uv.x) / 6.2831853 + 0.5;
  float cellId = floor(turn * N);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float wl = max(0.016 * p_thick * (0.6 + 0.8 * p_cell / 0.07), 1.6 * px);
  float sinT = 0.78, cosT = 0.62;
  float best = 1.0;
  float tipMix = 0.0;
  for (int k = -1; k <= 1; k++) {
    float ci = cellId + float(k);
    float cw = mod(ci, N);
    float h1 = hash21(vec2(cw + 1.0, floor(PLAY * 97.0)));
    float h2 = hash21(vec2(cw * 1.7 + 3.0, floor(PLAY * 53.0) + 5.0));
    float th = ((ci + 0.15 + 0.7 * h1) / N - 0.5) * 6.2831853;
    vec2 radial = vec2(cos(th), sin(th));
    vec2 site = R * radial;
    vec2 inward = rot2((h2 - 0.5) * 0.7) * (-radial);
    vec2 q = uv - site;
    float a = dot(q, inward);
    float bp = abs(dot(q, vec2(-inward.y, inward.x)));
    float L = max(p_reach * R * (0.55 + 0.6 * h2) * p_grow, 0.0001);
    float f = clamp(a / L, 0.0, 1.0);
    float w = wl * (1.0 - 0.55 * f);
    float t = (bp * cosT - a * sinT) / (p_cell * sinT);
    float dl = abs(fract(t + 0.5) - 0.5) * p_cell * sinT;
    float bmax = 0.78 * L * pow(1.0 - f, 0.8) * (0.7 + 0.3 * h1);
    float dBranch = max(max(dl - w * 0.8, (bp - bmax) * 0.7), max(a - L, -a - 0.02));
    float dSpine = max(max(bp - w * 1.5, a - L), -a - 0.02);
    float d = min(dBranch, dSpine);
    if (d < best) { best = d; tipMix = f; }
  }
  float dC = best;
  float n = fbm(uv * 3.2 + PLAY * 9.0);
  float hz = p_cover * 1.15 - depth * 0.95 + 0.42 * (n - 0.5) + 0.25 * halo(max(dC, 0.0), 0.22);
  float lit = clamp(0.25 + 0.75 * tipMix + 0.3 * (1.0 - depth), 0.0, 1.0) * (EDGE > 0.2 ? 1.0 : 0.35);
  vec3 crystal = mix(c2, c0, lit);
  float aC = fillw(dC, 0.07) * inside * step(0.02, p_grow);
  float aH;
  if (EDGE > 0.2) {
    aH = smoothstep(0.0, 0.3, hz) * p_haze * inside;
  } else {
    float g = 15.0;
    vec2 f2 = fract(uv * g) - 0.5;
    float rad = 0.34 * clamp(hz * 2.2, 0.0, 1.0);
    aH = fillw((length(f2) - rad) / g, 0.2) * inside * step(0.02, hz) * step(0.25, p_haze);
  }
  float aOut = aC + aH * (1.0 - aC);
  vec3 col = (crystal * aC + c1 * aH * (1.0 - aC)) / max(aOut, 0.0001);
  return vec4(col, aOut);
}`,
});

/**
 * A sleeper seen through glass: a head on a pair of shoulders, closed eyes and a mouth. blur 0 is clear; at 1 the
 * features are gone and only a pale soft oval is left (in flat themes the features switch off past 0.5 and the
 * oval stays hard). c0 is the skin, c1 the features, c2 the covers.
 */
export const sleeperFace = defineShape({
  name: 'sleeper-face',
  about: 'A sleeper behind glass: head, shoulders, closed eyes; blur turns it into a pale oval.',
  params: { blur: 0, tilt: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_tilt) * (uv - vec2(0.0, 0.05));
  float dHead = (length(q / vec2(0.3, 0.4)) - 1.0) * 0.3;
  vec2 s = uv - vec2(0.0, -0.5);
  float dBody = (length(s / vec2(0.55, 0.24)) - 1.0) * 0.24;
  float soft = EDGE > 0.2 ? p_blur * 0.12 : 0.0;
  float aBody = 1.0 - smoothstep(-0.04 - soft, 0.02 + soft, dBody);
  float aHead = 1.0 - smoothstep(-0.04 - soft, 0.02 + soft, dHead);
  if (EDGE <= 0.2) { aBody = fill(dBody); aHead = fill(dHead); }
  float feat = EDGE > 0.2 ? 1.0 - p_blur : step(p_blur, 0.5);
  float ex = abs(q.x) - 0.12;
  float lid = stroke(length(vec2(ex, (q.y - 0.07) * 3.2)) - 0.075, 0.012) * step(q.y, 0.075);
  float mouth = stroke(length(vec2(q.x * 1.6, (q.y + 0.2) * 3.6)) - 0.08, 0.011) * step(q.y, -0.195);
  float nose = stroke(q.x, 0.009) * step(abs(q.y + 0.05), 0.075);
  float marks = clamp(lid + mouth + nose, 0.0, 1.0) * feat;
  vec3 head = mix(c0, c1, marks * 0.8);
  vec3 col = mix(c2, head, aHead);
  float a = max(aHead, aBody);
  return vec4(col, a);
}`,
});

/**
 * The rim of a round window: a crisp metal ring (c0 outside, c1 inside) with a soft halo of c0 outside it in soft
 * themes. radius and width are fractions of the quad's half-size. Unlike the shared ring, its edge stays sharp.
 */
export const podRim = defineShape({
  name: 'pod-rim',
  about: 'A crisp ring with a faint halo outside it, for the frame of a window.',
  params: { radius: 0.83, width: 0.09, halo: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = abs(r - p_radius) - p_width * 0.5;
  float body = fillw(d, 0.08);
  float lit = EDGE * 0.5 * p_halo * halo(max(d, 0.0), 0.12);
  float a = max(body, lit);
  vec3 col = mix(c1, c0, step(p_radius, r) * 0.7 + 0.3 * smoothstep(-p_width * 0.5, p_width * 0.5, r - p_radius));
  return vec4(col, a);
}`,
});

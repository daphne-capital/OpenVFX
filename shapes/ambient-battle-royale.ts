// Shapes for a standing storm front: an advancing wall of cloud and rain with an overhanging shelf and banked domes,
// and the organic patchy shadow it casts on the ground ahead of it. Both loop seamlessly on whole cycles per period.
import { defineShape } from '../core/define.ts';

/**
 * A wall of storm seen from the side, standing on the floor at the bottom of its quad. uv.x runs across the wall,
 * uv.y from the floor (-1) to the top of the quad (1). `edge` is where the leading face stands at the floor,
 * `rise` the height the crest reaches as a share of the quad, `lean` how far the overhanging shelf juts forward,
 * `rag` the height of the rolling cloud billows along the top and face, `flow` the whole cycles per period the waves
 * and cloud roll forward, `rain` the strength of the falling streaks, `fall` the whole cycles per period the streaks
 * fall, `murk` how grey it is, `dense` how solid its body is and `slant` how far the streaks lean.
 * c0 is the main cloud body, c1 the deep storm belly, c2 the backlit crest and leading rim.
 */
export const stormWall = defineShape({
  name: 'storm-wall',
  about: 'An advancing storm wall with billowing thunderhead domes, overhanging leading shelf and rain curtains; c0 body, c1 belly, c2 crest.',
  params: { edge: 0.4, rise: 0.78, lean: 1, rag: 1, flow: 1, rain: 1, fall: 3, murk: 0.2, dense: 0.85, slant: 0.22 },
  glsl: `float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}
float wallTop(float x, float ph) {
  float tail = smoothstep(-0.95, -0.05, x);
  float lobe = abs(sin(x * 3.1 - ph * 0.5 + PLAY * 5.0)) * 0.55 + abs(sin(x * 6.2 - ph + PLAY * 9.0)) * 0.30 + sin(x * 13.0 - ph * 2.0 + PLAY * 15.0) * 0.15;
  float dome = p_rise * (0.52 + 0.48 * tail);
  float topH = dome + p_rag * 0.105 * (lobe - 0.32) * (0.45 + 0.55 * tail) * smoothstep(0.0, 0.25, p_rise);
  return clamp(topH, 0.0, 0.96) * 2.0 - 1.0;
}
float wallFace(float h, float ph) {
  float roll = sin(h * 7.0 - ph + PLAY * 3.0) * 0.6 + sin(h * 14.0 - ph * 2.0 + PLAY * 5.0) * 0.4;
  float shelf = p_lean * 0.23 * smoothstep(0.08, 0.80, h);
  return p_edge + shelf + p_rag * 0.04 * roll * (0.25 + h);
}
vec4 shape(vec2 uv) {
  float soft = clamp(EDGE, 0.0, 1.0);
  float ph = 6.2831853 * U * p_flow;
  float h = uv.y * 0.5 + 0.5;
  float face = wallFace(h, ph);
  float topY = wallTop(uv.x, ph);
  float leftX = -0.90 + 0.16 * h * h + p_rag * 0.03 * sin(h * 6.0 + ph + PLAY * 4.0);
  float dHoriz = smax((uv.x - face) * 0.85, (leftX - uv.x) * 0.85, 0.12);
  float dVert = smax(uv.y - topY, -0.94 - uv.y, 0.08);
  float d = smax(dHoriz, dVert, 0.16);
  float cover = fill(d);

  // Cloud field: two samples one period apart so the slow forward roll closes seamlessly.
  vec2 q = vec2(uv.x * ASPECT * 1.25, uv.y * 1.8) + PLAY * 13.0;
  float roll = 2.8 * p_flow;
  float n = mix(fbm(q - vec2(U * roll, 0.0)), fbm(q - vec2((U - 1.0) * roll, 0.0)), U);

  // Slanted internal rain curtains under the storm belly.
  float colw = max(0.055, PIXEL * 3.0);
  float cx = (uv.x + uv.y * p_slant) / colw;
  float id = floor(cx);
  float rnd = hash21(vec2(id, 3.7));
  float rnd2 = hash21(vec2(id, 8.1));
  float dash = fract(uv.y * (1.5 + rnd) + rnd2 + U * p_fall);
  float lane = abs(fract(cx) - 0.5);
  float width = mix(0.15, 0.26, step(soft, 0.5)) + 0.08 * clamp(p_rain, 0.0, 2.0);
  float belowShelf = 1.0 - smoothstep(0.54, 0.82, h);
  float streak = step(lane, width) * step(dash, 0.36) * step(rnd, clamp(0.25 + 0.45 * p_rain, 0.0, 1.0)) * clamp(p_rain, 0.0, 1.0) * belowShelf;
  streak = mix(streak * 0.65, streak * 0.85, step(soft, 0.5));

  // Colour zones: deep belly c1 below, swirling body c0 in the middle, bright crest and leading shelf rim c2.
  float frontProx = smoothstep(face - 0.55, face - 0.05, uv.x);
  float t = clamp(smoothstep(0.05, 0.82, h) * 0.72 + (n - 0.5) * 0.85 + frontProx * 0.18, 0.0, 1.0);
  t = mix(floor(t * 3.0 + 0.5) / 3.0, t, soft);
  vec3 body = mix(mix(c1, c0, smoothstep(0.0, 0.52, t)), c2, smoothstep(0.58, 1.0, t) * 0.85);
  float inside = -d;
  float rim = (1.0 - smoothstep(0.02, 0.22, inside)) * smoothstep(0.12, 0.85, h) * (0.45 + 0.55 * frontProx);
  float rimFlat = step(inside, 0.12 + 0.04 * p_rag) * smoothstep(0.15, 0.45, h) * (0.4 + 0.6 * frontProx);
  vec3 col = mix(body, c2, mix(rimFlat, rim, soft) * 0.92);
  col = mix(col, mix(c0, c2, 0.55), streak * 0.72);
  float grey = col.r * 0.2126 + col.g * 0.7152 + col.b * 0.0722;
  col = mix(col, vec3(grey * 0.9), p_murk * 0.78);

  float foot = mix(1.0, smoothstep(0.0, 0.09, h), soft);
  float body_a = mix(1.0, p_dense * (0.5 + 0.65 * n + 0.3 * streak), soft);
  float a = cover * foot * clamp(body_a, 0.0, 1.0);
  return vec4(inked(col, d), a);
}`,
});

/**
 * The shade a storm front throws on the ground: an organic tapered pool with a ragged leading border that creeps.
 * `front` is where the border stands in uv.x, `reach` how raggedly far it runs on, `flow` the whole cycles per period
 * of that border. c0 is the lit leading fringe, c1 the deep shade.
 */
export const stormShade = defineShape({
  name: 'storm-shade',
  about: 'An organic patch of shade on the floor with a creeping ragged border; c0 the fringe, c1 the shade.',
  params: { front: 0.2, reach: 0.3, flow: 1, murk: 0.2 },
  glsl: `float smaxS(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}
vec4 shape(vec2 uv) {
  float soft = clamp(EDGE, 0.0, 1.0);
  float ph = 6.2831853 * U * p_flow;
  float wob = sin(uv.y * 5.0 - ph + PLAY * 6.0) * 0.55 + sin(uv.y * 11.0 - ph * 2.0 + PLAY * 3.0) * 0.45;
  float yCurve = uv.y * uv.y;
  float xe = p_front + p_reach * (0.45 + 0.55 * wob) - 0.16 * yCurve;
  float xl = -0.90 + 0.18 * yCurve;
  float dX = max(uv.x - xe, xl - uv.x) * 0.7;
  float dY = abs(uv.y) - 0.80;
  float d = smaxS(dX, dY, 0.22);
  float cover = fill(d);
  float depth = clamp(-d / 0.42, 0.0, 1.0);
  float lit = mix(step(depth, 0.38), 1.0 - smoothstep(0.0, 0.55, depth), soft);
  vec3 col = mix(c1, c0, lit * 0.85);
  float grey = col.r * 0.2126 + col.g * 0.7152 + col.b * 0.0722;
  col = mix(col, vec3(grey * 0.9), p_murk * 0.78);
  float a = cover * mix(1.0, 0.38 + 0.62 * depth, soft);
  return vec4(inked(col, d), a);
}`,
});

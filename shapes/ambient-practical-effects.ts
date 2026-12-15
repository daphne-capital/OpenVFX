// Shapes for a miniature harbour seen through a tilt-shift lens: a slab of water, a pier, toy boats and a veil of
// haze. All of them share one focus band: a strip (`fy` the middle's distance from the scene centre, `fh` its half
// width, `fall` how far the blur takes to build up past it, `tilt` its turn in radians) that is sharp inside and
// softens past its edges. Each shape works out the blur for its own pixels from the same four numbers, so water,
// pier and boats always agree on what is in focus. Soft styles really blur (soft edges, a pale haze); flat styles
// cannot, so they drop fine detail past the band and tint it pale instead.
import { defineShape } from '../core/define.ts';

const BAND = { fy: 0, fh: 0.35, fall: 0.8, tilt: 0 };

/** How out of focus a point of the scene is: 0 inside the band, 1 well past it. GLSL twin of `blurAt` in the effect. */
const BLUR = `float blurOf(vec2 w) {
  float dist = w.y * cos(p_tilt) - w.x * sin(p_tilt) - p_fy;
  return smoothstep(p_fh, p_fh + p_fall, abs(dist));
}
float farSide(vec2 w) {
  return step(0.0, w.y * cos(p_tilt) - w.x * sin(p_tilt) - p_fy);
}`;

/** The slab of harbour water: wave lines that are crisp in the band and melt into pale haze beyond it. c0 the near water, c2 the shallows far away, c1 wave crests and haze. */
export const harborWater = defineShape({
  name: 'harbor-water',
  about: 'A rounded slab of water with wave lines, sharp in a tilted focus band and hazy past it.',
  params: { ...BAND, hw: 2.1, hh: 1.3, rows: 5, scroll: 1, haze: 0.7 },
  glsl: `${BLUR}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float b = blurOf(q);
  float far = farSide(q);
  float hard = step(EDGE, 0.2);
  vec2 dd = abs(q) - vec2(p_hw, p_hh) + 0.18;
  float d = (length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - 0.18) / SIZE.x;
  float v = q.y * p_rows + 0.3 * sin(q.x * 1.6 + U * 6.2831853) - U * p_scroll;
  float f = abs(fract(v) - 0.5);
  float soft = 0.03 + b * 0.45;
  float line = smoothstep(0.4 - soft, 0.4, f) * pow(1.0 - b, 1.6);
  float stiff = step(0.4, f) * (1.0 - step(0.35, b));
  line = mix(line, stiff, hard);
  vec3 col = mix(c0 * 0.8, c2, smoothstep(-p_hh * 0.7, p_hh, q.y) * 0.85);
  col = mix(col, c1, line * 0.55);
  float veil = p_haze * b * mix(0.2, 0.65, far);
  float flatVeil = p_haze * step(0.35, b) * far * 0.55;
  col = mix(col, c1, mix(veil, flatVeil, hard));
  return vec4(inked(col, d), fill(d));
}`,
});

/** A jetty along the far side of the harbour: a deck on posts of uneven height. c0 timber, c1 haze. */
export const harborPier = defineShape({
  name: 'harbor-pier',
  about: 'A jetty on posts that goes soft and pale when it is out of the focus band.',
  params: { ...BAND, oy: 1, hw: 2.1, haze: 0.7 },
  glsl: `${BLUR}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 w = q + vec2(0.0, p_oy);
  float b = blurOf(w);
  float hard = step(EDGE, 0.2);
  vec2 dk = abs(q - vec2(0.0, 0.08)) - vec2(p_hw * 0.94, 0.05);
  float dDeck = length(max(dk, 0.0)) + min(max(dk.x, dk.y), 0.0);
  float cell = floor(q.x / 0.55);
  float pc = (cell + 0.5) * 0.55;
  float len = 0.1 + 0.12 * hash21(vec2(cell, 3.0));
  vec2 pk = abs(vec2(q.x - pc, q.y - 0.03 + len * 0.5)) - vec2(0.045, len * 0.5 + 0.05);
  float dPost = length(max(pk, 0.0)) + min(max(pk.x, pk.y), 0.0);
  float d = min(dDeck, dPost);
  float blurW = 0.012 + b * 0.16;
  float cov = mix(1.0 - smoothstep(-blurW, blurW, d), step(d, 0.0), hard);
  vec3 col = mix(c0 * 0.7, c0, step(0.0, dPost - dDeck));
  col = mix(col, c1, p_haze * b * 0.5);
  float dn = d / SIZE.x;
  return vec4(mix(inked(col, dn), col, step(0.35, b)), cov * (1.0 - 0.3 * b));
}`,
});

/** A toy boat seen side-on, bow to +x (dir 1) or -x (dir -1). c0 hull, c1 cabin, c2 stripe and funnel. */
export const toyBoat = defineShape({
  name: 'toy-boat',
  about: 'A toy boat: hull, cabin, funnel and stripe; soft and pale when out of focus, plain colour in flat styles.',
  params: { blur: 0, dir: 1, haze: 0.7 },
  glsl: `vec4 shape(vec2 uv0) {
  // The boat fills 0.7 of its quad, leaving room for the blur.
  vec2 uv = uv0 * 1.4;
  float hard = step(EDGE, 0.2);
  float x = uv.x * p_dir;
  // Hull: wider at the deck than at the keel, with a pointed bow.
  float hy = clamp((uv.y + 0.6) / 0.5, 0.0, 1.0);
  float hullHalf = mix(0.55, 0.9, hy) - 0.4 * smoothstep(0.35, 0.95, x);
  float dHull = max(abs(x) - hullHalf, abs(uv.y + 0.35) - 0.25);
  vec2 ck = abs(vec2(x + 0.25, uv.y - 0.12)) - vec2(0.33, 0.2);
  float dCabin = length(max(ck, 0.0)) + min(max(ck.x, ck.y), 0.0);
  vec2 fk = abs(vec2(x + 0.28, uv.y - 0.55)) - vec2(0.09, 0.14);
  float dFun = length(max(fk, 0.0)) + min(max(fk.x, fk.y), 0.0);
  float d = min(dHull, min(dCabin, dFun));
  float w = 0.012 + p_blur * 0.4;
  float cov = mix(1.0 - smoothstep(-w, w, d), step(d, 0.0), hard);
  float detail = 1.0 - hard * step(0.35, p_blur);
  vec3 col = c0;
  col = mix(col, c2, step(abs(uv.y + 0.2), 0.05) * step(dHull, 0.0) * detail);
  col = mix(col, c1, step(dCabin, 0.0) * detail);
  col = mix(col, c2, step(dFun, 0.0) * detail);
  col = mix(col, c1, p_haze * p_blur * 0.45);
  return vec4(mix(inked(col, d), col, step(0.35, p_blur)), cov * (1.0 - 0.3 * p_blur));
}`,
});

/**
 * A veil of haze over the far side of the harbour. Soft styles get a pale gradient; flat styles get a few thin mist
 * strips, so nothing is half see-through. c0 is the haze.
 */
export const harborHaze = defineShape({
  name: 'harbor-haze',
  about: 'Pale haze over the out-of-focus far side of the focus band; thin mist strips in flat styles.',
  params: { ...BAND, hw: 2.1, hh: 1.3, haze: 0.7 },
  glsl: `${BLUR}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float b = blurOf(q);
  float far = farSide(q);
  float hard = step(EDGE, 0.2);
  vec2 dd = abs(q) - vec2(p_hw, p_hh) + 0.18;
  float d = (length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - 0.18) / SIZE.x;
  float soft = p_haze * 0.55 * b * far;
  float wave = q.y * 3.1 + 0.35 * sin(q.x * 0.9 + U * 6.2831853);
  float strip = step(0.88, fract(wave)) * step(0.75, b) * far * step(0.2, p_haze);
  return vec4(c0, mix(soft, strip, hard) * fill(d));
}`,
});

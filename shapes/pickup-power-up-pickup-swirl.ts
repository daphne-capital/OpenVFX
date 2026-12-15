// Shapes for pickup.power-up-pickup-swirl: faceted spinning tidewheel charm, orbital swirl halo, and floor tile pad.
import { defineShape } from '../core/define.ts';

/**
 * A faceted spinning tidewheel charm whose curved vanes catch a sweeping glint in turn.
 * c0 is the lit facet face, c1 the shaded bevel groove, and c2 the bright sweeping glint and central hub jewel.
 */
export const tidewheelCharm = defineShape({
  name: 'tidewheel-charm',
  about: 'A scalloped, faceted tidewheel medallion that turns smoothly with beveled vanes catching the light in turn.',
  params: {
    radius: 0.72,
    facets: 6,
    twist: 0.75,
    spin: 1,
    turn: 0,
    glint: 2,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rotAng = (U * p_spin + p_turn) * 6.2831853;
  vec2 p = rot2(-rotAng) * uv;
  float ang = atan(p.y, p.x);

  float n = max(floor(p_facets + 0.5), 3.0);
  float cell = 6.2831853 / n;
  // Curved tidewheel spiral twist along the radial vanes.
  float curved = ang - r * p_twist;
  float sec = mod(curved + cell * 0.5, cell) - cell * 0.5;
  float uSec = sec / (cell * 0.5); // -1..1 across each facet

  // Scalloped star-wheel perimeter with crisp facet points.
  float tooth = cos(sec * n);
  float outerR = p_radius * (0.82 + 0.18 * tooth);
  float dOuter = r - outerR;
  // Recessed center well & jewel hub.
  float hubR = p_radius * 0.32;
  float dHub = r - hubR;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.8 * px, p_radius);
  float solid = fill(dOuter);
  float haloGlow = EDGE * p_bloom * 0.4 * halo(max(dOuter, 0.0), 0.15) * (1.0 - smoothstep(0.84, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  // Crisp beveled facet shading: lit leading face (c0), deep recessed bevel groove (c1).
  float bevel = smoothstep(-0.1, 0.38, uSec);
  float groove = smoothstep(0.52, 0.94, abs(uSec)) * smoothstep(hubR * 0.85, outerR, r);
  float ringBand = smoothstep(p_radius * 0.56, p_radius * 0.88, r);
  vec3 facetCol = mix(c0, c1, clamp(0.16 + 0.5 * bevel + 0.36 * groove + 0.16 * ringBand, 0.0, 1.0));

  // Sweeping light glint that catches each facet in turn as the charm rotates.
  float worldAng = atan(uv.y, uv.x);
  float sweepAng = worldAng - U * 6.2831853 * p_glint;
  float sweep = pow(max(0.0, cos(sweepAng)), 4.5) * (1.0 - bevel * 0.72);
  float hubCore = 1.0 - smoothstep(0.0, max(hubR * 0.62, 0.045), r);

  vec3 body = mix(facetCol, c2, clamp(sweep * (0.55 + 0.28 * EDGE) + hubCore * 0.68, 0.0, 1.0));
  // Crisp bevel ring framing the inner hub gem.
  float hubRim = 1.0 - smoothstep(0.0, 0.055, abs(dHub));
  body = mix(body, c1, hubRim * 0.62 * (1.0 - hubCore * 0.5));

  vec3 inkedBody = inked(body, dOuter);
  vec3 outRgb = mix(c0, inkedBody, clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Swirling orbital energy arcs wrapping around the hovering tidewheel charm.
 * c0 is the bright leading arc, c1 the trailing current colour, and c2 the hot inner crest.
 */
export const swirlHalo = defineShape({
  name: 'swirl-halo',
  about: 'Two tapered orbital current arcs swirling smoothly around a floating charm.',
  params: {
    radius: 0.76,
    width: 0.1,
    arcs: 2,
    spin: 1,
    turn: 0,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rotAng = (U * p_spin + p_turn) * 6.2831853;
  vec2 p = rot2(-rotAng) * uv;
  float a = atan(p.y, p.x);

  float n = max(floor(p_arcs + 0.5), 2.0);
  float cell = 6.2831853 / n;
  // Positive-wrapped angle 0..1 along each arc with zero atan wrap crease.
  float phase = fract(a / cell);

  // Smooth sine taper pinches both ends cleanly to 0 without a sharp radial cut seam.
  float env = sin(phase * 3.14159265);
  float taper = pow(max(env, 0.0), 1.35);
  // Subtle elliptical/spiral pull from tail toward head.
  float arcR = p_radius * (1.04 - 0.1 * sin(phase * 3.14159265 * 0.85));
  float halfW = max(p_width * 0.55 * taper, 0.0005);
  float dArc = abs(r - arcR) - halfW;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, p_width * 0.5);
  float endMask = smoothstep(0.03, 0.28, env);
  float tipCut = mix(step(0.08, taper), smoothstep(0.04, 0.32, taper), EDGE);
  float solid = fillw(dArc, 0.45) * tipCut;
  float haloGlow = EDGE * p_bloom * 0.55 * halo(max(dArc, 0.0), p_width * 1.3 + 0.04) * endMask * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  // Gradient along each crescent: c1 at the tail, c0 through the body, c2 at the bright leading head.
  vec3 col = mix(c1, c0, smoothstep(0.1, 0.58, phase));
  col = mix(col, c2, smoothstep(0.62, 0.88, phase) * (0.45 + 0.35 * EDGE));
  float inkD = dArc * max(1.0, 0.11 / max(halfW, 0.001));
  vec3 outRgb = mix(c0, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Beveled floor tile pedestal and ripple ring directly beneath the hovering charm (space: 'ground').
 * c0 is the outer tile ring, c1 the inner ripple ring, and c2 the cardinal facet markers.
 */
export const tilePad = defineShape({
  name: 'tile-pad',
  about: 'A beveled octagonal floor tile ring with an inner ripple and cardinal facet markers.',
  params: {
    radius: 0.76,
    width: 0.11,
    inner: 0.48,
    fill: 0.2,
    turn: 1,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float spin = U * 6.2831853 * 0.25 * p_turn;
  vec2 p = rot2(-spin) * uv;

  // Octagonal beveled tile ring distance.
  vec2 q = abs(p);
  float oct = max(max(q.x, q.y), (q.x + q.y) * 0.7071068);
  float dOuter = abs(oct - p_radius * 0.92) - p_width * 0.5;

  // Inner circular ripple band beneath the floating charm.
  float dInner = abs(r - p_inner) - p_width * 0.34;

  // Four diamond corner facet pips aligned to the tile axes.
  vec2 mPos = q.x > q.y ? vec2(p_radius * 0.92, 0.0) : vec2(0.0, p_radius * 0.92);
  vec2 mq = abs(q - mPos);
  float dPip = (mq.x + mq.y) * 0.7071068 - p_width * 0.72;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, p_width);
  float dAll = min(dOuter, min(dInner, dPip));
  float solid = max(fill(dOuter), max(fillw(dInner, 0.55), fillw(dPip, 0.35)));
  float bloom = EDGE * p_bloom * 0.44 * halo(max(dAll, 0.0), p_width * 1.5 + 0.05) * (1.0 - smoothstep(0.88, 1.0, r));
  float pool = p_fill * fill(oct - p_radius * 0.92) * mix(1.0, 0.22 + 0.78 * smoothstep(0.0, p_radius, r), EDGE);
  float cover = max(solid, max(bloom, pool)) * keep;

  float isInner = 1.0 - smoothstep(-0.01, 0.01, dInner - dOuter);
  float isPip = 1.0 - smoothstep(-0.01, 0.01, dPip - min(dOuter, dInner));
  vec3 col = mix(c0, c1, isInner);
  col = mix(col, c2, isPip);
  float inkD = dAll * max(1.0, 0.12 / max(p_width, 0.001));
  vec3 inkedCol = inked(col, inkD);
  vec3 poolCol = mix(c1, c0, smoothstep(0.0, p_radius, r));
  vec3 outRgb = mix(poolCol, inkedCol, clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

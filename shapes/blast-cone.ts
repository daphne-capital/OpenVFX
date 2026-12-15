// Broad directional shotgun muzzle flame cone pointing along +x from the left muzzle throat.
// Wider than it is long when drawn on a taller-than-wide quad. Supports both soft-light themes (solid: 0)
// and flat/pixel themes (solid: 1), where it snaps shut cleanly by shrinking without fading into a ghost.
import { defineShape } from '../core/define.ts';

export const blastCone = defineShape({
  name: 'blast-cone',
  about:
    'A broad jagged flame cone opening along +x from the muzzle: c0 blazing body, c1 white-hot core throat, c2 fiery outer rim.',
  params: {
    /** Opening progress 0..1; expands explosively in 0.04 s, then retracts cleanly to 0. */
    open: 1,
    /** Half-angle of the flame fan in radians. */
    fan: 0.92,
    /** Number of roaring flame tongues across the cone fan. */
    tongues: 7,
    /** Depth of the jagged scallops along the outer edge (0..0.7). */
    jagged: 0.42,
    /** Glow strength on soft themes. */
    bloom: 1,
    /** 1 for flat/pixel themes with no see-through paint; 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float open = clamp(p_open, 0.0, 1.0);

  // Muzzle throat sits at uv.x = -0.55 so both the breech and its halo stay well clear of all four quad edges.
  vec2 q = uv - vec2(-0.55, 0.0);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float fan = max(p_fan, 0.25);

  // Smooth elliptical envelope fitting strictly inside uv.x <= 0.70 and |uv.y| <= 0.74, leaving room for glow.
  float envR = 1.0 / max(length(vec2(cos(ang) / 1.25, sin(ang) / 0.74)), 1e-4);

  // Roaring jagged flame tongues fanning across [-fan, +fan], varied per play via PLAY.
  float phase = (ang / fan) * p_tongues * 0.5 + fract(PLAY * 7.13) * 0.35;
  float spike = pow(abs(cos(phase * 3.1415926)), 1.3);
  float tipR = envR * open * (1.0 - p_jagged * (1.0 - spike));

  // Exact Euclidean distance to the angular cone side walls |ang| <= fan.
  vec2 cdir = vec2(cos(fan), sin(fan));
  vec2 pAbs = vec2(q.x, abs(q.y));
  float dSide = dot(pAbs, vec2(-cdir.y, cdir.x));

  // Broad muzzle breech flare smoothly joined with the jagged flame fan.
  float dBreech = r - 0.20 * open;
  float dFan = max(r - tipR, dSide);
  float dOuter = min(dFan, dBreech);

  // Inner white-hot throat tongue.
  float coreR = tipR * 0.54;
  float dCore = min(max(r - coreR, dSide + 0.04 * open), r - 0.12 * open);

  // Cut cleanly to 0 when shrunk below ~1.5 pixels so flat/pixel themes never leave stray specks.
  float minOpen = mix(0.01, max(1.5 * px, 1.1 * PIXEL), S);
  float live = step(minOpen, open);

  // Taper halo smoothly to 0 well before the quad border so it never clips.
  float boxEdge = 1.0 - smoothstep(0.78, 0.96, max(abs(uv.x), abs(uv.y)));

  float aa = 0.65 * px + 1e-5;
  float flatBody = (PIXEL > 0.0 ? fill(dOuter) : 1.0 - smoothstep(-aa, aa, dOuter)) * live;
  float flatCore = (PIXEL > 0.0 ? fill(dCore) : 1.0 - smoothstep(-aa, aa, dCore)) * live;

  float softFill = fill(dOuter) * live;
  float softHalo = EDGE * p_bloom * 0.62 * halo(max(dOuter, 0.0), 0.15 * open + 0.02) * boxEdge * live;
  float softA = max(softFill, softHalo);
  float softCore = fill(dCore) * live;

  float rimBand = smoothstep(-0.20 * open, 0.0, dOuter);
  vec3 outerCol = mix(c0, c2, rimBand * 0.65);
  vec3 softRgb = mix(outerCol, c1, clamp(softCore * 0.92 + (1.0 - clamp(r / max(tipR * 0.5, 1e-4), 0.0, 1.0)) * 0.45, 0.0, 1.0));
  vec3 flatRgb = inked(mix(outerCol, c1, flatCore * 0.92), dOuter);

  return vec4(mix(softRgb, flatRgb, S), mix(softA, flatBody, S));
}`,
});

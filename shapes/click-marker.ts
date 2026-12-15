// Shapes for a ground move-command click marker: a symmetrical ring of inward-pointing chevrons
// and a crisp centre pin-flash when the ring and chevrons converge.
import { defineShape } from '../core/define.ts';

/**
 * Symmetrical ring of `count` inward-pointing chevrons around the origin at `radius` in uv (-1..1).
 * Each chevron's tip sits at `radius` pointing straight toward (0, 0), with arms of length `arm`
 * and stroke half-width `thick`. `rot` turns the whole ring in radians.
 * c0 is the bright inner tip, c1 the chevron body, c2 the outer rim and soft glow.
 */
export const chevronRing = defineShape({
  name: 'chevron-ring',
  about: 'A ring of crisp inward-pointing chevrons that slide toward the centre of a ground click marker.',
  params: {
    count: 4,
    radius: 0.62,
    arm: 0.14,
    thick: 0.032,
    rot: 0.7854,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float cnt = max(floor(p_count + 0.5), 1.0);
  float vis = PIXEL > 0.0
    ? step(0.5, p_count) * step(0.012, p_arm) * step(0.005, p_thick)
    : smoothstep(0.2, 0.8, p_count) * smoothstep(0.0, 0.015, p_arm) * smoothstep(0.0, 0.005, p_thick);

  // Polar sector repetition so any count 1..8 renders with zero loops and exact symmetry.
  float cell = 6.2831853 / cnt;
  float ang = atan(uv.y, uv.x) - p_rot;
  float k = floor(ang / cell + 0.5);
  float a = k * cell + p_rot;
  vec2 cs = vec2(cos(a), sin(a));
  // Local sector frame: +x points radially outward, y is across the sector.
  vec2 loc = vec2(dot(uv, cs), dot(uv, vec2(-cs.y, cs.x)));

  // Sharp inward-pointing V arrowhead: tip at (p_radius, 0), two symmetric wings flaring outward.
  vec2 q = vec2(loc.x - p_radius, abs(loc.y));
  vec2 ba = vec2(p_arm, p_arm * 0.78);
  float proj = clamp(dot(q, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  float dSeg = length(q - ba * proj);
  float w = max(p_thick, PIXEL * 0.55);
  float d = dSeg - w;

  float body = fillw(d, max(w * 2.2, 0.08)) * vis;
  float edgeFade = 1.0 - smoothstep(0.76, 0.98, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.72 * halo(max(d, 0.0), w * 3.0 + 0.045) * edgeFade * vis;
  float cover = max(body, glowA);

  // Tip glows hot (c0), inner arms carry the main chevron colour (c1), outer wings shade richly into c2.
  float tipHot = 1.0 - smoothstep(0.0, 0.36, proj);
  float tailShade = smoothstep(0.38, 0.88, proj);
  vec3 bodyRgb = mix(mix(c1, c2, tailShade * 0.8), c0, tipHot * 0.52);
  // Crisp proportional cartoon outline (never thicker than 30% of the chevron stroke so toon stays colourful).
  float aa = fwidth(d) * 0.75 + 0.0005;
  float inkBand = min(uStyle.z * 0.22, w * 0.32);
  float hasInk = step(0.01, uStyle.z) * (1.0 - step(0.5, uStyle.x));
  float inkMask = hasInk * smoothstep(-inkBand - aa, -inkBand + aa, d);
  bodyRgb = mix(bodyRgb, INK, inkMask);

  vec3 glowRgb = mix(c2, c1, halo(max(d, 0.0), w * 2.0 + 0.03));
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A crisp convergence pin-flash at the centre: a tiny bright dot with four short diamond rays
 * that pops open when the ring and chevrons meet and shrinks cleanly back to zero.
 * c0 is the white-hot centre, c1 the crisp star rays, c2 the outer halo.
 */
export const pinFlash = defineShape({
  name: 'pin-flash',
  about: 'A tiny four-pointed convergence star and centre dot for pinning a clicked point on the floor.',
  params: {
    radius: 0.45,
    dot: 0.16,
    sharp: 0.58,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float vis = PIXEL > 0.0
    ? step(0.03, p_radius)
    : smoothstep(0.0, 0.02, p_radius);

  vec2 q = abs(uv);
  float r = length(uv);
  float dDot = r - p_dot;
  // Crisp four-point star SDF along the axes, scaled by p_radius.
  float s = max(p_radius, 0.001);
  vec2 nq = q / s;
  float starVal = pow(max(nq.x, 1e-4), p_sharp) + pow(max(nq.y, 1e-4), p_sharp) - 1.0;
  float dStar = starVal * s * 0.48;
  float d = min(dDot, dStar);

  float body = fillw(d, max(p_radius * 0.9, 0.12)) * vis;
  float edgeFade = 1.0 - smoothstep(0.74, 0.98, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.78 * halo(max(d, 0.0), p_radius * 0.72 + 0.05) * edgeFade * vis;
  float cover = max(body, glowA);

  float core = 1.0 - smoothstep(0.0, max(p_dot * 1.4, 0.05), r);
  vec3 bodyRgb = mix(c1, c0, core);
  float aa = fwidth(d) * 0.75 + 0.0005;
  float inkBand = min(uStyle.z * 0.22, p_radius * 0.16);
  float hasInk = step(0.01, uStyle.z) * (1.0 - step(0.5, uStyle.x));
  bodyRgb = mix(bodyRgb, INK, hasInk * smoothstep(-inkBand - aa, -inkBand + aa, d));

  vec3 glowRgb = mix(c2, c1, halo(max(d, 0.0), p_radius * 0.5 + 0.04));
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

// Shapes for light.sunstar-diffraction-spikes: needle diffraction star, polygonal iris stop ring, and spectral flare core.
import { defineShape } from '../core/define.ts';

/**
 * Optical sunstar diffraction spikes radiating from a bright point source through an N-blade aperture iris.
 * c0 is the main luminous spike body, c1 the spectral outer edge/base fringe, and c2 the white-hot needle spine.
 */
export const diffractionStar = defineShape({
  name: 'diffraction-star',
  about: 'Sharp tapered optical diffraction spikes radiating evenly around a bright point source.',
  params: {
    blades: 6,
    reach: 0.88,
    width: 0.09,
    taper: 1.65,
    spin: 0,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = rot2(-p_spin) * uv;
  float r = length(p);
  float a = atan(p.y, p.x);

  float n = max(floor(p_blades + 0.5), 4.0);
  float cell = 6.2831853 / n;
  // Angle distance to the nearest radial diffraction spike.
  float sec = mod(a + cell * 0.5, cell) - cell * 0.5;
  float dPerp = abs(sin(sec)) * r;

  float reach = max(p_reach, 0.05);
  float tip = clamp(1.0 - r / reach, 0.0, 1.0);
  // Needle tapers cleanly to a razor point at r = reach; flat themes keep a tiny floor so pixel needles stay crisp.
  float tipFloor = mix(0.1, 0.015, EDGE);
  float halfW = max(p_width * 0.54 * (tipFloor + (1.0 - tipFloor) * pow(tip, p_taper)), 0.0005);
  float dSpike = max(dPerp - halfW, r - reach);
  // Prevent the opposite half-sector from leaking through when sin(sec) wraps.
  dSpike = max(dSpike, -cos(sec) * r - halfW);

  // Small central knot where all diffraction spikes meet.
  float dKnot = r - max(p_width * 0.78, 0.001);
  float dAll = min(dSpike, dKnot);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, p_width * 0.55);
  // Scale edge softness and halo radius with tip taper so neon spikes end in razor needles, not blunt rods.
  float tipSoft = max(p_width * (0.35 + 0.95 * tip), 0.018);
  float tipFade = mix(1.0, smoothstep(0.0, 0.22, tip), EDGE);
  float solid = fillw(dAll, tipSoft) * step(0.01, tip + step(r, p_width)) * max(tipFade, step(r, p_width * 1.1));
  float haloR = (p_width * 1.45 + 0.03) * (0.28 + 0.72 * tip);
  float haloGlow = EDGE * p_bloom * 0.5 * halo(max(dAll, 0.0), max(haloR, 0.01)) * pow(max(tip, step(r, p_width * 1.2)), 0.65) * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  // Spectral needle shading: white-hot core spine (c2), luminous spike body (c0), coated fringe near tips & flanks (c1).
  float spine = 1.0 - smoothstep(0.0, max(halfW * 0.62, 0.006), dPerp);
  float flank = smoothstep(0.22, 0.9, dPerp / max(halfW, 0.001));
  float tipShift = smoothstep(0.16, 0.86, r / reach);
  vec3 spikeCol = mix(c0, c1, clamp(0.2 + 0.44 * tipShift + 0.32 * flank, 0.0, 1.0));
  vec3 litCol = mix(spikeCol, c2, clamp(spine * pow(tip, 0.55) * (0.44 + 0.22 * EDGE) + (1.0 - smoothstep(0.0, max(p_width * 0.72, 0.018), r)) * 0.58, 0.0, 1.0));

  float inkD = dAll * max(1.0, 0.12 / max(halfW, 0.001));
  vec3 outRgb = mix(c1, inked(litCol, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Polygonal N-blade camera aperture iris stop ring with vertex blade-gap glints and an outer chromatic diffraction halo.
 * c0 is the polygonal iris ring, c1 the vertex glints and outer chromatic ring, and c2 the bright inner edge.
 */
export const irisAperture = defineShape({
  name: 'iris-aperture',
  about: 'A polygonal camera iris aperture ring matching the blade count, with blade-corner glints.',
  params: {
    blades: 6,
    radius: 0.54,
    width: 0.085,
    outer: 0.78,
    spin: 0,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = rot2(-p_spin) * uv;
  float r = length(p);
  float a = atan(p.y, p.x);

  float n = max(floor(p_blades + 0.5), 4.0);
  float cell = 6.2831853 / n;
  float sec = mod(a + cell * 0.5, cell) - cell * 0.5;
  // Regular N-gon apothem distance for a true camera iris polygon.
  float polyR = r * cos(sec);
  float w = max(p_width * 0.5, 0.001);
  float dPoly = abs(polyR - p_radius) - w;

  // Delicate outer circular diffraction ring framing the polygonal stop.
  float dRing = abs(r - p_outer) - w * 0.52;

  // Bright blade-junction corner glints at each vertex of the iris polygon.
  float vAng = floor(a / cell + 0.5) * cell;
  float vRad = p_radius / max(cos(cell * 0.5), 0.45);
  vec2 vPos = vec2(cos(vAng + cell * 0.5), sin(vAng + cell * 0.5)) * vRad;
  float dVertex = length(p - vPos) - w * 1.1;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, w);
  float dAll = min(dPoly, min(dRing, dVertex));
  float softW = max(p_width * 1.35, 0.038);
  float solid = max(fillw(dPoly, softW), max(fillw(dRing, softW), fillw(dVertex, softW)));
  float haloGlow = EDGE * p_bloom * 0.46 * halo(max(dAll, 0.0), p_width * 1.5 + 0.035) * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  float isOuter = 1.0 - smoothstep(-0.01, 0.01, dRing - dPoly);
  float isVert = 1.0 - smoothstep(-0.01, 0.01, dVertex - min(dPoly, dRing));
  float innerHot = 1.0 - smoothstep(0.0, max(w * 0.8, 0.01), abs(polyR - p_radius));
  vec3 polyRgb = mix(c0, c2, innerHot * 0.35 * EDGE);
  vec3 col = mix(polyRgb, c1, clamp(max(isOuter, isVert), 0.0, 1.0));
  col = mix(col, c2, isVert * 0.45 * EDGE);

  float inkD = dAll * max(1.0, 0.12 / max(w, 0.001));
  vec3 outRgb = mix(c0, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Central optical point-source corona and slender anamorphic cross-flare bar.
 * c0 is the warm accent corona, c1 the hot core point, and c2 the outer dispersion halo.
 */
export const spectralCorona = defineShape({
  name: 'spectral-corona',
  about: 'A bright optical point-source jewel with a slender anamorphic dispersion flare bar.',
  params: {
    radius: 0.42,
    barWidth: 0.085,
    barReach: 0.86,
    bloom: 1,
  },
  thin: 'barWidth',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = abs(uv);

  // Faceted diamond-circle core jewel at the point source.
  float diam = (q.x + q.y) * 0.7071068;
  float coreShape = mix(r, diam, 0.35);
  float dCore = coreShape - p_radius;

  // Slender horizontal anamorphic lens flare streak tapering to razor points at both ends.
  float reach = max(p_barReach, 0.1);
  float tip = clamp(1.0 - q.x / reach, 0.0, 1.0);
  float halfH = max(p_barWidth * 0.46 * pow(tip, 2.0), 0.0005);
  float dBar = max(q.y - halfH, q.x - reach);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.6 * px, max(p_radius * 0.5, p_barWidth * 0.5));
  float dAll = min(dCore, dBar);
  float softW = max(p_barWidth * (0.28 + 0.85 * tip), 0.024);
  float solid = max(fillw(dCore, max(p_radius * 0.58, 0.05)), fillw(dBar, softW) * step(0.01, tip) * mix(1.0, smoothstep(0.0, 0.28, tip), EDGE));
  float haloGlow = EDGE * p_bloom * 0.52 * halo(max(dAll, 0.0), (p_radius * 0.8 + 0.055) * (0.3 + 0.7 * max(tip, step(r, p_radius * 1.3)))) * (1.0 - smoothstep(0.84, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  float hot = 1.0 - smoothstep(0.0, max(p_radius * 0.65, 0.02), r);
  float isBar = 1.0 - smoothstep(-0.01, 0.01, dBar - dCore);
  vec3 col = mix(c0, c2, clamp(isBar * (0.35 + 0.45 * (1.0 - tip)), 0.0, 1.0));
  col = mix(col, c1, clamp(hot * (0.55 + 0.22 * EDGE), 0.0, 1.0));

  float inkD = dAll * max(1.0, 0.12 / max(p_barWidth, 0.001));
  vec3 outRgb = mix(c0, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

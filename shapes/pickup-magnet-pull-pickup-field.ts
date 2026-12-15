// Custom shapes for pickup.magnet-pull-pickup-field: a polar-notched magnetic bobbin hoop and a bipolar flux emblem.
import { defineShape } from '../core/define.ts';

/**
 * A concentric magnetic bobbin hoop with bright polar nodes around its rim.
 * Geometry and halo stay inside [-0.78..0.78] so quad borders never clip, and pixel themes hold unbroken circles.
 */
export const bobbinHoop = defineShape({
  name: 'bobbin-hoop',
  about: 'A glowing magnetic field hoop with bright polar nodes along its rim. c0 coil band, c1 hot inner wire, c2 polar nodes.',
  params: { radius: 0.55, width: 0.08, poles: 4, spin: 0, bloom: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_spin;
  float poles = max(2.0, floor(p_poles + 0.5));
  float rad = clamp(p_radius, 0.08, 0.76);
  float w = max(p_width, 0.001);

  // Pixel-safe minimum stroke width on flat themes so hoops stay unbroken until they cut cleanly off.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = w * 0.5;
  float drawHalfW = mix(max(halfW, 0.95 * PIXEL), halfW, step(0.2, EDGE));
  float flatKeep = step(1.25 * px, halfW);

  // Subtle polar diamond nodes emerging cleanly as the hoop widens into the pickup reach.
  float sector = 6.2831853 / poles;
  float aMod = mod(ang + sector * 0.5, sector) - sector * 0.5;
  vec2 pLocal = vec2(r - rad, aMod * max(rad, 0.14));
  float nodeScale = smoothstep(0.16, 0.34, rad);
  float nodeR = max(drawHalfW * 2.0 * nodeScale, 0.001);
  float dNode = (abs(pLocal.x) + abs(pLocal.y) * 0.85) - nodeR;

  float dRing = abs(r - rad) - drawHalfW;
  float d = mix(dRing, min(dRing, dNode), step(0.01, nodeScale));

  float bodyA = fillw(d, 0.16);
  float haloA = EDGE * 0.52 * p_bloom * halo(max(d, 0.0), w * 1.25 + 0.04);
  float a = mix(bodyA * flatKeep, max(bodyA, haloA), step(0.2, EDGE));

  // Colour zones: c0 main coil band, c1 hot inner core wire (lighter in flat themes so c0 holds its full hue), c2 polar nodes.
  float nodeMask = smoothstep(nodeR * 0.5, -nodeR * 0.35, dNode) * nodeScale;
  float coreWire = smoothstep(drawHalfW * 0.85, 0.0, abs(r - rad));
  float wireMix = mix(0.28, 0.68, step(0.2, EDGE));
  vec3 col = mix(c0, c2, nodeMask * 0.92);
  col = mix(col, c1, coreWire * wireMix);
  float inkD = d * max(1.0, 0.11 / max(drawHalfW * 2.0, 0.01));
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * A bipolar magnetic flux core emblem: twin curved magnetic pole arcs bracketing a glowing spark centre.
 * All geometry stays inside [-0.72..0.72] so soft halos never touch the quad border.
 */
export const magnetCore = defineShape({
  name: 'magnet-core',
  about: 'Twin opposing magnetic pole arcs cradling a bright dipole spark core. c0 primary pole, c1 central spark, c2 opposite pole.',
  params: { open: 0.45, thick: 0.13, bloom: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rad = clamp(p_open, 0.14, 0.58);
  float thick = clamp(p_thick, 0.04, 0.22);

  // Twin opposing C-shaped magnetic pole arcs separated along the y axis.
  float dArcRing = abs(r - rad) - thick * 0.5;
  float gapCut = 0.12 * rad + 0.04 - abs(uv.x);
  float dPoles = max(dArcRing, gapCut);

  // Small central dipole orb where the magnetic field snaps inward.
  float dOrb = r - thick * 0.72;
  float d = min(dPoles, dOrb);

  float a = max(fillw(d, 0.18), EDGE * 0.48 * p_bloom * halo(max(d, 0.0), 0.11));

  // Right pole in c0, left pole in c2, hot centre orb and inner lips in c1.
  float side = smoothstep(-0.08, 0.08, uv.x);
  vec3 poleCol = mix(c2, c0, side);
  float orbMask = smoothstep(thick * 0.9, thick * 0.2, r);
  vec3 col = mix(poleCol, c1, orbMask * 0.92);
  float inkD = d * max(1.0, 0.12 / max(thick, 0.02));
  return vec4(inked(col, inkD), a);
}`,
});

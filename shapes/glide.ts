// Shape for jump.glide: a slow, shimmering vaulted air-canopy flutter billowing above a gliding character.
// In soft themes it draws a translucent shimmering double air-arch with soft upward breeze glow;
// in flat themes (toon, pixel) it draws two crisp solid arched wind crests so nothing turns into
// a half-transparent ghost or a checker dither.
import { defineShape } from '../core/define.ts';

/**
 * Twin arched wind-shimmer bands fluttering slowly above the gliding character.
 * arch: half-width in uv (-1..1), leaving margin for soft glow.
 * thick: half-thickness of the main upper crest.
 * flutter: amplitude of the slow travelling air wave (0 holds still for reduced motion).
 * cycles: whole wave cycles per period (integer for seamless looping).
 * open: 0..1 scale on thickness/presence for opening and closing cleanly.
 * c0 is accent (upper shimmering crest), c1 is secondary (lower air-cushion ripple), c2 is core.
 */
export const glideFlutter = defineShape({
  name: 'glide-flutter',
  about: 'Twin vaulted wind-shimmer arches fluttering slowly above a gliding character.',
  params: {
    arch: 0.78,
    thick: 0.085,
    flutter: 1,
    cycles: 2,
    open: 1,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float live = smoothstep(0.01, 0.05, p_open);
  float nx = abs(uv.x) / max(p_arch, 0.01);
  float inside = step(nx, 1.0);
  float cnx = clamp(nx, 0.0, 1.0);
  float tip = sqrt(max(0.0, 1.0 - cnx * cnx));

  float cyc = max(0.0, floor(p_cycles + 0.5));
  float ph = cnx * 6.2831853 * 1.25 - U * 6.2831853 * cyc;
  float wave = sin(ph) * p_flutter * (0.25 + 0.75 * cnx);

  // Vaulted gull-wing parachute arch curving smoothly over the gliding character toward the wingtips.
  float archY = 0.42 - 0.78 * cnx * cnx + 0.10 * sin(cnx * 3.1415926);
  float y1 = archY + wave * 0.09;
  float y2 = archY - 0.28 + sin(ph - 0.85) * p_flutter * 0.065 * (0.25 + 0.75 * cnx);

  float dyDx = (-1.56 * cnx / max(p_arch, 0.01));
  float invSlope = 1.0 / sqrt(1.0 + dyDx * dyDx);
  float d1 = abs(uv.y - y1) * invSlope;
  float d2 = abs(uv.y - y2) * invSlope;

  float w1 = p_thick * tip * p_open;
  float w2 = p_thick * 0.76 * tip * p_open;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  if (p_solid > 0.5) {
    float sw1 = max(w1, 0.9 * PIXEL);
    float sw2 = max(w2, 0.85 * PIXEL);
    float band1 = stroke(uv.y - y1, sw1 / invSlope) * step(0.55 * px, w1) * inside;
    float band2 = stroke(uv.y - y2, sw2 / invSlope) * step(0.55 * px, w2) * inside;

    float ink1 = (d1 - sw1) * max(1.0, 0.11 / max(sw1, 1e-4));
    float ink2 = (d2 - sw2) * max(1.0, 0.11 / max(sw2, 1e-4));
    vec3 col1 = inked(mix(c0, c2, 0.25 * (1.0 - cnx)), ink1);
    vec3 col2 = inked(c1, ink2);

    float cov = max(band1, band2) * live;
    vec3 rgb = band1 >= band2 ? col1 : col2;
    return vec4(rgb, cov);
  }

  // Soft themes: luminous shimmering air-canopy with soft travelling highlights and generous quad border margin.
  float edgeSafe = (1.0 - smoothstep(0.82, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.96, abs(uv.y)));
  float shimmer = 0.76 + 0.24 * cos(cnx * 9.424778 - U * 6.2831853 * cyc);

  float line1 = stroke(d1, max(w1 * 0.78, 0.006)) * inside;
  float halo1 = EDGE * 0.78 * halo(max(d1 - w1 * 0.5, 0.0), w1 * 3.0 + 0.08) * tip;
  float line2 = stroke(d2, max(w2 * 0.78, 0.006)) * inside * 0.88;
  float halo2 = EDGE * 0.62 * halo(max(d2 - w2 * 0.5, 0.0), w2 * 2.6 + 0.06) * tip;

  // Soft translucent air-cushion veil between the two flutter arches.
  float between = smoothstep(y2 - 0.06, y2 + 0.04, uv.y) * smoothstep(y1 + 0.06, y1 - 0.04, uv.y) * tip * 0.34 * p_open;

  float a1 = clamp(max(line1, halo1) * shimmer, 0.0, 1.0);
  float a2 = clamp(max(line2, halo2) * shimmer, 0.0, 1.0);
  float outA = clamp(max(max(a1, a2), between), 0.0, 0.95) * edgeSafe * live;

  vec3 upperRgb = mix(c0, c2, clamp(line1 * 0.52 * (1.0 - 0.4 * cnx), 0.0, 1.0));
  vec3 lowerRgb = mix(c1, c0, 0.16);
  float topShare = a1 / max(a1 + a2 + between * 0.8, 1e-4);
  vec3 softRgb = mix(lowerRgb, upperRgb, clamp(topShare, 0.0, 1.0));
  return vec4(softRgb, outA);
}`,
});

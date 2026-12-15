// Fog of war, drawn from one description in three modes: the veil over unexplored ground, the contour lines of the
// land that shows through (bright where the scout is, dim where it has been), and the lit rim of the scout's circle.
// A soft style gets a see-through veil; a flat style (solid = 1) has no see-through paint, so its veil is a diagonal
// hatch whose strokes thicken toward the dark, and the land's lines thin out where it is only remembered.
import { defineShape } from '../core/define.ts';

export const fogReveal = defineShape({
  name: 'fog-reveal',
  about:
    'A patch of unexplored ground with a scout in it. mode 0 is the veil (c0), mode 1 the land contours that show through ' +
    'the cleared and remembered parts (c0), mode 2 the lit rim of the scout\'s circle (c0, hot c1 on the leading side). ' +
    'Positions and radii are fractions of the quad half-size.',
  params: {
    mode: 0,
    /** The scout's start and where it is now. */
    ax: -0.4, ay: -0.25, px: 0.3, py: 0.2,
    /** Radius of the scout's circle; 0 draws nothing but the veil. */
    radius: 0.36,
    /** Width of the soft edge of the reveal, as a share of the radius. */
    soft: 0.35,
    /** How much of the ground the scout has been over is still seen: 0 forgotten, 1 as clear as now. */
    mem: 0.55,
    /** Darkness of the veil, 0 to 1. */
    fog: 0.85,
    /** Contour lines across the patch. */
    grid: 3,
    salt: 0,
    /** 1 draws without see-through paint (pass 1 where the style is flat). */
    solid: 0,
    /** Radius of the whole patch, as a share of the quad. */
    patch: 0.94,
  },
  glsl: `
float fogSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  vec2 A = vec2(p_ax, p_ay);
  vec2 P = vec2(p_px, p_py);
  float R = p_radius;
  float soft = max(p_soft, 0.03) * max(R, 0.02);
  float dNow = length(uv - P) - R;
  float dMem = fogSeg(uv, A, P) - R * 0.88;
  float clear = (1.0 - smoothstep(-soft, soft, dNow)) * step(0.01, R);
  float mem = (1.0 - smoothstep(-soft, soft, dMem)) * p_mem * step(0.01, R);
  float seen = max(clear, mem);
  float dOut = length(uv) - p_patch;
  float room = 1.0 - smoothstep(0.7, 0.97, max(abs(uv.x), abs(uv.y)));
  if (p_mode < 0.5) {
    float dens = (1.0 - seen) * p_fog;
    if (p_solid > 0.5) {
      float period = max(0.17, 5.0 * PIXEL);
      float h = (uv.x + uv.y) / (period * 1.4142);
      float frac = clamp(dens * 0.95, 0.0, 0.82);
      float dh = (abs(fract(h) - 0.5) - 0.5 * frac) * period;
      return vec4(c0, fill(max(dh, dOut)) * step(0.03, dens));
    }
    return vec4(c0, dens * 0.8 * fill(dOut));
  }
  if (p_mode < 1.5) {
    float t = fbm(uv * p_grid + p_salt * 9.0);
    float k = 5.0;
    float x = abs(fract(k * t) - 0.5);
    float dl = (0.5 - x) / (k * p_grid * 0.6) - 0.018;
    if (p_solid > 0.5) {
      float w = 0.024 * smoothstep(0.1, 0.9, seen);
      return vec4(c0, fill(max(dl + 0.018 - w, dOut)) * step(0.1, seen));
    }
    float lines = fillw(dl - 0.01, 0.15);
    return vec4(c0, max(lines * 0.9, 0.22) * seen * fill(dOut));
  }
  vec2 dir = normalize(vec2(p_px - p_ax, p_py - p_ay) + vec2(1e-4, 0.0));
  float lead = 0.5 + 0.5 * dot(normalize(uv - P + vec2(1e-5)), dir);
  float w = (0.012 + 0.03 * lead * lead) * max(0.6, R * 2.0);
  float edge = abs(dNow);
  float line = stroke(edge, w);
  float glowA = EDGE * 0.55 * halo(edge, min(soft * 1.6 + 0.03, 0.3));
  vec3 col = mix(c0, c1, lead * lead * lead);
  return vec4(col, max(line, glowA * room) * step(0.01, R));
}`,
});

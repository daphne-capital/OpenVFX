// Shapes for a candle that has burned down into its own wax: the cup's wall that light shines through, the pool of
// melted wax and the bright crescent that slides round it, and the small upright flame sunk in the well.
//
// Every animated term reads U (layer time 0..1) as a whole number of turns per period, or an angle handed in by the
// effect, so a looping layer shows no jump at its seam. None of them reads T or SEED. Colours come only from c0, c1
// and c2, the layer's roles.
import { defineShape } from '../core/define.ts';

/** The wax wall of the cup: a ring that the flame's light glows through, brightest next to the crescent. */
export const waxWall = defineShape({
  name: 'wax-wall',
  about:
    'A wax ring seen from above: c0 the wax, c1 the light shining through it (and leaking out past it), c2 a thin lip on ' +
    'its outer edge. radius and wall are fractions of the quad half-size.',
  params: {
    radius: 0.78,
    /** Thickness of the ring, inward from radius. */
    wall: 0.16,
    /** How much light shines through now, 0 to 1. */
    lit: 0.4,
    /** Angle of the brightest spot on the wall, in radians. */
    angle: 0,
    /** How thin the wax is: 0 is thick and mostly opaque, 1 glassy so light shows right through. */
    clear: 0.5,
    /** -1 draws only the far half, 1 only the near half, 0 all of it. */
    half: 0,
    /** 1 for flat styles: opaque wax and light shown by colour alone. */
    solid: 0,
  },
  thin: 'wall',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float len = length(uv);
  float outer = p_radius;
  float inner = p_radius - p_wall;
  float mid = 0.5 * (outer + inner);
  float d = abs(len - mid) - 0.5 * p_wall;
  float side = p_half > 0.5 ? step(uv.y, 0.0) : (p_half < -0.5 ? step(0.0, uv.y) : 1.0);
  float ang = atan(uv.y, uv.x);
  float near = 0.5 + 0.5 * cos(ang - p_angle);
  float lit = clamp(p_lit, 0.0, 1.0);
  // Light reaches the wall from the flame, most strongly where the crescent is, and shows more through thin wax.
  float across = clamp((len - inner) / max(p_wall, 1e-4), 0.0, 1.0);
  float through = lit * (0.3 + 0.7 * near * near) * mix(0.5, 1.0, p_clear);
  through = clamp(through + lit * 0.25 * (1.0 - across) * p_clear, 0.0, 1.0);
  vec3 col = mix(c0, c1, through);
  col = mix(col, c2, stroke(len - (outer - 0.025), 0.012) * 0.85);
  // Outside the wall only the leaking light is drawn, in the light's colour.
  col = mix(col, c1, clamp(d * 18.0, 0.0, 1.0));
  float body = fill(d - 0.05 * EDGE) * mix(1.0, 0.55 + 0.45 * (1.0 - p_clear), 1.0 - S);
  float leak = (1.0 - S) * EDGE * halo(max(d, 0.0), 0.1) * through * 0.7;
  return vec4(inked(col, d), max(body, leak) * side);
}`,
});

/** The floor of the well and the pool of melted wax on it. */
export const waxPool = defineShape({
  name: 'wax-pool',
  about:
    'The inside of a wax cup seen from above: c0 the solid wax floor, c2 the melted pool, c1 the light on the pool, ' +
    'hottest in the middle. radius is the floor, pool the pool as a share of it.',
  params: {
    radius: 0.62,
    /** Width of the melted pool as a share of the floor. */
    pool: 0.7,
    /** How much light is on the pool now, 0 to 1. */
    lit: 0.4,
    /** 1 for flat styles: opaque wax. */
    solid: 0,
  },
  glsl: `
vec4 waxOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float len = length(uv);
  float dF = len - p_radius;
  float Rp = max(p_radius * p_pool, 1e-3);
  float dP = len - Rp;
  float lit = clamp(p_lit, 0.0, 1.0);
  vec3 fc = mix(mix(c0, c2, 0.4 * S + 0.12), c1, 0.08 + 0.2 * lit * (1.0 - clamp(len / max(p_radius, 1e-3), 0.0, 1.0)));
  vec4 col = vec4(fc, fill(dF - 0.05 * EDGE) * mix(0.9, 1.0, S));
  float t = clamp(len / Rp, 0.0, 1.0);
  vec3 pc = mix(c2, c1, (0.2 + 0.45 * lit) * (1.0 - t));
  // The meniscus: a bright line where the melt meets the wax.
  pc = mix(pc, c1, stroke(dP + 0.02, 0.012) * 0.7);
  col = waxOver(vec4(pc, fill(dP) * mix(0.92, 1.0, S)), col);
  return vec4(inked(col.rgb, dF), col.a);
}`,
});

/** The bright crescent riding the inside edge of the pool. */
export const waxCrescent = defineShape({
  name: 'wax-crescent',
  about:
    'A bright crescent hugging one side of a circle: c0 its outer tone, c1 its hot inner edge. radius is the circle, ' +
    'cres the thickness as a share of it, angle the side it sits on.',
  params: {
    radius: 0.5,
    /** Thickness at the middle of the crescent, as a share of the radius. */
    cres: 0.26,
    /** Side of the circle it hugs, in radians. */
    angle: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  vec2 dir = vec2(cos(p_angle), sin(p_angle));
  float Rc = p_radius;
  float k = max(p_cres * Rc, 2.5 * PIXEL);
  float dA = length(uv) - Rc;
  float dB = length(uv + dir * k) - Rc * 0.985;
  float d = max(dA, -dB);
  float t = clamp(-d / (0.5 * k), 0.0, 1.0);
  vec3 col = mix(c0, c1, t);
  float a = max(fill(d), EDGE * 0.6 * halo(max(d, 0.0), 0.07));
  return vec4(inked(col, d), a);
}`,
});

/** A small upright flame: a teardrop with a hot core and a cool base, swaying. */
export const waxFlame = defineShape({
  name: 'wax-flame',
  about:
    'An upright candle flame: c0 its body, c1 the hot core inside it, c2 the cooler base. base is where it stands and ' +
    'height how tall, in quad units; width is its half-width at the fullest.',
  params: {
    base: -0.7,
    height: 1.45,
    width: 0.34,
    /** How far the tip sways. 0 holds the flame still. */
    sway: 0.12,
    /** Lean of the tip, in quad units. */
    lean: 0,
    /** Sways per period. Rounded, so the loop has no seam. */
    flick: 3,
  },
  glsl: `
float flameProfile(float y) {
  float yc = clamp(y, 0.0, 1.0);
  return pow(max(sin(3.14159265 * pow(yc, 0.6)), 0.0), 0.85);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float n = floor(p_flick + 0.5);
  float breathe = 1.0 + 0.07 * p_sway * sin(TURN * (U * n * 2.0 + PLAY * 3.0));
  float y = (uv.y - p_base) / max(p_height * breathe, 1e-3);
  float yc = clamp(y, 0.0, 1.0);
  float sway = (p_sway * sin(TURN * (U * n + yc * 0.7 + PLAY)) + p_lean) * yc * yc;
  float w = p_width * flameProfile(y);
  float d = max((abs(uv.x - sway) - w) * 0.8, max(-y, y - 1.0) * p_height);
  // The hot core: a smaller teardrop standing on the base of the flame.
  float yk = (y - 0.04) / 0.62;
  float wk = p_width * 0.5 * flameProfile(yk);
  float dk = max((abs(uv.x - sway) - wk) * 0.8, max(-yk, yk - 1.0) * p_height * 0.62);
  vec3 col = mix(c0, c2, (1.0 - smoothstep(0.0, 0.3, y)) * 0.8);
  col = mix(col, c1, fill(dk));
  float a = max(fill(d), EDGE * 0.5 * halo(max(d, 0.0), 0.15));
  return vec4(inked(col, d), a);
}`,
});

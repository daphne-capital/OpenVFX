// Shapes for a radar scope: its grid, the sweeping arm with the glowing wedge behind it, and the returned blips that
// flare when the arm passes and then fade. Angle is measured in turns clockwise from straight up. Every animated term
// reads U (layer time 0..1) and repeats a whole number of times per layer period, never T or SEED, so a looping layer
// has no seam; per-play variety (where the blips are) comes from PLAY.
import { defineShape } from '../core/define.ts';

/** The scope: a dark tinted face, range rings, a cross of bearing lines, bearing ticks round the edge. */
export const radarScope = defineShape({
  name: 'radar-scope',
  about:
    'A radar scope face: c0 the range rings and cross, c1 the bright outer rim, c2 the dark tint of the face. radius is ' +
    'a fraction of the quad half-size; rings is the number of range rings (rounded); ticks marks round the rim (rounded).',
  params: {
    radius: 0.9,
    rings: 3,
    /** Marks round the rim, rounded; 0 for none. */
    ticks: 24,
    /** Strength of the cross of bearing lines, 0..1; 0 is none. */
    cross: 1,
    /** Strength of the tint of the scope's face (soft themes only). */
    tint: 1,
    /** Line thickness multiplier: pass the theme's chunk so flat styles get lines that read. */
    line: 1,
    solid: 0,
  },
  thin: 'line',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float len = length(uv);
  float R = p_radius;
  float d = len - R;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float lw = max(0.013 * p_line, 0.75 * px);
  float body = fill(d);
  // The face: faint dark tint, a little deeper toward the rim.
  float tintA = (1.0 - S) * body * p_tint * (0.1 + 0.12 * len / R);
  vec4 col = vec4(c2, tintA);
  // Range rings, evenly spaced out to the rim.
  float rings = max(1.0, floor(p_rings + 0.5));
  float rr = len / R * rings;
  float dRing = abs(rr - floor(rr + 0.5)) * R / rings;
  float ringA = stroke(dRing, lw * 0.6) * step(len, R - lw) * step(0.02, len) * mix(0.75, 1.0, S);
  // Cross of bearing lines.
  float dCross = min(abs(uv.x), abs(uv.y));
  float crossA = stroke(dCross, lw * 0.6) * step(len, R - lw) * step(0.02, p_cross) * mix(0.6, 0.9, S) * p_cross;
  float gridA = max(ringA, crossA);
  // Rings in the main colour; the cross and ticks in c2 on flat themes, which have no face tint to use it for.
  col = vec4(mix(col.rgb, mix(c0, c2, S * step(ringA, crossA)), gridA), max(col.a, gridA));
  // Tick marks round the rim: short radial dashes just inside it.
  float ticks = floor(p_ticks + 0.5);
  float ang = atan(uv.x, uv.y) / 6.2831853;
  float cell = fract(ang * max(ticks, 1.0)) - 0.5;
  float dTick = abs(cell) * 6.2831853 * len / max(ticks, 1.0);
  float tickA = stroke(dTick, lw * 0.5) * step(R - 0.07 * p_line, len) * step(len, R - lw) * step(0.5, ticks);
  col = vec4(mix(col.rgb, mix(c0, c2, S), tickA * 0.9), max(col.a, tickA * 0.9));
  // The rim: a bright line on the edge, a soft light round it on glowing themes.
  float rimA = max(stroke(d + lw, lw * 1.2), (1.0 - S) * EDGE * 0.5 * halo(abs(d + lw), 0.06));
  col = vec4(mix(col.rgb, c1, rimA), max(col.a, rimA));
  float inkD = d * max(1.0, 0.1 / max(lw, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a * step(d, 0.06));
}`,
});

/** The arm and the glowing wedge it leaves behind. */
export const radarSweep = defineShape({
  name: 'radar-sweep',
  about:
    'The radar arm and its trail: c0 the wedge, c1 the hot arm, c2 the wedge\'s far edge. Turns (rounded) is how many ' +
    'times it goes round per layer period; trail is the length of the wedge in turns; beam is the arm\'s half-width.',
  params: {
    radius: 0.9,
    /** Turns per period; rounded so the loop is seamless. */
    turns: 1,
    /** Length of the wedge behind the arm, in turns (0.25 is a quarter circle). */
    trail: 0.3,
    /** Half-width of the arm, in quad half-size units. */
    beam: 0.02,
    /** Brightness of the wedge, 0..1. */
    glow: 1,
    /** Multiplies everything here; 0 draws nothing. */
    gain: 1,
    solid: 0,
  },
  thin: 'beam',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float len = length(uv);
  float R = p_radius;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float turns = max(1.0, floor(p_turns + 0.5));
  float armT = fract(turns * U);
  float t = atan(uv.x, uv.y) / 6.2831853;
  float delta = fract(armT - t);                     // turns behind the arm, 0 at the arm
  float tl = max(p_trail, 0.02);
  float inDisc = fill(len - R * 0.97);
  // The wedge, brightest at the arm and thinning to nothing at its far edge. Flat themes draw it as a solid wedge in
  // two shades, half as long, since they have no see-through paint.
  float fall = clamp(1.0 - delta / tl, 0.0, 1.0);
  float softA = p_glow * 0.55 * fall * fall * (0.4 + 0.6 * smoothstep(0.0, 0.5, len / R));
  float flatLen = tl * 0.5;
  float flatA = step(delta, flatLen) * step(0.0035, p_glow) * step(0.002, p_gain) * (len > 0.03 ? 1.0 : 0.0);
  float wedgeA = mix(softA, flatA, S) * inDisc;
  vec3 wedgeC = mix(c0, c2, clamp(delta / tl, 0.0, 1.0) * 0.8);
  wedgeC = mix(wedgeC, c0, S * step(delta, flatLen * 0.45));
  wedgeC = mix(wedgeC, c2, S * (1.0 - step(delta, flatLen * 0.45)) * 0.7);
  // The arm: a line from the centre to the edge, hot in the middle, with a halo on glowing themes.
  vec2 dir = vec2(sin(armT * 6.2831853), cos(armT * 6.2831853));
  float along = dot(uv, dir);
  float perp = abs(uv.x * dir.y - uv.y * dir.x);
  float w = max(p_beam, 0.75 * px) * step(0.002, p_gain);
  float dArm = max(perp - w, max(-along, along - R * 0.97));
  float armA = max(fill(dArm), (1.0 - S) * EDGE * 0.6 * halo(max(dArm, 0.0), min(w * 3.0 + 0.03, 0.09)));
  float hotA = max(stroke(perp, w * 0.4), 0.0) * step(0.0, along) * step(along, R * 0.97);
  vec3 armC = mix(c0, c1, clamp(hotA + 0.35, 0.0, 1.0));
  vec3 rgb = mix(wedgeC, armC, step(0.01, armA));
  float a = max(wedgeA, armA) * p_gain;
  float inkD = dArm * max(1.0, 0.06 / max(w, 1e-4));
  return vec4(armA > 0.5 ? inked(armC, inkD) : rgb, a);
}`,
});

/** The returns: blips that flare as the arm passes over them and then fade slowly. */
export const radarBlips = defineShape({
  name: 'radar-blips',
  about:
    'Up to eight returns on the scope, placed by the play\'s number: c0 the blip, c1 its hot flare as the arm passes. ' +
    'turns must match the sweep (rounded); decay is how long a blip lasts after the arm, in turns.',
  params: {
    radius: 0.9,
    /** Blips drawn (rounded, 0 to 8). */
    n: 5,
    turns: 1,
    /** How long a blip stays after the arm passes, in turns. */
    decay: 0.5,
    /** Radius of a blip, in quad half-size units. */
    size: 0.05,
    /** Multiplies the size; 0 draws nothing. */
    gain: 1,
    solid: 0,
  },
  thin: 'size',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float turns = max(1.0, floor(p_turns + 0.5));
  float armT = fract(turns * U);
  float count = floor(p_n + 0.5);
  float dec = max(p_decay, 0.03);
  float cover = 0.0;
  float flare = 0.0;
  float glo = 0.0;
  float best = 0.0;
  float dMin = 1.0;
  for (int i = 0; i < 8; i++) {
    float onI = step(float(i) + 0.5, count);
    float fi = float(i);
    float ang = hash21(vec2(fi * 1.7 + 3.0, PLAY * 40.0 + 1.0));
    float rad = 0.2 + 0.7 * hash21(vec2(fi * 2.3 + 9.0, PLAY * 40.0 + 5.0));
    vec2 P = R * rad * vec2(sin(ang * 6.2831853), cos(ang * 6.2831853));
    float ph = fract(armT - ang);                       // turns since the arm passed
    float b = exp(-ph / dec);
    // Flat themes: the blip shrinks as it fades, and is gone when it would be under a pixel and a half.
    float r = p_size * p_gain * mix(0.55 + 0.45 * b, b, S) * mix(1.0, 1.0 + 0.8 * exp(-ph / 0.03), 1.0 - S);
    float dd = length(uv - P) - r;
    float vis = onI * step(0.75 * px, r) * step(0.004, p_gain);
    float a = fill(dd) * vis * mix(b, 1.0, S);
    cover = max(cover, a);
    float hot = fill(dd + r * 0.55) * vis * step(0.45, b + 0.0);
    flare = max(flare, hot * b);
    glo = max(glo, EDGE * 0.7 * halo(max(dd, 0.0), r * 2.2 + 0.02) * vis * b);
    float better = step(best + 1e-5, a);
    dMin = mix(dMin, dd, better);
    best = max(best, a);
  }
  vec3 rgb = mix(c0, c1, clamp(flare * 1.2, 0.0, 1.0));
  float aa = max(cover, glo * 0.6);
  return vec4(inked(rgb, dMin * 2.5), aa);
}`,
});

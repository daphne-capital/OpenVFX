// Shapes for a wok seen from the side: the steel wall that heats up, and the sheet of flame that climbs it.
//
// Both are drawn in the same quad. Every length is a fraction of the quad's half-size, and the bowl is a circle of
// radius `rb` centred `cy` above the middle of the quad (y up); `rim` is the half-angle in radians from the bottom of
// the bowl to its rim, so the wall is the part of that circle that lies below the rim.
import { defineShape } from '../core/define.ts';

/**
 * The flame: a sheet that lies against the inside of the wall and climbs it from the bottom to the rim (`front`, 0 to
 * 1, how far it has got), ragged where it licks, with two tongues that leap above the rim once it gets there.
 */
export const wokFlame = defineShape({
  name: 'wok-flame',
  about:
    'A sheet of flame on the inside of a bowl wall that climbs to the rim, with a tongue leaping over each rim end. ' +
    'c0 body, c1 white-hot root, c2 cool tips. Lengths are fractions of the quad half-size.',
  params: {
    rb: 0.5, cy: 0, rim: 1.15, front: 1, thick: 0.2, top: 0.4, leap: 0, white: 0, ragged: 0.6, tongues: 5, buzz: 9, bloom: 1,
  },
  // Its thickness is the depth of the sheet: a flat theme thins it as the flame sinks back.
  thin: 'thick',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_cy);
  float r = length(q);
  float a = atan(abs(q.x), -q.y);
  float s = a / max(p_rim, 0.1);
  float h = p_rb - r;
  float side = q.x < 0.0 ? 0.0 : 1.0;
  float clock = T * p_buzz;

  // The sheet: deeper in the middle of its climb, ragged where tongues of it lick up the wall, pointed at the front.
  float n = vnoise(vec2(s * p_tongues + side * 7.3 + PLAY * 31.0, clock));
  float n2 = vnoise(vec2(s * p_tongues * 2.3 + side * 3.1, 5.0 + PLAY * 9.0 - clock * 0.7));
  float rag = mix(1.0, 0.25 + 1.25 * n + 0.5 * n2, p_ragged);
  float lead = 1.0 - smoothstep(p_front - 0.24, p_front, s);
  float depth = p_thick * lead * rag * (0.55 + 0.45 * smoothstep(0.0, 0.2, s));
  float dS = max(max(h - depth, -h - 0.012), 0.02 - depth);

  // The tongues over the rim: a tapered flame that leans and sways, taller at one end of the rim than the other.
  float rimX = p_rb * sin(p_rim);
  float rimY = -p_rb * cos(p_rim);
  float dT = 1.0;
  float tipT = 0.0;
  float hgtMax = 0.0;
  for (int i = 0; i < 2; i++) {
    float fk = float(i);
    float nt = vnoise(vec2(side * 5.0 + fk * 9.1 + PLAY * 17.0, clock * 0.8));
    float hgt = p_top * p_leap * (fk < 0.5 ? 1.0 : 0.62) * (0.65 + 0.7 * nt);
    float w0 = max(0.75 * p_thick, 0.02) * (fk < 0.5 ? 1.0 : 0.7);
    vec2 tq = vec2(abs(q.x) - (rimX - (0.3 + 0.55 * fk) * p_thick), q.y - rimY);
    float t = clamp(tq.y / max(hgt, 0.001), 0.0, 1.0);
    float sway = sin(clock * 1.5 + side * 2.0 + fk * 2.4 + PLAY * 20.0) * w0 * 0.8 * t * t;
    float w = w0 * pow(1.0 - t, 0.75);
    float d = max(abs(tq.x - sway) - w, max(-tq.y - 0.05, tq.y - hgt));
    d = max(d, 0.02 - hgt);
    hgtMax = max(hgtMax, hgt);
    if (d < dT) { dT = d; tipT = t; }
  }

  float d = min(dS, dT);
  float cover = fill(d);
  // Soft themes add a bloom of the body colour round the flame.
  float reachS = halo(max(dS, 0.0), 0.1 + 0.4 * p_thick) * smoothstep(0.01, 0.06, depth);
  float reachT = halo(max(dT, 0.0), 0.1 + 0.4 * p_thick) * smoothstep(0.02, 0.1, hgtMax);
  float bloom = EDGE * 0.5 * p_bloom * max(reachS, reachT);
  vec3 body = c0;

  // Colour: white-hot at the root against the wall, the body in the middle, cooler tips. Flat themes step instead of blend.
  float k = dS <= dT ? clamp(h / max(depth, 0.001), 0.0, 1.0) : clamp(tipT * 1.25, 0.0, 1.0);
  vec3 smoothCol = k < 0.3 ? mix(c1, c0, k / 0.3) : mix(c0, c2, (k - 0.3) / 0.7);
  vec3 stepCol = k < 0.22 ? c1 : (k < 0.62 ? c0 : c2);
  vec3 col = mix(stepCol, smoothCol, clamp(EDGE * 1.6, 0.0, 1.0));
  // The white flicker, strongest on the upper wall and the tongues.
  float up = dS <= dT ? smoothstep(0.55, 0.95, s) : 1.0;
  col = mix(col, c1, clamp(p_white * (0.45 + 0.55 * n) * up, 0.0, 1.0));

  float inkD = d * max(1.0, 0.1 / max(p_thick, 0.02));
  vec3 rgb = inked(col, inkD);
  float al = max(cover, bloom);
  return vec4(mix(body, rgb, clamp(cover / max(al, 0.0001), 0.0, 1.0)), al);
}`,
});

/**
 * The wok's steel wall: a thin curved band that heats from the bottom up. c0 the glow it takes on, c1 white-hot, c2 the
 * cold steel. `heat` is how hot it is overall, `front` how far up the wall the heat has climbed.
 */
export const wokWall = defineShape({
  name: 'wok-wall',
  about:
    'The curved steel wall of a wok seen from the side, glowing from the bottom up to `front`. c0 glow, c1 white-hot, ' +
    'c2 cold steel. Lengths are fractions of the quad half-size.',
  params: { rb: 0.5, cy: 0, rim: 1.15, front: 1, heat: 0.8, w: 0.035, bloom: 1 },
  thin: 'w',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_cy);
  float r = length(q);
  float a = atan(abs(q.x), -q.y);
  float s = a / max(p_rim, 0.1);
  float d = max(abs(r - p_rb) - p_w, (a - p_rim) * p_rb);
  float hot = p_heat * (0.3 + 0.7 * (1.0 - smoothstep(p_front - 0.5, p_front + 0.1, s)));
  hot = clamp(hot * (p_w > 0.004 ? 1.0 : 0.0), 0.0, 1.0);
  float cover = fill(d);
  float bloom = EDGE * 0.7 * p_bloom * hot * halo(max(d, 0.0), 0.1 + 0.12 * hot) * (1.0 - smoothstep(0.0, 0.1, (a - p_rim) * p_rb));
  vec3 steel = mix(c2, c0, clamp(hot * 1.1, 0.0, 1.0));
  steel = mix(steel, c1, clamp(hot * hot * 1.3 - 0.35, 0.0, 1.0));
  float inkD = d * max(1.0, 0.12 / max(p_w, 0.004));
  vec3 rgb = inked(steel, inkD);
  float al = max(cover, bloom);
  return vec4(mix(c0, rgb, clamp(cover / max(al, 0.0001), 0.0, 1.0)), al);
}`,
});

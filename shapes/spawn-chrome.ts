// A liquid-chrome puddle that climbs up into the outline of a key, drawn as one signed-distance picture.
// The metal is a mirror: its surface slope picks a point of a small imagined room (a bright ceiling with windows
// over a dark floor, split by a sharp horizon), so the reflection stays crisp and moves as the shape changes.
import { defineShape } from '../core/define.ts';

export const chromeKey = defineShape({
  name: 'chrome-key',
  about:
    'A mirror-metal puddle and the key that climbs out of it. Mode 0 is the metal: c0 the bright ceiling it reflects, ' +
    'c1 the dark floor, c2 the windows and highlights. Mode 1 is a light laid over it: c0 a rim of coloured light, ' +
    'c1 a streak that sweeps across. The quad is 2 high; the puddle sits near the bottom and the key stands up from it.',
  params: {
    /** 0 is the puddle alone, 1 the finished key. */
    climb: 0,
    /** 0 whole, toward 1 the whole shape draws in to its foot and is gone. */
    shrink: 0,
    /** Puddle half-width and half-height, in quad units. */
    wide: 0.45,
    flat: 0.06,
    /** Puddle's sideways offset, in quad units. */
    xoff: 0,
    /** Outer radius of the key's bow (its round head), in quad units. */
    bow: 0.34,
    /** Half-width of the key's shaft. */
    stem: 0.07,
    /** Bit teeth along the shaft, 0 to 4. */
    teeth: 3,
    /** How much the rising column ripples, 0 to 1. */
    wob: 1,
    /** Mode 1 only: where the light streak is, 0 to 1 across the key. */
    sweep: 0,
    /** Mode 1 only: how wide the streak is, 0 to 1.6. */
    shine: 1,
    /** 0 the metal, 1 the light over it. */
    mode: 0,
  },
  glsl: `
const float Y0 = -0.8;
float chromeBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float chromeMin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
// The whole key: a ring for a bow, a shaft, a small shoulder under the bow and bit teeth along the shaft.
float chromeKeyD(vec2 p) {
  float R = p_bow;
  vec2 bc = vec2(0.0, 0.9 - R);
  float ring = abs(length(p - bc) - R * 0.71) - R * 0.29;
  float top = bc.y - R * 0.42;
  float hh = (top - Y0) * 0.5;
  float d = min(ring, chromeBox(p - vec2(0.0, Y0 + hh), vec2(p_stem, hh)));
  d = min(d, chromeBox(p - vec2(0.0, bc.y - R - 0.02), vec2(p_stem * 2.4, 0.03)));
  for (int i = 0; i < 4; i++) {
    float on = step(float(i) + 0.5, p_teeth);
    float len = 0.1 + 0.09 * hash21(vec2(float(i), 3.0));
    vec2 c = vec2(p_stem + len * 0.5 - 0.01, Y0 + 0.11 + 0.15 * float(i));
    float t = chromeBox(p - c, vec2(len * 0.5 + 0.01, 0.055));
    d = min(d, mix(1.0, t, on));
  }
  return d;
}
// The liquid: the key cut off at the height the climb has reached with a bead at its tip, joined to the puddle.
float chromeMap(vec2 p) {
  float yc = mix(Y0 - 0.02, 0.95, p_climb);
  float wob = p_wob * 0.04 * sin(p.x * 23.0 + T * 8.0) * (1.0 - p_climb) * smoothstep(0.0, 0.1, p_climb);
  float cut = p.y - yc - wob;
  float k = chromeKeyD(p);
  float col = -chromeMin(-k, -cut, 0.06);
  float rb = p_stem * 1.7 * (1.0 - smoothstep(0.5, 0.68, p_climb)) * smoothstep(0.0, 0.1, p_climb);
  float bead = length(p - vec2(0.0, yc - 0.01 + wob)) - rb;
  col = chromeMin(col, bead, 0.07);
  float pd = (length((p - vec2(p_xoff, Y0)) / vec2(max(p_wide, 0.001), max(p_flat, 0.001))) - 1.0) * min(p_wide, p_flat);
  return chromeMin(col, pd, 0.1);
}
vec4 shape(vec2 uv) {
  float s = max(1.0 - p_shrink, 0.02);
  vec2 q = (uv - vec2(0.0, Y0)) / s + vec2(0.0, Y0);
  float dm = chromeMap(q);
  float d = dm * s;
  float gone = step(0.1, s);
  float cover = fillw(d, 0.18) * gone;
  float w = mix(0.012, 0.07, EDGE);
  if (p_mode > 0.5) {
    // Light over the metal: a rim just inside the edge, and a streak sweeping across.
    float rimW = 0.04 * mix(1.0, 0.7, EDGE);
    float rim = fillw(d + 0.014, 0.1) * (1.0 - fillw(d + 0.014 + rimW, 0.1));
    float x = q.x * 0.62 + q.y * 0.78;
    float centre = mix(-1.7, 1.7, p_sweep);
    float band1 = 1.0 - smoothstep(0.0, w * 1.6 + 0.004, abs(x - centre) - 0.07 * p_shine);
    float band2 = 1.0 - smoothstep(0.0, w * 1.6 + 0.004, abs(x - centre + 0.24) - 0.025 * p_shine);
    float streak = max(band1, band2) * step(0.02, p_shine);
    float a = cover * max(rim, streak);
    return vec4(mix(c0, c1, streak), a);
  }
  float e = 0.01;
  vec2 g = vec2(chromeMap(q + vec2(e, 0.0)) - chromeMap(q - vec2(e, 0.0)),
                chromeMap(q + vec2(0.0, e)) - chromeMap(q - vec2(0.0, e)));
  vec2 n2 = g / max(length(g), 1e-4);
  float depth = clamp(-dm / 0.09, 0.0, 1.0);
  vec3 n = normalize(vec3(n2 * (1.0 - depth) * 1.25, 0.3 + 0.7 * depth));
  // Where the surface looks in the room.
  vec2 r = vec2(2.0 * n.z * n.x, 2.0 * n.z * n.y);
  vec2 en = r + vec2(q.x * 0.5, q.y * 0.45 + 0.2);
  float sky = smoothstep(-w, w, en.y);
  float boards = step(0.5, fract(en.x * 3.2 + en.y * 0.6));
  vec3 floorC = c1 * mix(0.55, 1.0, boards);
  float beam = smoothstep(-w, w, abs(fract(en.y * 2.3 + en.x * 0.5) - 0.5) - 0.34);
  vec3 skyC = mix(c0 * 0.78, c0, smoothstep(0.0, 0.6, en.y));
  skyC = mix(skyC, mix(c1, c0, 0.15) * 0.9, beam);
  vec2 wq = vec2(fract(en.x * 1.3 + 0.15) - 0.5, en.y - 0.45);
  float win = 1.0 - smoothstep(-w, w, max(abs(wq.x) - 0.2, abs(wq.y) - 0.17));
  win *= step(0.035, abs(wq.x)) * step(0.03, abs(wq.y));
  float line = 1.0 - smoothstep(0.0, w * 1.5 + 0.004, abs(en.y));
  vec3 col = mix(floorC, skyC, sky);
  col = mix(col, c2, win * sky);
  col = mix(col, c2, line * 0.75);
  float sp = pow(max(dot(n, normalize(vec3(-0.45, 0.65, 0.6))), 0.0), 36.0);
  col = mix(col, c2, smoothstep(0.3, 0.6, sp));
  return vec4(inked(col, d), cover);
}`,
});

// A dome hatch: an arched door in a sealed rim, with two leaves that slide away into the sides, and the frost that
// forms on the rim. Both shapes share one door outline, in the quad's own units, so the frost sits exactly on the rim.
import { defineShape } from '../core/define.ts';

const DOOR = { w: 0.6, h: 0.75, r: 0.5, rim: 0.07 } as const;

// Distance to the door outline, in units, negative inside: an arch above and nearly square corners below. The door
// is centred in its quad; w and h are its half width and half height.
const OUTLINE = `
float doorD(vec2 q) {
  vec2 b = vec2(p_w, p_h);
  float r = min(q.y > 0.0 ? p_r : 0.05, min(b.x, b.y));
  vec2 k = abs(q) - b + r;
  return length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - r;
}
`;

/**
 * The hatch. c0 is a leaf of the door, c1 the rim and the seams of the leaves, c2 the light inside. open (0..1) is how
 * far the leaves have slid apart, lit how brightly the inside glows into the air round the door.
 */
export const hatchDoor = defineShape({
  name: 'hatch-door',
  about: 'An arched airlock hatch in a rim: two leaves that slide apart over a lit inside.',
  params: { ...DOOR, open: 0, lit: 0 },
  thin: 'rim',
  glsl: `${OUTLINE}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float sy = SIZE.y;
  float d = doorD(q);
  float rimHalf = 0.5 * p_rim;
  float rimCov = fill((abs(d + rimHalf) - rimHalf) / sy);
  float inside = fill((d + p_rim) / sy);
  // The leaves slide into the sides: what is left of them is the part beyond edgeX.
  float edgeX = p_open * (p_w - p_rim);
  float leafCov = fill((edgeX - abs(q.x)) / sy);
  float line = stroke((fract(q.y * 2.6) - 0.5) / sy * 0.4, 0.006 / sy);
  vec3 leaf = mix(c0, c1, 0.55 * line + 0.35 * (1.0 - smoothstep(0.0, 0.05, abs(abs(q.x) - edgeX))));
  float glowIn = 0.78 + 0.22 * smoothstep(p_h, -p_h, q.y);
  vec3 room = c2 * glowIn;
  vec3 body = mix(room, leaf, leafCov);
  vec3 col = mix(body, c1, rimCov);
  float edge = 1.0 - smoothstep(0.7, 0.98, max(abs(uv.x), abs(uv.y)));
  float bloom = EDGE * p_lit * 0.6 * halo(max(d, 0.0), 0.7) * edge * (1.0 - fill(d / sy));
  float cover = max(rimCov, inside);
  vec3 inkedCol = inked(col, d / sy * max(1.0, 0.03 / sy));
  return vec4(mix(c2, inkedCol, step(0.001, cover)), max(cover, bloom));
}`,
});

/**
 * Frost on the rim. amount (0..1) is how far it has grown: crystals spread from the rim line out and in, thicker
 * as it grows. c0 is the body of the frost, c1 its brightest crystals.
 */
export const hatchFrost = defineShape({
  name: 'hatch-frost',
  about: 'Frost crystals growing along the rim of a hatch; amount is how far it has spread.',
  params: { ...DOOR, amount: 0 },
  thin: 'amount',
  glsl: `${OUTLINE}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float sy = SIZE.y;
  float d = doorD(q);
  float band = 0.04 + p_rim * (0.6 + 2.4 * p_amount);
  float off = abs(d + p_rim * 0.5);
  float inBand = fill((off - band) / sy);
  float nz = 0.6 * vnoise(q * 15.0 + PLAY * 40.0) + 0.4 * vnoise(q * 34.0 + PLAY * 9.0);
  float near = 1.0 - clamp(off / band, 0.0, 1.0);
  float thr = 1.0 - p_amount * 1.2 * (0.3 + 0.7 * near);
  float on = EDGE > 0.2 ? smoothstep(thr - 0.05, thr + 0.05, nz) : step(thr, nz);
  vec3 col = mix(c0, c1, smoothstep(thr, 1.0, nz));
  return vec4(col, inBand * on);
}`,
});

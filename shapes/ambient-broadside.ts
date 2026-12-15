// Shapes for a ship's broadside: the gunwale with its row of guns, and the muzzle flashes that run down it. Both lay the
// guns out the same way (n of them side by side across the quad's width), so one set of parameters places both.
import { defineShape } from '../core/define.ts';

const LAYOUT = `
// The gun the pixel belongs to, and its centre x in units. cell is the width one gun gets, in units.
float gunCell() { return 2.0 * p_half / max(p_n, 1.0); }
float gunIndex(float wx) { return clamp(floor((wx + p_half) / gunCell()), 0.0, max(p_n, 1.0) - 1.0); }
float gunX(float k) { return -p_half + (k + 0.5) * gunCell(); }
`;

/** The rail of the gunwale with a stubby gun at every position. */
export const gunwale = defineShape({
  name: 'gunwale',
  about: 'A ship rail seen side on, with n short guns poking up from it: c0 the rail, c1 the guns. half is half the length of the row, in units; base is where the top of the rail is, in units from the quad centre; gun 0 leaves the guns out and thick 0 the rail.',
  params: { n: 8, half: 2.4, base: 0, thick: 0.1, gun: 0.1 },
  glsl: `${LAYOUT}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float rail = max(abs(w.y - (p_base - p_thick)) - p_thick, abs(w.x) - p_half);
  float k = gunIndex(w.x);
  vec2 q = vec2(w.x - gunX(k), w.y - (p_base + p_gun * 0.5));
  float g = max(abs(q.x) - p_gun * 0.55, abs(q.y) - p_gun * 0.5);
  float dr = rail / SIZE.x;
  float dg = g / SIZE.x;
  float cr = fillw(dr, 0.05) * step(0.004, p_thick);
  float cg = fillw(dg, 0.04) * step(0.004, p_gun);
  vec3 rgb = mix(inked(c0, dr), inked(c1, dg), cg);
  return vec4(rgb, max(cr, cg));
}`,
});

/** Muzzle flashes, one per gun, each lit in turn. */
export const muzzleFlashes = defineShape({
  name: 'muzzle-flashes',
  about: 'A row of n guns over a half-length of p_half units firing in turn, gun k from p_start + k * p_gap seconds, each a bloom with a tongue of flame upward: c0 the flame, c1 its hot heart, c2 the rim. size is the flash radius in units (held under half a gun spacing); each shrinks away over p_life seconds, so flat themes see no fade. base is the guns\' y from the quad centre.',
  params: { n: 8, half: 2.4, base: -0.8, size: 0.25, start: 0.15, gap: 0.08, life: 0.22 },
  thin: '',
  glsl: `${LAYOUT}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float k = gunIndex(w.x);
  float age = (T - p_start - k * p_gap) / max(p_life, 0.01);
  if (age < 0.0 || age > 1.0) return vec4(0.0);
  float e = age < 0.2 ? age / 0.2 : 1.0 - (age - 0.2) / 0.8;
  e = e * e * (3.0 - 2.0 * e);
  float R = min(p_size, 0.5 * gunCell()) * e;
  if (R < 0.004) return vec4(0.0);
  vec2 q = vec2(w.x - gunX(k), w.y - p_base);
  float bloom = length(q - vec2(0.0, 0.5 * R)) - 0.75 * R;
  float tall = 3.2 * R;
  float tongue = max(abs(q.x) - 0.5 * R * (1.0 - clamp(q.y / tall, 0.0, 1.0)), max(q.y - tall, -q.y));
  float d = min(bloom, tongue) / SIZE.x;
  float heart = (min(length(q - vec2(0.0, 0.4 * R)) - 0.42 * R, max(abs(q.x) - 0.26 * R * (1.0 - clamp(q.y / (2.0 * R), 0.0, 1.0)), max(q.y - 2.0 * R, -q.y)))) / SIZE.x;
  float cover = fillw(d, 0.08);
  float glow = EDGE * 0.45 * halo(max(d, 0.0), 1.2 * R / SIZE.x + 0.01);
  vec3 rgb = mix(inked(c0, d), c1, fillw(heart, 0.05));
  float a = max(cover, glow);
  return vec4(mix(c2, rgb, clamp(cover / max(a, 0.0001), 0.0, 1.0)), a);
}`,
});

import { defineShape } from '../core/define.ts';

// Work in distances from the nearest corner. The two unequal pitches keep the
// horizontal and vertical runs of ice from looking like a mirrored triangle.
export const cornerShelf = defineShape({
  name: 'corner-shelf',
  about: 'A serrated shelf of ice with alternating, triangular cut faces.',
  params: { reach: 0.7, cut: 9, depth: 0.5, front: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (1.0 - abs(uv)) / max(0.01, p_reach);
  float key = PLAY * 4.0 + step(0.0, uv.x) + 2.0 * step(0.0, uv.y);
  float across = (q.x - q.y) * 0.7071;
  float along = (q.x + q.y) * 0.7071;
  float lane = across * p_cut + key;
  float ridge = abs(fract(lane) - 0.5) * 2.0;
  float plane = fract(lane * 0.53 + along * 4.0);
  float tooth = 0.12 * ridge + 0.07 * abs(fract(lane * 2.5) - 0.5);
  float d = (along - p_front * (p_depth + 0.29 * abs(across) - tooth)) * p_reach;
  vec3 face = mix(c0, c1, 0.14 + 0.64 * step(ridge, plane));
  face = mix(face, c2, 0.47 * step(0.72, ridge) + 0.5 * fillw(abs(d) - 0.012, 0.03));
  return vec4(inked(face, d * 4.0), fillw(d, 0.065));
}`,
});

// Divide a quarter turn into sectors. Each sector owns one growing spine with
// pairs of shorter sixty-degree branches; only its nearest pair needs evaluating.
const fan = `
  vec2 q = (1.0 - abs(uv)) / max(0.01, p_reach);
  float key = 1.0 + step(0.0, uv.x) + 2.0 * step(0.0, uv.y);
  float sector = 1.5707963 / p_count;
  float index = floor(atan(q.y, max(q.x, 0.0001)) / sector);
  float dice = hash21(vec2(index + key * 3.0, PLAY * 7.0 + key));
  float angle = (index + 0.38 + 0.24 * dice) * sector;
  vec2 axis = vec2(cos(angle), sin(angle));
  float h = dot(q, axis);
  float x = dot(q, vec2(-axis.y, axis.x));
  float tip = (0.76 + 0.24 * dice) * p_front;
`;

export const cornerFronds = defineShape({
  name: 'corner-fronds',
  about: 'Ice ferns growing in fans from the four corners of the view.',
  params: { reach: 0.7, count: 5, width: 0.02, front: 1 },
  glsl: `vec4 shape(vec2 uv) {${fan}
  float left = tip - h;
  float w = p_width * clamp(left * 8.0, 0.0, 1.0);
  float stem = max(abs(x) - w, -left);
  float pitch = 0.116;
  float fork = h - abs(x) * 0.86;
  float node = floor(fork / pitch + 0.5) * pitch;
  float spread = min((tip - node) * 0.65, node * sector * 0.47);
  float barbs = max(abs(fork - node) - w * 0.86, abs(x) - spread);
  float d = min(stem, barbs) * p_reach;
  vec3 ice = mix(c1, c0, step(0.0, x));
  ice = mix(ice, c2, 0.75 * step(abs(x), w * 0.45) + 0.24 * step(barbs, stem));
  return vec4(ice, fillw(d, 0.014));
}`,
});

export const cornerGleam = defineShape({
  name: 'corner-gleam',
  about: 'Diamond glints catch in sequence just behind the tips of the ice ferns.',
  params: { reach: 0.7, count: 5, radius: 0.06, front: 1, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {${fan}
  vec2 v = abs(q - axis * tip * (0.79 + 0.1 * dice));
  float shine = 1.0 - smoothstep(0.0, 0.36, abs(p_sweep - dice));
  float r = p_radius * (0.3 + shine) * p_front;
  float d = (max(v.x, v.y) + 3.6 * min(v.x, v.y) - r) * p_reach;
  float a = max(fillw(d, 0.018), EDGE * 0.55 * halo(length(v), max(r, 0.001)));
  return vec4(mix(c0, c1, shine), a);
}`,
});

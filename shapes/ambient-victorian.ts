// Shapes for the lamplighter's rounds: a row of street lamps, a walking lamplighter and halos that merge.
import { defineShape } from '../core/define.ts';

/**
 * A row of up to six gas lamps standing on the ground, seen from the side and spaced `spacing` units apart, centred on
 * the quad. Each lamp lights when its turn comes (`first` seconds for the first, `step` seconds between lamps): its glass
 * warms from dark to lit and its flame flares up, over-bright, then settles. The quad's bottom edge is 0.15 units below the
 * ground; `rise` squashes the whole row toward the ground (1 stands, 0 is flat).
 */
export const lampPosts = defineShape({
  name: 'lamp-posts',
  about: 'A row of street lamps lighting one after another: c0 the iron post, c1 the lit glass and flame, c2 the brass base, collar and cap.',
  params: { count: 4, spacing: 1.8, height: 3, first: 0.3, step: 0.7, flare: 1, rise: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float y = (q.y + SIZE.y - 0.15) / max(p_rise, 0.04);
  float n = clamp(p_count, 1.0, 6.0);
  float H = p_height;
  float dIron = 1e3;
  float dBrass = 1e3;
  float dAll = 1e3;
  float glassCov = 0.0;
  float glassLit = 0.0;
  float flameCov = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, n);
    float lx = q.x - (fi - (n - 1.0) * 0.5) * p_spacing;
    float age = T - p_first - fi * p_step;
    float lit = age < 0.0 ? 0.0 : 1.0 - exp(-age * 5.0 * p_flare);
    float dPost = max(abs(lx) - 0.08, max(y - H, -y));
    float dBase = max(abs(lx) - 0.19, max(y - 0.3, -y));
    float dCollar = max(abs(lx) - 0.14, abs(y - (H - 0.04)) - 0.05);
    float lan = clamp((y - H) / 0.42, 0.0, 1.0);
    float dGlass = max(abs(lx) - (0.16 + 0.05 * lan), max(y - (H + 0.42), H - y));
    float dCap = max(abs(lx) - 0.27 * (1.0 - (y - H - 0.42) / 0.13), max(y - (H + 0.55), H + 0.42 - y));
    float dBar = max(abs(lx) - 0.23, abs(y - (H + 0.57)) - 0.025);
    float dBr = min(min(dBase, dCollar), min(dCap, dBar));
    float dI = min(dPost, dBr);
    dBrass = min(dBrass, mix(1e3, dBr, on));
    dIron = min(dIron, mix(1e3, dI, on));
    dAll = min(dAll, mix(1e3, min(dI, dGlass), on));
    float gc = fill(dGlass * 2.0) * on;
    glassCov += gc;
    glassLit += gc * lit;
    float size = 0.07 * (lit * (1.0 + 0.1 * sin(T * 21.0 + fi * 4.0)) + 0.9 * exp(-max(age, 0.0) * 4.0 * p_flare) * step(0.0, age)) * step(0.0, age);
    float dFlame = length(vec2(lx, (y - (H + 0.2)) * 0.72)) - size;
    flameCov = max(flameCov, fillw(dFlame * 3.0, 0.15) * on * step(0.0, age));
  }
  float ironCov = fill(dIron * 2.0);
  vec3 glass = mix(c0 * 0.55, c1 * 0.85, glassLit / max(glassCov, 0.001));
  vec3 col = mix(c0, c2, fill(dBrass * 2.0));
  col = mix(col, glass, clamp(glassCov, 0.0, 1.0));
  col = mix(col, min(c1 * 1.6, vec3(1.0)), flameCov);
  return vec4(inked(col, dAll * 1.5), max(max(ironCov, glassCov), flameCov));
}`,
});

/**
 * A lamplighter walking toward +x with a long lamp-pole over his shoulder, in silhouette: a top hat, a long coat and
 * two swinging legs. `phase` is the walk cycle in radians, `tip` how bright the taper at the pole's end burns (0 to 1),
 * `rise` squashes him toward the ground (1 stands). His feet are at the bottom of the quad, 0.1 units above its edge, and
 * he stands 0.3 units right of the quad's centre.
 */
export const lamplighter = defineShape({
  name: 'lamplighter',
  about: 'A top-hatted lamplighter in silhouette with a long pole: c0 his dark coat, c1 the taper at the pole\'s end and c2 its flare.',
  params: { phase: 0, tip: 0, rise: 1 },
  glsl: `float cap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 p = vec2(q.x + 0.3, (q.y + SIZE.y - 0.1) / max(p_rise, 0.04));
  float sw = sin(p_phase) * 0.2;
  float lift = max(0.0, cos(p_phase)) * 0.04;
  float legA = cap(p, vec2(0.0, 0.66), vec2(sw, 0.07 + lift), 0.07);
  float legB = cap(p, vec2(0.0, 0.66), vec2(-sw, 0.07 + 0.04 - lift), 0.07);
  float coat = min(cap(p, vec2(0.0, 0.58), vec2(0.0, 1.08), 0.19), cap(p, vec2(-0.03, 0.5), vec2(-0.05, 0.72), 0.24));
  float head = length(p - vec2(0.03, 1.3)) - 0.13;
  float hat = max(abs(p.x - 0.03) - 0.1, abs(p.y - 1.5) - 0.11);
  float brim = max(abs(p.x - 0.03) - 0.18, abs(p.y - 1.4) - 0.022);
  float arm = cap(p, vec2(0.08, 1.05), vec2(0.34, 1.16), 0.06);
  float pole = cap(p, vec2(0.18, 0.9), vec2(0.9, 2.0), 0.03);
  float body = min(min(min(legA, legB), min(coat, head)), min(min(hat, brim), min(arm, pole)));
  float tip = length(p - vec2(0.9, 2.02)) - (0.05 + 0.07 * p_tip);
  vec3 col = c0 * 0.75;
  col = mix(col, mix(c1, c2, p_tip), fill(tip * 2.0));
  float a = max(fillw(body * 3.0, 0.25), fill(tip * 2.0));
  return vec4(inked(col, min(body, tip) * 1.5), a);
}`,
});

/**
 * Halos spreading from up to six lamps in a row (`count`, `spacing`), each starting when its lamp lights (`first`, then
 * `step` seconds apart) and widening to `radius` over `grow` seconds, with a small overshoot. Where they meet they merge:
 * two contour lines run round the union of the halos, and in soft styles a warm glow fills it. Lying in the ground plane,
 * `flat` narrows the halos across the street, so the merged halos become a corridor. `scale` shrinks every halo (1 full,
 * 0 gone). Measured from the quad's centre, the row is centred on it.
 */
export const lampHalos = defineShape({
  name: 'lamp-halos',
  about: 'Halos widening from a row of lamps until they merge: c0 the outer line and glow, c1 the inner line and warm core, c2 the first flare.',
  params: { count: 4, spacing: 1.8, radius: 1.3, first: 0.3, step: 0.7, grow: 1.1, flat: 1, scale: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  q.y = q.y / max(p_flat, 0.2);
  float n = clamp(p_count, 1.0, 6.0);
  float sd = 1e3;
  float g = 0.0;
  float fresh = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, n);
    float age = T - p_first - fi * p_step;
    float k = clamp(age / p_grow, 0.0, 1.0);
    float pop = 1.0 + 0.1 * exp(-max(age, 0.0) * 5.0);
    float r = p_radius * p_scale * (1.0 - pow(1.0 - k, 3.0)) * pop * step(0.0, age) * on;
    float dist = length(q - vec2((fi - (n - 1.0) * 0.5) * p_spacing, 0.0));
    float d = dist - r;
    sd = min(sd, mix(1e3, d, step(0.01, r)));
    g += pow(max(0.0, 1.0 - dist / max(r, 0.01)), 2.0) * step(0.01, r);
    fresh = max(fresh, exp(-max(age, 0.0) * 6.0) * step(0.0, age) * step(0.01, r) * on * (1.0 - smoothstep(0.0, 0.5, dist / max(r, 0.01) - 0.3)));
  }
  float rad = max(p_radius, 0.1);
  float w = 0.035 + 0.02 * p_radius;
  float outer = stroke(sd, w) * step(sd, 1.0);
  float inner = stroke(sd + 0.32 * rad, w * 0.8);
  float glowA = (1.0 - exp(-1.3 * g)) * 0.7 * EDGE;
  float line = max(outer, inner * step(sd, -0.32 * rad + w));
  float a = max(line * mix(0.9, 0.55, EDGE), glowA);
  vec3 col = mix(mix(c0, c1, clamp(g * 0.45, 0.0, 1.0)), c1, inner);
  col = mix(col, c2, fresh * 0.8);
  return vec4(col, a);
}`,
});

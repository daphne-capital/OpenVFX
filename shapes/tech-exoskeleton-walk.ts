import { defineShape } from '../core/define.ts';

// The limb runs left to right in its own frame. The narrow return rail and
// the exposed length of piston on the other side belong to the same hinge.
export const driveLink = defineShape({
  name: 'exo-drive-link',
  about: 'A strapped sleeve between two pivots, with a sliding rod in a bevelled cylinder.',
  params: { bore: 0.6, travel: 0.5, lengthRatio: 1.4, crossRatio: 1.3, aspect: 2, startHub: 0.3, endHub: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_lengthRatio, p_crossRatio);
  float sleeve = max(abs(q.y + 0.12) - 0.39, abs(q.x) - 0.91);
  float collar = max(abs(q.y + 0.08) - 0.63, abs(abs(q.x + 0.04) - 0.55) - 0.09);
  float rod = max(abs(q.y - 0.58) - 0.10, abs(q.x) - 0.61);
  float shell = max(abs(q.y - 0.48) - 0.34 * p_bore, max(-q.x - 0.64, q.x - 0.35 * p_travel - 0.04));
  float plate = max(abs(q.x + 0.10) - 0.62, abs(q.y + 0.21) - 0.49 * p_bore + max(0.0, q.x) * 0.22);
  plate = max(plate, abs(q.x + 0.10) + abs(q.y + 0.21) * 0.5 - 0.72);
  float d = min(min(sleeve, collar), min(plate, min(rod, shell)));
  vec3 col = mix(c0, c2, step(rod, 0.0));
  col = mix(col, c1, step(shell, 0.0));
  col = mix(col, c2, step(collar, 0.0));
  col = mix(col, mix(c1, c2, 0.38 * step(q.y, -0.30)), step(plate, 0.0));
  float cut = max(abs(q.y + 0.12) - 0.065, abs(q.x + 0.19) - 0.32);
  col = mix(col, c0, step(cut, 0.0));
  // Both ends use the same aspect correction so the axles remain circular
  // as the player changes plate thickness independently of motor diameter.
  vec2 axle = vec2((abs(uv.x) - 1.0 / p_lengthRatio) * p_aspect, uv.y);
  float hub = mix(p_startHub, p_endHub, step(0.0, uv.x));
  float r = length(axle);
  float rim = r - hub;
  vec3 bearing = mix(c0, c2, step(r, 0.78 * hub) * step(0.51 * hub, r) * step(0.14 * hub, abs(axle.x)));
  bearing = mix(bearing, c1, step(r, 0.32 * hub));
  col = mix(col, bearing, step(rim, 0.0));
  d = min(d / p_crossRatio, rim);
  return vec4(inked(col, d), fillw(d, 0.20));
}`,
});

export const driveBoot = defineShape({
  name: 'exo-drive-boot',
  about: 'A rocker sole with a notched heel and reinforced toe cap.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float sole = max(abs(uv.y + 0.57) - 0.18, abs(uv.x) - 0.95);
  sole = max(sole, -uv.y + uv.x * 0.6 - 1.19);
  sole = max(sole, min(0.11 - abs(uv.x + 0.27), -uv.y - 0.56));
  float foot = max(max(abs(uv.x + 0.02) - 0.86, -uv.y - 0.47), uv.y - 0.20 + 0.50 * uv.x);
  float cuff = max(abs(uv.x + 0.46) - 0.37, abs(uv.y - 0.18) - 0.60);
  float d = min(sole, min(foot, cuff));
  vec3 col = mix(c0, c1, step(foot, 0.0));
  col = mix(col, c2, step(0.38, uv.x + uv.y * 0.28) * step(foot, 0.0));
  col = mix(col, c2, step(uv.y, -0.56));
  return vec4(inked(col, d), fillw(d, 0.3));
}`,
});

export const driveHarness = defineShape({
  name: 'exo-drive-harness',
  about: 'Profile of a helmeted wearer leaning into a vented pack and chest yoke.',
  params: { lean: 0.14, pack: 0.22, slots: 3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_lean * (uv.y + 0.85), 0.0);
  float spine = max(abs(q.x + 0.02) - 0.21, abs(q.y + 0.20) - 0.68);
  float belt = max(abs(q.x) - 0.33, abs(q.y + 0.79) - 0.12);
  float vest = max(abs(q.x - 0.09) - 0.35 + max(0.0, -q.y) * 0.29, abs(q.y + 0.08) - 0.40);
  vest = max(vest, q.x + 0.56 * q.y - 0.49);
  float pack = max(abs(q.x + 0.28 + p_pack * 0.5) - p_pack * 0.5, abs(q.y + 0.14) - 0.45);
  pack = max(pack, -q.x + 0.54 * abs(q.y + 0.14) - 0.46 - p_pack);
  float brace = max(abs(q.x + 0.25) - 0.08, abs(q.y + 0.27) - 0.55);
  vec2 h = q - vec2(0.14, 0.64);
  float helmet = max(length(h * vec2(0.90, 1.0)) - 0.27, -h.y - 0.21);
  float jaw = max(abs(h.x - 0.15) - 0.13, abs(h.y + 0.15) - 0.12);
  float visor = max(abs(h.y - 0.025 + h.x * 0.13) - 0.082, abs(h.x - 0.18) - 0.17);
  float d = min(min(min(spine, belt), min(pack, brace)), min(vest, min(helmet, min(jaw, visor))));
  vec3 col = mix(c0, c1, step(vest, 0.0) * step(0.08, q.x));
  col = mix(col, c2, step(vest, 0.0) * step(0.21, q.x + q.y * 0.35) * step(0.06, q.y));
  col = mix(col, c1, step(pack, 0.0));
  float vents = step(0.5, fract((q.y + 0.46) * p_slots / 0.64));
  col = mix(col, c0, step(pack, -0.045) * step(abs(q.y + 0.14), 0.32) * vents);
  col = mix(col, c2, step(brace, 0.0));
  col = mix(col, c1, step(belt, 0.0));
  col = mix(col, c1, step(helmet, 0.0) * step(-0.02, h.y));
  col = mix(col, c2, step(visor, 0.0));
  return vec4(inked(col, d * 1.55), fillw(d, 0.12));
}`,
});

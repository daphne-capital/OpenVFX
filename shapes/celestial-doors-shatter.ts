import { defineShape } from '../core/index.ts';

// Mirrored lancet leaves. The expanding break travels along the same fault
// lines that light up before the two leaves give way.
export const celestialDoors = defineShape({
  name: 'celestial-doors',
  about: 'Twin vaulted doors with recessed panels, ring pulls and a spreading star fracture.',
  params: { split: 0, charge: 0, breadth: 1, trim: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x) / p_breadth, uv.y);
    float arch = length(vec2(q.x + 0.19, max(q.y - 0.24, 0.0))) - 0.735;
    float door = max(arch, -q.y - 0.86);
    float leaf = max(door, 0.018 - q.x);
    float recess = max(max(arch + 0.108, -q.y - 0.746), 0.096 - q.x);
    float trim = min(abs(door + 0.048), abs(q.x - 0.055));
    float inset = min(abs(recess), abs(q.y + 0.39) + max(0.0, recess));
    float pull = abs(length(q - vec2(0.149, -0.193)) - 0.052);
    float pin = length(q - vec2(0.149, -0.128)) - 0.032;
    vec2 ornament = abs(q - vec2(0.266, 0.247));
    float diamond = ornament.x + 0.38 * ornament.y - 0.077;
    float studs = length(vec2(q.x - 0.266, abs(q.y + 0.561) * 0.65)) - 0.036;
    vec3 paint = mix(c0, c1, 0.18 + 0.24 * (q.y + 0.86));
    paint = mix(paint, c0, fillw(recess, 0.2) * 0.79);
    paint = mix(paint, c1, stroke(inset, 0.46 * p_trim));
    paint = mix(paint, c2, stroke(trim, p_trim));
    paint = mix(paint, c2, fillw(min(min(diamond, studs), pin), 0.09));
    paint = mix(paint, c2, stroke(pull, 0.033));
    vec2 v = uv * vec2(1.15, 0.93);
    float r = length(v);
    float a = atan(v.y, v.x + 0.00001);
    float fault = abs(fract(1.59 * a + 0.29 * sin(17.0 * r + 3.0 * a) + PLAY) - 0.5) * r;
    float branch = abs(fract(3.65 * r + 0.21 * sin(7.0 * a) + 0.23 * sin(13.0 * a)) - 0.5);
    float crack = min(fault, branch * 0.31);
    float front = r + 0.07 * sin(9.0 * a) + 0.1 * sin(15.0 * a) + 1.2 * crack;
    float broken = p_split * 1.51 - front - 0.16;
    float fire = smoothstep(r, r + 0.24, p_charge * 1.31) * fillw(crack - 0.017 - 0.023 * p_split, 0.046);
    paint = mix(paint, c2, max(fire, smoothstep(-0.12, -0.025, broken)));
    float d = max(leaf, broken);
    return vec4(inked(paint, d), fillw(d, 0.22));
  }`,
});

export const vaultStar = defineShape({
  name: 'vault-star',
  about: 'A long pole star with four shorter diagonal rays and an inset compass rose.',
  params: { waist: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    vec2 b = vec2(abs(a.x - a.y), a.x + a.y) * 0.7071;
    float rays = min(a.x + a.y * p_waist, a.y + a.x * p_waist * 1.23) - p_waist * 0.95;
    float small = b.x + b.y * p_waist * 1.13 - p_waist * 0.63;
    float d = min(rays, small);
    float rim = abs(length(uv) - 0.356) - 0.024;
    vec3 tint = mix(c1, c0, 1.0 - smoothstep(0.06, 0.49, length(uv)));
    return vec4(mix(c2, tint, fillw(d, 0.13)), fillw(min(d, rim), 0.14));
  }`,
});

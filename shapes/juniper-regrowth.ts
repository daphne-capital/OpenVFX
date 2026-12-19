import { defineShape } from '../core/define.ts';

// The ends of each billet overlap its neighbours. The hot seams cool before the new growth opens.
export const juniperBark = defineShape({
  name: 'juniper-bark',
  about: 'Scorched tapered wood with a broken ash rim and cooling splits between flakes of bark.',
  params: {
    ax: 0, ay: 0, ar: 0, bx: 0, by: 0, br: 0, cx: 0, cy: 0, cr: 0, dx: 0, dy: 0, dr: 0,
    heat: 1, tint: 0, fork: 0,
  },
  glsl: `vec3 limb(vec2 pt, vec2 end, float width) {
    float len = max(.001, length(end));
    vec2 dir = end / len;
    float t = clamp(dot(pt, dir) / len, 0., 1.);
    float r = abs(width);
    float y = dot(pt, vec2(-dir.y, dir.x)) - .12 * r * sin(6.283 * t) * sin(11. * SEED);
    float flake = vnoise(vec2(t * 5., 1.9 * y / max(r, .001)) + 12. * SEED);
    float radius = r * mix(.76, .39, width < 0. ? 1. - t : t) * (.86 + .26 * flake);
    float d = length(vec2(dot(pt, dir) - len * t, y)) - radius;
    return vec3(d, y / max(.001, radius), flake);
  }
  vec4 shape(vec2 uv) {
    vec2 elbow = vec2(p_ax, p_ay);
    vec2 joint = p_fork * elbow;
    vec3 a = limb(uv, elbow, p_ar);
    vec3 b = limb(uv, vec2(p_bx, p_by), p_br);
    vec3 c = limb(uv - joint, vec2(p_cx, p_cy) - joint, p_cr);
    vec3 e = limb(uv - joint, vec2(p_dx, p_dy) - joint, p_dr);
    vec3 left = a.x < b.x ? a : b;
    vec3 right = c.x < e.x || p_dr == 0. ? c : e;
    vec3 woodgrain = left.x < right.x ? left : right;
    float d = woodgrain.x;
    float side = woodgrain.y;
    float flake = woodgrain.z;
    float rim = smoothstep(.11, .84, side + .46 * flake);
    float seam = 1. - smoothstep(.014, .073, abs(fract(1.45 * flake + .26 * side) - .5));
    vec3 coal = mix(c0, c1, .24) * (.09 + .19 * flake);
    vec3 wood = mix(coal, c0 * (.54 + .45 * flake), p_tint);
    wood = mix(wood, c1, rim * (.29 + .32 * flake));
    wood = mix(wood, c2, seam * p_heat * smoothstep(.24, .66, vnoise(uv * 6. + SEED)));
    return vec4(inked(wood, d * 3.), fillw(d, .068));
  }`,
});

export const juniperSpray = defineShape({
  name: 'juniper-spray',
  about: 'Pairs of awl-shaped evergreen needles and a pale central spear opening up a green shoot.',
  params: { pairs: 5, grow: 1, fan: .85, blade: .64, gauge: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = uv + vec2(.72, 0.);
    float reach = 1.04 * p_grow;
    float axis = clamp(pt.x, 0., reach);
    float d = length(pt - vec2(axis, 0.)) - .047 * p_gauge * p_grow;
    vec3 paint = c1 * .66;
    for (int i = 0; i < 7; ++i) {
      float n = float(i);
      float activePair = 1. - step(p_pairs, n);
      float h = n / p_pairs;
      float bud = activePair * smoothstep(.52 * h, .52 * h + .47, p_grow);
      for (int j = 0; j < 2; ++j) {
        float side = float(j) * 2. - 1.;
        float wobble = sin(31. * h + p_phase + 4. * side);
        float angle = side * p_fan * (1.2 - .52 * h + .13 * wobble) * (.4 + .6 * bud);
        vec2 dir = vec2(cos(angle), sin(angle));
        vec2 local = pt - vec2((h + .034 * side + .055) * reach, 0.);
        float len = p_blade * bud * (1.02 + .12 * wobble - .29 * h);
        float along = clamp(dot(local, dir), 0., len);
        float f = along / max(.0001, len);
        float crosswise = dot(local, vec2(-dir.y, dir.x));
        float halfBlade = .109 * p_gauge * bud * (1. - f * f) * (.75 + .25 * smoothstep(0., .27, f));
        float leaf = length(local - dir * along) - halfBlade;
        if (leaf < d && bud > .01) {
          d = leaf;
          vec3 base = mix(c1, c0, .73 + .14 * side + .1 * wobble);
          float stripe = .28 * step(0., crosswise) + .68 * smoothstep(.14, .89, f);
          paint = mix(base * (.62 + .38 * step(0., crosswise)), c2, stripe);
        }
      }
    }
    float tip = smoothstep(.52, 1., p_grow);
    float end = reach + .58 * p_blade * tip;
    float x = clamp(pt.x, reach * .76, end);
    float point = length(pt - vec2(x, 0.)) - .069 * tip * p_gauge * (1. - smoothstep(reach, end + .001, x));
    if (point < d) { d = point; paint = mix(c0, c2, smoothstep(reach * .76, end + .001, x)); }
    return vec4(inked(paint, d * 3.5), fillw(d, .08));
  }`,
});

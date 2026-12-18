import { defineShape } from '../core/define.ts';

export const woodland = defineShape({
  name: 'still-path-woodland',
  about: 'A pool of light beyond a distant serrated treeline and a winding, foreshortened footpath.',
  params: { bend: 0.16, breadth: 0.33, seed: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    float edge = vnoise(uv * 13.0 + p_seed) - 0.5;
    float rim = length(uv * vec2(1.0, 1.14)) - 0.88 + 0.08 * edge;
    float haze = smoothstep(0.0, 0.85, length((uv - vec2(0.02, 0.03)) * vec2(1.4, 1.0)));
    vec3 col = mix(c2, c0, haze) * (1.0 - 0.44 * haze);
    for (int i=0; i<2; i++) {
      float row = float(i);
      float cell = x * (15.0 - 4.0 * row) + 6.0 * p_seed + row * 4.0;
      float h = hash21(vec2(floor(cell), p_seed + row));
      float ridge = 0.05 - 0.10 * row + 0.41 * abs(x) + h * 0.2;
      float point = abs(fract(cell) - 0.5);
      float d = y - ridge + 0.48 * point;
      vec3 trees = mix(c0, c1, 0.25 + 0.38 * row);
      col = mix(col, mix(trees, c2, 0.28 - 0.11 * row), fillw(d, 0.22));
    }
    float z = clamp((-y - 0.085) / 0.71, 0.0, 1.0);
    float bank = y + 0.09 - x*x*0.26 + 0.054 * edge;
    float lane = p_bend * (0.28 + 0.81 * z) * sin(8.7*z + 0.4);
    float grain = vnoise(vec2(17.0*x, 54.0*y) + p_seed);
    float foot = abs(x - lane) - (0.02 + p_breadth * z * z) + 0.04 * z * (grain - 0.5);
    vec3 moss = mix(c0, c1, clamp(0.16 + 0.63*z + 0.35 * edge, 0.0, 1.0));
    float pool = smoothstep(0.36, 0.62, vnoise(vec2(x*4.0, y*19.0) + p_seed));
    vec3 trail = mix(c2, c0, 0.12 + 0.27 * pool + 0.16 * z);
    moss *= 0.94 - 0.26*z - 0.15*smoothstep(0.0, 0.28, foot);
    moss = mix(moss, trail, fillw(foot, 0.08));
    col = mix(col, moss, fillw(bank, 0.1));
    return vec4(inked(col, rim * 3.0), fillw(rim, 0.28));
  }`,
});

export const firs = defineShape({
  name: 'still-path-firs',
  about: 'Staggered firs with scalloped skirts, flared roots and a light-facing edge on each bough.',
  params: { height: 1, spread: 1, seed: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float side = step(0.0, uv.x);
    float x = abs(uv.x);
    vec3 col = c0;
    float dist = 2.0;
    for (int i=0; i<5; i++) {
      float j = float(i);
      float dice = hash21(vec2(j + side * 7.0, p_seed));
      float place = 0.237 + 0.111 * j + (dice - 0.5) * 0.055;
      float base = -0.14 - 0.073 * j + 0.044 * dice;
      float h = (0.46 + 0.166 * j + 0.15 * dice) * p_height;
      float t = (uv.y - base) / h;
      float dx = x - place - (dice-0.5)*0.064*t;
      float trunk = max(abs(dx) - h * (0.017 + 0.06 * max(0.0, 0.09-t) * 6.0), max(-t, t-0.83)*h);
      float tier = (1.0-t) * 5.6;
      float tooth = fract(tier);
      float reach = 0.195 * h * p_spread;
      float width = reach * (1.0-t) * (0.66 + 0.48 * tooth);
      float bough = max(abs(dx) - width, max(t-1.0, 0.18-t)*h);
      float tree = min(trunk, bough);
      float lit = 1.0-smoothstep(-0.012, 0.012, dx + 0.54*width + 0.015*sin(32.0*t));
      vec3 leaf = mix(c0, c1, 0.46 + 0.12*j - 0.21*tooth) * (0.87 - 0.11*j + 0.12*tooth);
      leaf = mix(leaf, c2, lit * 0.48);
      vec3 paint = mix(c1 * 0.38, leaf, fillw(bough, 0.06));
      col = mix(col, paint, fillw(tree, 0.05));
      dist = min(dist, tree);
    }
    return vec4(inked(col, dist * 6.0), fillw(dist, 0.08));
  }`,
});

export const stillVeil = defineShape({
  name: 'still-path-veil',
  about: 'Three tapered shelves of illuminated air hanging at different depths.',
  params: { thickness: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 2.0;
    for (int i=0; i<3; i++) {
      float j = float(i);
      float u = (uv.x - 0.17 * cos(3.5*j)) / (0.36 + j*0.085);
      float light = 0.8 + 0.2 * sin(6.2831853 * U + j*2.1 + p_phase);
      float y = uv.y - 0.065 + 0.135 * j - 0.018 * cos(4.2*u + j);
      float w = 0.028 * p_thickness * light;
      d = min(d, abs(y) + w * (u*u - 1.0));
    }
    float a = mix(fillw(d, 0.05), halo(max(0.0, d), 0.043), smoothstep(0.1, 0.6, EDGE));
    return vec4(mix(c0, c1, smoothstep(-0.32, 0.18, uv.y)), a);
  }`,
});

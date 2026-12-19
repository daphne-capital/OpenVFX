import { defineShape } from '../core/define.ts';

// All four passes use the same cloth coordinates. The bar stays pinned while the free end sways.
const loom = `
vec2 clothPoint(vec2 uv) {
  float fall = clamp((0.74 - uv.y) * 0.62, 0.0, 1.0);
  float x = uv.x - p_sway * fall * (0.8 + 0.2 * cos(4.0 * uv.y));
  return vec2(x, uv.y - fall * 0.018 * sin(12.0 * x + p_fold));
}
float hem(vec2 q) {
  return max(abs(q.x) - 0.577, max(q.y - 0.735, -0.91 - q.y + p_point * abs(q.x) / 0.577));
}
`;
const fabric = { sway: 0, fold: 0, point: 0.32 };

export const spindle = defineShape({
  name: 'embroidery-spindle',
  about: 'Faceted finials, a horizontal rod and three loops of cloth holding the standard.',
  params: { cap: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = vec2(abs(uv.x), uv.y - 0.816);
    float pole = max(v.x - 0.77, abs(v.y) - 0.033);
    float knob = abs(v.x - 0.78) * 0.81 + abs(v.y) - p_cap;
    float cuff = max(abs(v.x - 0.642) - 0.027, abs(v.y) - 0.058);
    float tab = max(min(abs(v.x - 0.435), v.x) - 0.078, abs(v.y + 0.054) - 0.122);
    float d = min(min(pole, knob), min(tab, cuff));
    vec3 col = mix(c0, c2, smoothstep(-0.025, 0.027, v.y) * 0.7);
    if (knob < pole) col = mix(c0, c2, 0.18 + 0.68 * step(v.x - 0.78, v.y));
    if (tab < 0.0) col = mix(c1, c0, 0.22 + 0.52 * smoothstep(0.0, 0.065, v.y));
    return vec4(inked(col, d * 3.0), fillw(d, 0.08));
  }`,
});

export const brocade = defineShape({
  name: 'embroidery-brocade',
  about: 'A pointed field of woven cloth with alternating lit and shaded folds under the tabs.',
  params: fabric,
  glsl: `${loom}
  vec4 shape(vec2 uv) {
    vec2 q = clothPoint(uv);
    float d = hem(q);
    float folds = cos(14.45 * q.x + 0.42 * sin(p_fold + q.y * 3.0));
    float ridge = 0.5 + 0.5 * folds;
    float weave = sin(175.0 * (q.x + q.y)) * sin(175.0 * (q.x - q.y));
    float shade = 0.34 + 0.28 * ridge + 0.08 * q.y + 0.045 * weave;
    vec3 cloth = mix(c0, c1, 0.08 + 0.24 * pow(ridge, 3.0)) * shade;
    cloth = mix(cloth, c2 * 0.78, 0.83 * fillw(d + 0.042, 0.06) * (1.0 - fillw(d + 0.066, 0.06)));
    return vec4(inked(cloth, d * 1.7), fillw(d, 0.28));
  }`,
});

export const runningStitch = defineShape({
  name: 'embroidery-running-stitch',
  about: 'Broken thread around the hem with herringbone stitches down both sides and two rows of chevrons.',
  params: { ...fabric, count: 12, beat: 0 },
  glsl: `${loom}
  vec4 shape(vec2 uv) {
    vec2 q = clothPoint(uv);
    float x = abs(q.x);
    float bottom = q.y + 0.91 - p_point * x / 0.577;
    float top = 0.735 - q.y;
    float border = min(bottom, top);
    float stitch = abs(fract(q.x * p_count + 0.5) - 0.5);
    float dash = max(abs(border - 0.114) - 0.012, (stitch - 0.33) / p_count);
    float t = fract((q.y - 0.58) * p_count * 0.68 + 0.5) - 0.5;
    float braid = max(abs(x - 0.438 - 0.095 * abs(t)) - 0.017, (abs(t) - 0.38) / p_count);
    float seam = min(max(dash, x - 0.476), max(braid, 0.142 - border));
    float arrow = min(abs(q.y - 0.47 - 0.195 * x), abs(q.y + 0.608 - p_point * x));
    float tips = max(min(arrow, abs(arrow - 0.056)) - 0.011, x - 0.28);
    float d = min(seam, tips);
    vec3 yarn = mix(c0, c1, p_beat * 0.56 + 0.08) * (1.18 + 0.48 * p_beat);
    return vec4(yarn, fillw(d - 0.009 * p_beat, 0.035));
  }`,
});

export const satinStar = defineShape({
  name: 'embroidery-satin-star',
  about: 'A radiating satin-stitched flower with alternating lozenges, a knotted centre and a moving thread highlight.',
  params: { ...fabric, radius: 0.38, petals: 8, beat: 0, echo: 0, twist: 0 },
  glsl: `${loom}
  vec4 shape(vec2 uv) {
    vec2 q = clothPoint(uv) + vec2(0.0, 0.035);
    q /= p_radius;
    float r = length(q);
    float pitch = 6.2831853 / p_petals;
    float angle = atan(q.x, q.y + 0.00001) / pitch;
    float sector = floor(angle + 0.5);
    float a = (angle - sector) * pitch;
    vec2 v = r * vec2(cos(a), abs(sin(a)));
    float odd = mod(sector, 2.0);
    float reach = 0.92 - 0.17 * odd + 0.102 * p_echo;
    float span = reach - 0.22;
    float along = (v.x - 0.22) / span;
    float leaf = (abs(2.0 * along - 1.0) + v.y / (0.235 * pitch) - 1.0) * 0.17;
    float vein = max(v.y - 0.022, abs(along - 0.49) * span - 0.17);
    float knot = abs(q.x) + abs(q.y) - (0.235 + 0.087 * p_beat);
    float bead = abs(knot + 0.089) - 0.038;
    float furrow = abs(fract(8.0 * along - 4.2 * v.y + p_twist) - 0.5);
    float sheen = 0.67 + 0.33 * smoothstep(0.04, 0.3, furrow);
    float light = mix(p_beat, p_echo, smoothstep(0.22, 0.84, r));
    vec3 silk = mix(c0, c1, 0.16 + 0.73 * odd);
    silk = mix(silk, c2, light * 0.49) * sheen;
    silk = mix(silk, c2, fillw(vein, 0.04) * 0.6);
    if (knot < leaf) silk = mix(c1, c2, 0.66 * max(p_beat, fillw(bead, 0.045)));
    silk *= 1.12 + (0.26 + 0.43 * EDGE) * light;
    float d = min(leaf - 0.037 * light, knot) * p_radius;
    float bloom = EDGE * light * 0.48 * halo(max(0.0, d), 0.085);
    return vec4(silk, max(fillw(d, 0.046), bloom));
  }`,
});

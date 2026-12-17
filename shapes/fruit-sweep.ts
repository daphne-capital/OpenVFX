import { defineShape } from '../core/define.ts';

export const orchardSheet = defineShape({
  name: 'orchard-sheet',
  about: 'A flat sheet with a ruled margin and a small turned corner.',
  params: { depth: 0.65, margin: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) - vec2(0.9, p_depth - 0.03);
    float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.03;
    float fold = uv.x - uv.y - 0.93 - p_depth;
    d = max(d, (fold + 0.16) * 0.707);
    vec3 paper = mix(c0, c1, 0.26 + 0.18 * uv.x - 0.14 * uv.y);
    paper = mix(paper, c2, 0.84 * stroke(d + p_margin, 0.015));
    paper = mix(paper, c1, 0.6 * fillw(-fold - 0.31, 0.1));
    return vec4(inked(paper, d), fillw(d, 0.25));
  }`,
});

export const orchardApple = defineShape({
  name: 'orchard-apple',
  about: 'Lobed apple with a waxy rind, curved stem and veined leaf.',
  params: { leaf: 1, side: 1, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = vec2(uv.x * p_side, uv.y + 0.16) / 0.64;
    vec2 b = vec2(a.x * (1.0 - 0.14 * a.y), a.y);
    float d = (length(b) - 0.93 + (0.18 + 0.08 * a.y) * exp(-15.0 * a.x * a.x)) * 0.64;
    float lightness = clamp(0.64 + 0.36 * a.y - 0.28 * a.x * p_side - 0.38 * dot(b,b), 0.0, 1.0);
    if (EDGE < 0.2) lightness = floor(lightness * 4.0 + 0.5) * 0.25;
    vec3 skin = mix(c1 * 0.58, c0, lightness);
    skin = mix(skin, c2, 0.32 * stroke(d + 0.06, 0.033) * smoothstep(0.0, 0.8, -a.y));
    vec2 gleam = vec2(a.x * p_side + 0.47, a.y - 0.42);
    gleam.x -= 0.46 * gleam.y;
    skin = mix(skin, c2, 0.91 * fillw(length(gleam * vec2(1.65, 1.0)) - 0.19, 0.12));
    skin = mix(skin, c2, fillw(length(gleam + vec2(0.025, 0.3)) - 0.052, 0.07));
    float stem = max(abs(a.x + 0.44 * (a.y - 0.6) * (a.y - 0.6)) - 0.085, abs(a.y - 0.9) - 0.35) * 0.64;
    skin = mix(skin, c1 * 0.31, fillw(stem, 0.14));
    vec2 l = (a - vec2(-0.05, 0.98)) / p_leaf;
    l = vec2(0.86 * l.x + 0.51 * l.y, -0.51 * l.x + 0.86 * l.y);
    float leaf = (length(vec2(l.x - 0.42, abs(l.y) + 0.32)) - 0.54) * 0.64 * p_leaf;
    vec3 blade = mix(c1 * 0.34, c2, 0.06 + 0.59 * smoothstep(-0.02, 0.02, l.y));
    skin = mix(skin, blade, fillw(leaf, 0.16));
    d = min(d, min(stem, leaf));
    vec2 base = vec2(uv.x * cos(p_tilt) - uv.y * sin(p_tilt), uv.y * cos(p_tilt) + uv.x * sin(p_tilt));
    float foot = length((base - vec2(0.055, -0.707)) * vec2(1.55, 6.8)) - 0.84;
    float body = fillw(d, 0.24);
    float contact = fillw(foot, 0.3) * (EDGE < 0.2 ? 0.64 : 0.41);
    return vec4(mix(c1 * 0.4, inked(skin, d), body), max(body, contact));
  }`,
});

export const orchardShade = defineShape({
  name: 'orchard-shade',
  about: 'Projected bars with a soft penumbra, deflected over rounded surfaces.',
  params: { depth: 0.65, width: 0.4, slope: 0.25, center: 0, radius: 0.3, bend: 0.1, softness: 0.05, count: 1, shade: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float dome = 0.0;
    for (int i = 0; i < 3; i++) {
      float j = float(i) - 1.0;
      vec2 a = (uv - vec2(j * 0.55, 0.065 * abs(j) - 0.115)) / (p_radius * (1.0 - 0.15 * abs(j)));
      dome = max(dome, sqrt(max(0.0, 1.0 - dot(a, a))));
    }
    float proj = uv.x + p_slope * uv.y - p_center + p_bend * dome;
    float gap = p_width * 1.64;
    float bar = clamp(floor(proj / gap + p_count * 0.5), 0.0, p_count - 1.0);
    float x = proj - (bar - 0.5 * (p_count - 1.0)) * gap;
    float edge = abs(x) - 0.5 * p_width;
    float crop = max(max(abs(uv.x) - 0.93, abs(uv.y) - p_depth), (uv.x - uv.y - 0.77 - p_depth) * 0.707);
    float rim = smoothstep(-p_softness, p_softness, edge);
    vec3 tint = mix(c0, c1, clamp(0.5 + x / p_width, 0.0, 1.0));
    tint = mix(tint, c2, 0.55 * rim);
    float alpha = (1.0 - rim) * 0.76;
    float reflected = smoothstep(0.0, 0.06, p_bend) * dome;
    if (EDGE < 0.2) {
      alpha = fillw(edge, 0.12) * 0.67;
      reflected = floor(reflected * 3.0 + 0.5) / 3.0;
    }
    return vec4(tint * p_shade + c2 * reflected * 0.29, alpha * fillw(crop, 0.25));
  }`,
});

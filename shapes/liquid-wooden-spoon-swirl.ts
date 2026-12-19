import { defineShape } from '../core/define.ts';

export const soupBowl = defineShape({
  name: 'soup-bowl',
  about: 'A glazed bowl seen from above, with a rolled lip and a shadow under its rim.',
  params: { depth: 0.73 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    float r = length(q);
    float base = length(vec2(uv.x, (uv.y + 0.30) / (p_depth - 0.04))) - 0.815;
    float d = min(r - 0.94, base);
    float shine = clamp(0.55 - q.x * 0.45 + q.y * 0.22, 0.0, 1.0);
    vec3 wall = mix(c1 * 0.86, c0, shine * 0.62);
    vec3 lip = mix(c0, c2, 0.22 + 0.56 * shine);
    lip *= 0.65 + 0.35 * smoothstep(0.81, 0.88, r);
    vec3 rgb = mix(wall, lip, fillw(r - 0.93, 0.07));
    rgb = mix(rgb, c1 * 0.58, stroke(r - 0.862, 0.018));
    rgb = mix(rgb, c2, stroke(r - 0.899, 0.025) * smoothstep(0.35, 0.9, abs(q.x - q.y)));
    return vec4(inked(rgb, d * 1.9), fillw(d, 0.14));
  }`,
});

export const stirredBroth = defineShape({
  name: 'stirred-broth',
  about: 'Tapered folds wrap around a dimple; slivers of light skate along the rising faces.',
  params: { depth: 0.73, turn: 0, curl: 10, richness: 0.5, gloss: 0.7, reach: 0.41 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    float r = length(q);
    vec2 axis = vec2(cos(p_turn), sin(p_turn));
    vec2 v = q - 0.065 * axis * (1.0 - smoothstep(0.0, 0.8, r));
    float s = length(v);
    float a = atan(v.y, v.x + 0.00001) - p_turn;
    float pull = s - p_reach;
    float phase = a + p_curl * pull + 0.53 * sin(2.0 * a + 5.0 * s) * s;
    float crest = sin(phase + 0.38 * sin(phase * 2.0 + 1.5 * s));
    float fold = 0.5 + 0.5 * sin(phase * 2.0 + 0.85 * sin(phase) + 0.6);
    float shade = smoothstep(0.01, 0.14, s) * (1.0 - 0.52 * smoothstep(0.66, 0.82, r));
    float cream = smoothstep(0.98 - p_richness, 1.0, crest) * (0.66 + 0.34 * sin(3.0 * s + a));
    vec3 rgb = mix(c1 * (0.54 + 0.38 * shade), c0, (0.14 + 0.73 * fold + 0.11 * crest) * shade);
    rgb = mix(rgb, mix(c0, c2, 0.63), cream * shade);
    float reflection = smoothstep(-0.25, 0.87, sin(3.0 * a + p_turn * 3.0 + 6.0 * s));
    float streak = (smoothstep(0.954, 0.998, fold) + 0.27 * pow(fold, 5.0)) * reflection;
    float rim = stroke(r - 0.775, 0.02) * smoothstep(0.28, 0.78, abs(q.x + q.y));
    rgb = mix(rgb, c2, clamp((streak * shade + rim) * p_gloss, 0.0, 1.0));
    return vec4(inked(rgb, (r - 0.818) * 3.0), fillw(r - 0.818, 0.09));
  }`,
});

export const soupGarnish = defineShape({
  name: 'soup-garnish',
  about: 'Pairs of cut herb leaves and small beads of oil adrift in the outer current.',
  params: { depth: 0.73, turn: 0, offset: 0, count: 5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    float leaf = 2.0;
    float oil = 2.0;
    for (int i = 0; i < 8; i++) {
      float n = float(i);
      if (n < p_count) {
        float a = p_turn + p_offset + n * 2.4;
        vec2 dir = vec2(cos(a), sin(a));
        vec2 loc = vec2(dot(q, dir), dot(q, vec2(-dir.y, dir.x)));
        loc.x -= 0.57 + 0.11 * sin(n * 7.3 + p_offset);
        vec2 blade = vec2(loc.x + loc.y * 0.44, loc.y * 0.55);
        leaf = min(leaf, length(blade) - (0.036 + 0.008 * cos(n)));
        oil = min(oil, length(loc + vec2(0.13, 0.09)) - 0.03);
        oil = min(oil, length(loc + vec2(0.07, 0.13)) - 0.017);
      }
    }
    vec3 rgb = mix(mix(c0 * 0.52, c1, smoothstep(-0.04, 0.0, leaf)), c2, step(oil, leaf));
    return vec4(rgb, fillw(min(leaf, oil), 0.035));
  }`,
});

export const woodLadle = defineShape({
  name: 'soup-wooden-spoon',
  about: 'Carved oval spoon with a hollow, a partly submerged tip and a long grained handle.',
  params: { depth: 0.73, turn: 0, reach: 0.41, length: 1.04, head: 0.18, spoonBox: 1.33 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pos = p_reach * vec2(cos(p_turn), p_depth * sin(p_turn));
    vec2 v = uv * p_spoonBox - pos;
    float tilt = 0.89 + 0.18 * cos(p_turn + 0.4);
    vec2 dir = vec2(cos(tilt), sin(tilt));
    vec2 q = vec2(dot(v, dir), dot(v, vec2(-dir.y, dir.x)));
    float t = clamp(q.x / p_length, 0.0, 1.0);
    float w = 0.049 + 0.024 * smoothstep(0.56, 1.0, t);
    float shaft = length(q - vec2(clamp(q.x, 0.06, p_length), 0.0)) - w;
    vec2 b = vec2(q.x * 0.72, q.y * (1.0 + q.x * 0.88));
    float head = length(b) - p_head;
    float d = min(head, shaft);
    float grain = sin(q.y * 145.0 + 3.5 * sin(6.0 * q.x + q.y * 23.0));
    float bevel = smoothstep(-0.05, 0.05, q.y);
    vec3 wood = mix(c1 * 0.16, c0 * 0.83, 0.4 + 0.43 * bevel + 0.13 * grain);
    wood *= 0.55 + 0.45 * smoothstep(0.0, 0.024, -d);
    wood = mix(wood, c2, 0.48 * smoothstep(0.43, 0.92, q.y / w) * smoothstep(0.2, 0.32, q.x));
    float hollow = length(b + vec2(0.019, 0.003)) / p_head;
    vec3 inside = mix(c1 * 0.26, c0 * 0.86, smoothstep(-0.1, 0.16, -q.y - q.x * 0.54));
    wood = mix(wood, inside, fillw((hollow - 0.7) * p_head, 0.045));
    wood = mix(wood, c2, 0.63 * stroke((hollow - 0.82) * p_head, 0.023) * smoothstep(-0.04, 0.09, q.y));
    float waterline = q.x + p_head * (0.66 + 0.1 * sin(p_turn * 2.0)) + q.y * 0.35 - 1.6 * q.y * q.y;
    vec3 wet = mix(c0, c2, 0.22 + 0.15 * sin(q.y * 23.0));
    wood = mix(inked(wood, d * 2.6), wet, fillw(waterline, 0.035));
    wood = mix(wood, c2, 0.86 * stroke(waterline, 0.023));
    return vec4(wood, fillw(d, 0.055));
  }`,
});

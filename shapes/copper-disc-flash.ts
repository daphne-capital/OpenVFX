import { defineShape } from '../core/index.ts';

// Project the two circular faces of a short cylinder separately. At grazing
// angles the gap between them becomes the milled edge, not a vanishing line.
export const copperRound = defineShape({
  name: 'copper-round',
  about: 'A turning metal blank with a rolled lip, inset face and travelling specular band.',
  params: { turn: 0, lip: 0.15, polish: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float face = abs(cos(p_turn));
    float depth = 0.105 * abs(sin(p_turn));
    float squash = max(0.055, face);
    vec2 q = vec2(uv.x, max(0.0, abs(uv.y) - depth) / squash);
    float edge = (length(q) - 0.83) * mix(squash, 1.0, abs(uv.x));
    vec2 f = vec2(uv.x, (uv.y - depth) / squash);
    float r = length(f);
    float plane = fillw((r - 0.83) * squash, 0.08);
    float grooves = 0.5 + 0.5 * cos(uv.x * 62.0);
    vec3 side = mix(c1, c0, 0.14 + 0.34 * grooves);
    float lobe = dot(f, vec2(-0.58, 0.81));
    float roll = 0.5 + 0.5 * cos(3.6 * lobe - 1.4 * sin(p_turn));
    float stripe = f.x + 0.46 * f.y - 1.65 * sin(p_turn);
    float shine = 1.0 - smoothstep(0.06, 0.27, abs(stripe));
    vec3 field = mix(c1, c0, 0.26 + 0.58 * roll);
    field = mix(field, c2, shine * (0.28 + 0.62 * p_polish));
    float lip = 0.83 - p_lip;
    vec3 bevel = mix(c1, c0, smoothstep(-0.5, 0.3, lobe));
    bevel = mix(bevel, c2, smoothstep(0.38, 0.74, lobe) * 0.84);
    vec3 metal = mix(field, bevel, smoothstep(lip - 0.015, lip + 0.015, r));
    metal = mix(metal, c1, stroke(r - lip, 0.038));
    metal = mix(metal, c2, stroke(r - 0.785, 0.033) * (0.4 + 0.6 * roll));
    return vec4(inked(mix(side, metal, plane), edge), fillw(edge, 0.13));
  }`,
});

// Draw six independently phased reflections per patch of the fan.
export const copperFlecks = defineShape({
  name: 'copper-flecks',
  about: 'A fan of staggered, tapering glints cast off a polished edge.',
  params: { first: 0, total: 9, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float coverage = 0.0;
    for (int i = 0; i < 6; i++) {
      float index = p_first + float(i);
      if (index < p_total) {
        float noise = hash21(vec2(index, PLAY));
        float a = p_angle + ((index + 0.15 + 0.7 * noise) / p_total - 0.5) * 3.6;
        float age = clamp((U - 0.12 * noise) / (0.68 + 0.2 * noise), 0.0, 1.0);
        float radius = (0.38 + 0.42 * hash21(vec2(PLAY, index))) * (1.0 - pow(1.0 - age, 3.0));
        vec2 axis = vec2(cos(a), sin(a));
        vec2 q = abs(vec2(dot(uv, axis) - radius, dot(uv, vec2(-axis.y, axis.x))));
        float tip = (0.09 + 0.08 * noise) * sin(age * 3.14159);
        float d = q.x + q.y + 62.0 * q.x * q.y - tip;
        coverage = max(coverage, fillw(d, 0.055) * smoothstep(0.0, 0.025, tip));
      }
    }
    return vec4(mix(c0, c1, 0.3), coverage);
  }`,
});

export const copperCatch = defineShape({
  name: 'copper-catch',
  about: 'A glancing reflection with long tapered points and a compact bright heart.',
  params: { weight: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = (q.x + q.y + q.x * q.y * (16.0 / p_weight) - 0.87) * p_weight;
    float r = length(q);
    vec3 ray = mix(c0, c1, smoothstep(0.08, 0.76, r));
    return vec4(ray, fillw(d, 0.08));
  }`,
});

import { defineShape } from '../core/index.ts';

// All arms share a root line. Bend the centreline, not the surface markings,
// so the freckles stay attached through both the recoil and the swelling.
export const anemoneArm = defineShape({
  name: 'anemone-arm',
  about: 'A pliant, dotted tentacle with a rounded tip that fills like a bladder.',
  params: { root: 0, lean: 0, length: 1, bend: 0, girth: 0.1, bulb: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0, 0.64);
    float h = clamp(q.y / p_length, 0.0, 1.0);
    float arc = 3.141593 * h;
    float x = p_root + p_lean * h + p_bend * sin(arc);
    float slope = (p_lean + 3.141593 * p_bend * cos(arc)) / p_length;
    float r = p_girth * (1.18 - 0.55 * h + 0.07 * sin(arc * 2.0));
    vec2 v = vec2(q.x - x, q.y - h * p_length);
    float side = v.x / sqrt(1.0 + slope * slope);
    float stalk = length(vec2(side, v.y)) - r;
    vec2 t = q - vec2(p_root + p_lean, p_length);
    t.y *= 0.93;
    float cap = length(t) - p_bulb;
    float k = p_girth * 1.05;
    float m = smoothstep(-k, k, stalk - cap);
    float d = mix(stalk, cap, m) - k * m * (1.0 - m);
    float across = mix(side / r, t.x / p_bulb, m);
    float lightSide = 1.0 - smoothstep(0.08, 1.1, abs(across + 0.32));
    vec3 skin = mix(c1, c0, (0.18 + 0.76 * lightSide) * (0.42 + 0.58 * h));
    float cheek = length(t / p_bulb + vec2(0.26, -0.28));
    skin = mix(skin, c2, m * (0.38 + 0.56 * (1.0 - smoothstep(0.28, 1.12, cheek))));
    float seam = abs(across + 0.5 + 0.08 * sin(arc * 3.0));
    float sheen = (1.0 - smoothstep(0.04, 0.20, seam)) * smoothstep(0.14, 0.62, h) * (1.0 - m);
    float fleck = length(vec2((across - 0.31 - 0.13 * cos(arc * 6.0)) * 0.8, fract(h * 7.0 + 0.2) - 0.5));
    float beads = (1.0 - smoothstep(0.08, 0.17, fleck)) * (1.0 - m) * smoothstep(0.08, 0.35, h);
    float gloss = 1.0 - smoothstep(0.11, 0.21, length((t / p_bulb + vec2(0.36, -0.45)) * vec2(0.85, 1.35)));
    skin = mix(skin, c2, 0.65 * sheen + 0.84 * beads);
    skin = mix(skin, c0, 0.86 * gloss * m);
    return vec4(inked(skin, d * 2.3), fillw(d, 0.11));
  }`,
});

export const anemoneTouch = defineShape({
  name: 'anemone-touch',
  about: 'Broken pressure rings spreading from the point of contact.',
  params: { shift: 0, level: 0.53, radius: 0.1, weight: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv - vec2(p_shift, p_level);
    v.y *= 1.35;
    float d = abs(length(v) - p_radius);
    float arcs = smoothstep(0.24, 0.52, abs(v.x) / max(0.001, p_radius));
    return vec4(mix(c0, c1, abs(v.y) / max(p_radius, length(v))), stroke(d, p_weight) * arcs);
  }`,
});

import { defineShape } from '../core/index.ts';

export const pitCoping = defineShape({
  name: 'pit-coping',
  about: 'A low oval lip of fitted stone with recessed joints and a shaded inner wall.',
  params: { depth: 0.7, lip: 0.16, blocks: 16, dye: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) * 0.159155;
    float block = (a + 0.5) * p_blocks;
    float seam = min(fract(block), 1.0 - fract(block)) * 6.28318 / p_blocks;
    float cut = 1.0 - smoothstep(0.004, 0.024, seam);
    float lump = vnoise(q * 9.0 + PLAY);
    float outer = 0.94 + lump * 0.018 - cut * 0.015;
    float inside = 0.94 - p_lip;
    float lower = length(q + vec2(0.0, 0.095));
    float edge = min(r, lower) - outer;
    float d = max(edge, inside - 0.085 - r);
    vec3 rock = mix(c2, c0, p_dye);
    vec3 shade = mix(c2, c1, p_dye);
    float sun = 0.54 + 0.12 * q.y - 0.16 * q.x + 0.15 * lump;
    float bevel = 1.0 - smoothstep(0.0, 0.027, min(outer - r, r - inside));
    vec3 face = rock * (sun + 0.18 * bevel);
    face = mix(shade * (0.22 + 0.12 * lump), face, fillw(max(r - outer, inside - r), 0.12));
    face *= 1.0 - 0.65 * cut;
    return vec4(inked(face, d), fillw(d, 0.24));
  }`,
});

export const barkBath = defineShape({
  name: 'bark-bath',
  about: 'Deep tanning liquor with broken reflections travelling along its meniscus.',
  params: { depth: 0.7, radius: 0.76, phase: 0, swell: 0.04, dye: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float r = length(q);
    float t = p_phase + PLAY * 6.28318;
    float wave = sin(11.0 * q.x + t) * cos(7.0 * q.y - t) + 0.5 * sin(q.y * 17.0 - t);
    float rip = r + p_swell * wave;
    float d = r - p_radius;
    float pool = 0.24 + 0.12 * wave - 0.14 * q.y;
    vec3 deep = mix(c2, c0, p_dye);
    vec3 sheen = mix(c2, c1, p_dye);
    float bands = smoothstep(0.52, 1.0, sin(56.0 * rip - t * 2.0)) * smoothstep(-0.1, 0.6, wave);
    float glint = stroke(rip - p_radius + 0.073, 0.018) * smoothstep(-0.6, 0.5, sin(q.x * 14.0 + t));
    vec3 rgb = deep * (mix(0.17, 0.62, p_dye) + 0.22 * pool) + sheen * (0.28 * bands + 0.46 * glint);
    return vec4(inked(rgb, d), fillw(d, 0.22));
  }`,
});

export const soakedHide = defineShape({
  name: 'soaked-hide',
  about: 'A splayed hide with a narrow waist, four tapered legs, wet folds and a rolled underside.',
  params: { depth: 0.7, level: 0, span: 0.6, curl: 0.05, phase: 0, offset: 0, dye: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase + p_level * 2.1 + 6.28318 * PLAY;
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float reach = length(q);
    q *= 1.0 + 0.26 * smoothstep(0.5, 0.84, reach);
    q.y -= p_offset + p_curl * sin(t + 5.0 * q.x);
    q.x -= 0.045 * sin(8.0 * p_level + PLAY * 5.0);
    q.y += q.x * 0.2 * cos(p_level * 7.0 + PLAY * 3.0);
    q /= vec2(p_span, p_span * 0.65);
    float grain = vnoise(q * vec2(11.0, 19.0) + p_level * 7.0);
    grain = mix(grain, 0.5, smoothstep(0.012, 0.05, PIXEL));
    float fold = sin(q.x * 8.0 + 2.2 * q.y + 0.5 * sin(t)) + 0.35 * sin(q.x * 15.0 - q.y * 4.0);
    q.y += 0.038 * fold + 0.035 * (grain - 0.5);
    vec2 m = abs(q);
    float belly = length(vec2(q.x, q.y * 1.12)) - 0.67;
    float neck = length(vec2((m.x - 0.65) * 0.84, q.y + 0.02)) - 0.21;
    vec2 leg = m - vec2(0.51, 0.42);
    float w = clamp(dot(leg, vec2(0.33, 0.32)) / 0.2113, 0.0, 1.0);
    float legs = length(leg - w * vec2(0.33, 0.32)) - (0.21 - 0.115 * w);
    float d = min(belly, min(neck, legs)) + 0.03 * (grain - 0.5);
    float side = 0.115 + 0.038 * sin(t + 4.0 * q.x);
    float edge = d - side * smoothstep(0.0, 0.3, -q.y);
    vec3 hideTone = c2 * c2;
    vec3 base = mix(hideTone * c2, c0, p_dye);
    vec3 crease = mix(c2, c1, p_dye);
    float shine = 0.06 * smoothstep(0.5, 1.1, fold) + 0.14 * smoothstep(0.45, 0.73, grain) * smoothstep(0.7, 1.3, fold);
    float light = 0.41 + 0.32 * p_level + 0.09 * q.y + 0.08 * fold + 0.18 * grain;
    vec3 leather = base * light + crease * shine;
    leather = mix(leather, crease, 0.52 * stroke(d + 0.047, 0.038));
    vec3 under = base * (0.16 + 0.12 * p_level + 0.05 * fold);
    vec3 rgb = mix(under, leather, fillw(d * p_span, 0.14));
    return vec4(inked(rgb, edge * p_span * 1.7), fillw(edge * p_span, 0.17));
  }`,
});

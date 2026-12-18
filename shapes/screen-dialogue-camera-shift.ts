import { defineShape } from '../core/define.ts';

// Crop while trucking so neither edge has to sample beyond the game picture.
export const dialoguePan = defineShape({
  name: 'dialogue-pan',
  about: 'A push into the first speaker, a level track across the conversation and a pull back.',
  warp: true,
  params: { crop: 0, side: 0 },
  glsl: `vec2 warp(vec2 uv) {
    vec2 frame = vec2(ASPECT, 1.0);
    float travel = min(1.0, ASPECT);
    return 0.5 * p_crop * (vec2(p_side * travel, 0.0) - uv * frame);
  }`,
});

export const dialoguePortrait = defineShape({
  name: 'dialogue-portrait',
  about: 'Inward-facing speaker with a shaped hairline, turned collar and moving mouth.',
  params: { facing: 1, voice: 0, focus: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_facing, uv.y);
    float bob = p_voice * 0.035;
    vec2 h = q - vec2(0.035, 0.17 + bob);
    float face = length((h - vec2(0.025, -0.035)) * vec2(1.16, 0.93)) - 0.415;
    float nose = length((h - vec2(0.36, -0.055)) * vec2(0.92, 1.18)) - 0.092;
    float ear = length((h - vec2(-0.29, -0.06)) * vec2(1.0, 0.78)) - 0.107;
    float neck = max(abs(q.x + 0.035) - 0.153, abs(q.y + 0.29) - 0.21);
    float skin = min(min(face, nose), min(ear, neck));
    float cap = length((h + vec2(0.055, -0.079)) * vec2(1.08, 0.97)) - 0.488;
    float part = h.y - 0.24 - 0.32 * h.x + 0.14 * cos(6.0 * h.x + p_facing);
    float hair = max(cap, min(-part, h.x + 0.222));
    if (p_facing < 0.0) {
      hair = min(hair, length(h - vec2(-0.39, 0.38)) - 0.216);
      hair = min(hair, length((h + vec2(0.345, 0.153)) * vec2(1.0, 0.46)) - 0.14);
    } else {
      hair = min(hair, length((h - vec2(0.197, 0.402)) * vec2(0.77, 1.0)) - 0.185);
    }
    float jacket = max(length((q + vec2(0.025, 0.92)) * vec2(0.79, 1.03)) - 0.595, -q.y - 0.81);
    float edge = min(min(skin, hair), jacket);
    vec3 shade = mix(c1, c0, 0.22);
    vec3 paint = mix(c0, c2, smoothstep(-0.32, 0.07, h.x + h.y * 0.32));
    float eye = length((h - vec2(0.207, 0.046)) * vec2(1.0, 0.66)) - 0.044;
    float brow = max(abs(h.x - 0.2) - 0.084, abs(h.y - 0.16 + 0.24 * (h.x - 0.2)) - 0.021);
    float lip = length((h - vec2(0.254, -0.216)) * vec2(0.78, 2.35 - p_voice * 1.52)) - 0.063;
    paint = mix(paint, c1, fillw(min(eye, min(brow, lip)), 0.04));
    float shine = abs(cap + 0.092) - 0.025;
    vec3 locks = mix(c1, c0, 0.72 * fillw(max(shine, 0.35 - h.y), 0.05));
    paint = mix(paint, locks, fillw(hair, 0.2));
    float seam = abs(q.x - 0.03 + (q.y + 0.56) * 0.22) + q.y + 0.59;
    vec3 coat = mix(c0, shade, fillw(max(q.x + 0.17, q.y + 0.58), 0.12));
    coat = mix(coat, c1, fillw(abs(seam) - 0.064, 0.09));
    coat = mix(coat, c2, fillw(-seam + 0.06, 0.14));
    paint = mix(paint, coat, fillw(jacket, 0.23));
    paint = mix(mix(c1, paint, 0.35), paint, p_focus);
    return vec4(inked(paint, edge), fillw(edge, 0.36));
  }`,
});

export const dialogueFrame = defineShape({
  name: 'dialogue-frame',
  about: 'Broken viewfinder corners with a second row of registration ticks.',
  params: { arm: 0.34, weight: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float rim = max(q.x, q.y);
    float corner = max(abs(rim - 0.84) - p_weight, 0.84 - p_arm - min(q.x, q.y));
    float tick = max(abs(q.x - 0.84) - 1.44 * p_weight, q.y - p_weight * 0.62);
    float rail = max(abs(q.y - 0.84) - 0.5 * p_weight, q.x - 0.155);
    float d = min(corner, min(tick, rail));
    vec3 tint = mix(c0, c1, smoothstep(0.76, 0.88, rim));
    return vec4(mix(tint, c2, fillw(min(tick, rail), 0.08)), fillw(d, 0.09));
  }`,
});

export const dialogueBubble = defineShape({
  name: 'dialogue-bubble',
  about: 'Three syllable dots in a speech balloon pointing at the active speaker.',
  params: { facing: 1, beat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_facing, uv.y - 0.12);
    float body = length(vec2(max(abs(q.x) - 0.43, 0.0), q.y)) - 0.442;
    float tip = max(abs(q.x + 0.35 - 0.45 * (q.y + 0.42)) - 0.45 * (q.y + 0.89), q.y + 0.18);
    float d = min(body, tip);
    float index = clamp(floor(q.x / 0.376 + 0.5), -1.0, 1.0);
    float syllable = 0.5 + 0.5 * sin(p_beat - index * 1.95);
    float dots = length(q - vec2(index * 0.376, 0.054 * syllable)) - 0.098 - 0.049 * syllable;
    vec3 paint = mix(c0, c2, 0.42 * smoothstep(-0.34, 0.38, q.y));
    paint = mix(paint, c1, fillw(dots, 0.14));
    return vec4(inked(paint, d), fillw(d, 0.33));
  }`,
});

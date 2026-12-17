import { defineShape } from '../core/define.ts';

export const hangingThread = defineShape({
  name: 'hanging-thread',
  about: 'A gently curved filament weighted by a drop at its end.',
  params: { reach: 4, width: 0.07, tip: 0.1, angle: 0, swing: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 field = vec2(0.9, p_reach * 0.5 + 0.52);
  vec2 v = uv * field;
  float h = p_reach * 0.5;
  float t = clamp(0.5 - v.y / p_reach, 0., 1.);
  float lateral = v.x - t * p_swing * sin(p_angle - 0.816814 * t);
  float w = max(p_width, min(0.14, PIXEL * field.y));
  float cord = max(abs(lateral) - w * 0.5, abs(v.y) - h);
  float bead = length(vec2(lateral, (v.y + h) * 0.68)) - p_tip;
  float d = min(cord, bead) / field.y;
  vec3 col = mix(c0, c1, 0.6 * sin(3.14159 * t));
  col = mix(col, c2, fillw(bead / field.y, 0.04));
  return vec4(col, fillw(d, 0.018));
}`,
});

export const threadLight = defineShape({
  name: 'thread-light',
  about: 'A tapering luminous wake along the filament.',
  params: { reach: 4, width: 0.18, streak: 1, along: 0, angle: 0, swing: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 field = vec2(1.0, p_reach * 0.5 + 0.6);
  vec2 v = uv * field;
  float t = 0.5 - v.y / p_reach;
  float lateral = v.x - t * p_swing * sin(p_angle - 0.816814 * t);
  float lead = (p_along - t) * p_reach;
  float fade = clamp(1.0 - lead / p_streak, 0., 1.);
  float d = max(abs(lateral) - p_width * fade * 0.65, max(-lead, max(lead - p_streak, -t * p_reach)));
  vec3 col = mix(mix(c0, c1, fade), c2, fade * fade);
  return vec4(col, fillw(d / field.y, 0.03) * smoothstep(0., 0.05, p_width * fade));
}`,
});

export const slidingPearl = defineShape({
  name: 'sliding-pearl',
  about: 'A round light with a polished rim and a soft corona.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.36;
  float rim = stroke(r - 0.28, 0.05);
  vec3 face = mix(c1, c0, smoothstep(0.05, 0.32, length(uv + vec2(0.055, -0.055))));
  face = mix(face, c2, rim * 0.68);
  face = mix(face, c1, smoothstep(0.3, 0.36, r));
  float body = fillw(d, 0.32);
  return vec4(mix(c0, inked(face, d), body), max(body, EDGE * 0.65 * halo(max(0., d), 0.48)));
}`,
});

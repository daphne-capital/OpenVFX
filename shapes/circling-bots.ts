import { defineShape } from '../core/define.ts';

export const escortBot = defineShape({
  name: 'circling-escort-bot',
  about: 'A banking scout with a wraparound faceplate, twin optical slits and a tipped aerial.',
  params: { gaze: 0, blink: 1, fins: 0.72 },
  glsl: `float scoutBox(vec2 q, vec2 extent, float r) {
  vec2 v = abs(q) - extent + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.06);
  vec2 m = vec2(abs(q.x), q.y);
  float shell = scoutBox(q, vec2(0.664, 0.51), 0.295);
  float ear = scoutBox(m - vec2(p_fins, -0.045), vec2(0.154, 0.266), 0.095);
  float joint = scoutBox(m - vec2(0.64, -0.06), vec2(0.18, 0.123), 0.055);
  float keel = scoutBox(q + vec2(0.0, 0.49), vec2(0.345, 0.139), 0.104);
  float mast = scoutBox(vec2(q.x - 0.25 * (q.y - 0.46), q.y - 0.61), vec2(0.047, 0.2), 0.033);
  float tip = length(q - vec2(0.09, 0.808)) - 0.117;
  float hull = min(shell, min(ear, min(joint, min(keel, min(mast, tip)))));
  vec3 paint = mix(c1, c0, 0.48);
  paint = mix(paint, c0, fillw(joint, 0.12));
  paint = mix(paint, c2, fillw(ear + 0.045, 0.14));
  paint = mix(paint, c0, fillw(shell, 0.37));
  paint = mix(paint, c1, fillw(shell, 0.25) * (1.0 - smoothstep(-0.42, -0.24, q.y)) * 0.68);
  vec2 face = q - vec2(0.145 * p_gaze, 0.006);
  float visor = scoutBox(face, vec2(0.514, 0.288), 0.196);
  paint = mix(paint, c1 * 0.22, fillw(visor, 0.16));
  float eyes = scoutBox(vec2(abs(face.x - 0.048 * p_gaze) - 0.202, face.y), vec2(0.079, 0.145 * p_blink), 0.065 * p_blink);
  paint = mix(paint, c2, fillw(eyes, 0.078));
  paint = mix(paint, c2, fillw(tip, 0.1));
  return vec4(inked(paint, hull), fillw(hull, 0.32));
}`,
});

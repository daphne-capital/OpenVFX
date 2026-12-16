import { defineShape } from '../core/define.ts';

export const divingKingfisher = defineShape({
  name: 'diving-kingfisher',
  about: 'Profile of a diving bird with swept flight feathers and a waterline that covers the beak first.',
  params: { pitch: 0.5, spread: 1, water: -1 },
  glsl: `float plume(vec2 q, vec2 root, vec2 tip, float broad, float narrow) {
  vec2 line = tip - root;
  float t = clamp(dot(q - root, line) / dot(line, line), 0.0, 1.0);
  return length(q - root - line * t) - mix(broad, narrow, t);
}

vec4 shape(vec2 uv) {
  float cs = cos(p_pitch);
  float sn = sin(p_pitch);
  vec2 q = vec2(uv.x * cs - uv.y * sn, uv.y * cs + uv.x * sn);
  float tail = min(plume(q, vec2(-0.29, 0.04), vec2(-0.82, 0.12), 0.108, 0.028),
                   plume(q, vec2(-0.31, 0.0), vec2(-0.76, -0.06), 0.102, 0.02));
  float breast = length((q + vec2(0.04, 0.025)) * vec2(0.54, 1.0)) - 0.239;
  float head = length(q - vec2(0.291, 0.078)) - 0.233;
  float crest = plume(q, vec2(0.265, 0.168), vec2(-0.08, 0.302), 0.132, 0.012);
  float bill = plume(q, vec2(0.462, 0.058), vec2(0.907, 0.042), 0.078, 0.006);
  float body = min(min(head, breast), crest);
  float outline = min(min(body, tail), bill);
  vec3 deep = c0 * 0.46;
  vec3 paint = mix(deep, c0, fillw(body, 0.24));
  float bib = length((q - vec2(0.16, -0.204)) * vec2(0.59, 1.0)) - 0.177;
  paint = mix(paint, c1, fillw(bib, 0.12));
  float cheek = plume(q, vec2(0.31, 0.034), vec2(0.059, 0.093), 0.037, 0.061);
  paint = mix(paint, c2, fillw(cheek, 0.06));
  paint = mix(paint, c1, fillw(max(bill, -head), 0.08));
  float eye = length(q - vec2(0.358, 0.125));
  paint = mix(paint, c2, fillw(eye - 0.079, 0.08));
  paint *= 1.0 - 0.95 * fillw(eye - max(0.059, PIXEL * 0.54), 0.055);
  paint = mix(paint, c2, fillw(length(q - vec2(0.378, 0.147)) - 0.018, 0.025));

  // The primaries fan apart as the wrist rises, then stack along the back.
  vec2 shoulder = vec2(-0.055, -0.014);
  vec2 wrist = vec2(-0.28, 0.035 + 0.265 * p_spread);
  float wing = plume(q, shoulder, wrist, 0.15, 0.177);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec2 base = wrist - vec2(0.026 * f, (0.022 + 0.042 * p_spread) * f);
    vec2 tip = vec2(-0.72 + 0.061 * f + 0.36 * p_spread - 0.15 * f * p_spread,
                    0.092 - 0.04 * f + p_spread * (0.742 - 0.147 * f));
    wing = min(wing, plume(q, base, tip, 0.112, 0.014));
  }
  float covert = plume(q, shoulder + vec2(0.035, 0.024), wrist, 0.098, 0.109);
  vec3 feather = mix(deep, c0, fillw(covert, 0.1));
  feather = mix(feather, c2, fillw(abs(covert) - 0.014, 0.035) * 0.73);
  paint = mix(paint, feather, fillw(wing, 0.16));
  float d = max(min(outline, wing), p_water - uv.y);
  return vec4(inked(paint, d * 1.8), fillw(d, 0.12));
}`,
});

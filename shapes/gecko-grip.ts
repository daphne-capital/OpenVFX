import { defineShape } from '../core/define.ts';

export const geckoGrip = defineShape({
  name: 'gecko-grip',
  about: 'A five-toed grip seen through glass, with individual contact fronts and bowed adhesive ridges.',
  params: { spread: 1, pad: 0.112, thickness: 0.055, ridges: 5, bloom: 0.11, stagger: 0.15, hold: 0.58, curl: 0.06, layer: 0 },
  glsl: `float digitBone(vec2 q, vec2 a, vec2 b, float ra, float rb) {
  vec2 ab = b - a;
  float h = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - ab * h) - mix(ra, rb, h);
}
float joinSkin(float a, float b, float k) {
  float h = max(0.0, k - abs(a - b));
  return min(a, b) - 0.25 * h * h / k;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 1.1 + vec2(0.0, 0.205);
  float press = smoothstep(0.0, 0.14, U);
  float lift = smoothstep(p_hold, p_hold + 0.18, U);
  float skin = press * (1.0 - lift);
  float palm = length(q * vec2(0.9, 1.12)) - (0.17 + p_thickness) * skin;
  vec2 heel = vec2(0.108, -0.41) * skin;
  float wrist = digitBone(q, vec2(0.0, -0.02), heel, 0.156 * skin, 0.089 * skin);
  float foot = joinSkin(palm, wrist, 0.07);
  float hot = 0.0;
  float coverage = 0.0;
  vec3 colour = c0;
  for (int i = 0; i < 5; i++) {
    float f = float(i) - 2.0;
    float outer = abs(f) * 0.5;
    float order = 0.5 * outer + 0.125 * (2.0 - f);
    float start = p_stagger * order;
    float grip = smoothstep(start, start + 0.122, U);
    float release = p_hold + 0.10 * (1.0 - order);
    float peel = smoothstep(release, release + 0.15, U);
    float trace = grip * (1.0 - smoothstep(release + 0.025, min(0.95, release + 0.245), U));
    float surge = grip * (1.0 - smoothstep(start + 0.11, start + 0.29, U));
    float a = (0.78 * f - 0.044 * f * f + 0.054) * p_spread;
    float len = 0.88 - 0.053 * f * f + 0.045 * f;
    vec2 dir = vec2(sin(a), cos(a));
    vec2 crossDir = vec2(dir.y, -dir.x);
    vec2 local = vec2(dot(q, crossDir), dot(q, dir));
    float bend = p_curl * (f < 0.0 ? -1.0 : 1.0);
    vec2 joint = vec2(bend, len * 0.55);
    vec2 base = vec2(0.0, 0.115);
    vec2 tip = vec2(0.0, len);
    if (p_layer == 1.0) {
      float reach = max(0.01, skin * (1.0 - peel));
      float width = p_thickness * sqrt(reach);
      float bone = digitBone(local, base * reach, joint * reach, 1.64 * width, 1.08 * width);
      float endBone = digitBone(local, joint * reach, tip * reach, 1.12 * width, 0.68 * width);
      float finger = min(bone, endBone);
      foot = joinSkin(foot, finger, 0.048);
      hot = max(hot, grip * (1.0 - smoothstep(0.28, len, length(local - tip))));
    } else {
      vec2 axis = normalize(tip - joint);
      vec2 v = local - tip;
      vec2 r = vec2(dot(v, vec2(axis.y, -axis.x)), dot(v, axis));
      float width = p_pad * (1.0 - outer * 0.12) * (1.0 + 0.095 * surge);
      vec2 st = r / width;
      float d = length(vec2(st.x * (1.0 - 0.18 * st.y), st.y * 0.73)) - trace;
      float mask = smoothstep(0.0, 0.12, trace);
      float opacity = 0.0;
      vec3 paint = c0;
      if (p_layer == 0.0) {
        float reach = p_bloom * (0.71 + 0.5 * surge) * trace;
        float spill = max(d * width, 0.0);
        opacity = EDGE > 0.2 ? halo(spill, max(0.001, reach)) * (0.58 + 0.26 * surge) * trace : fillw(spill - 0.44 * reach, 0.1);
        paint = mix(c1, c0, smoothstep(0.0, max(reach, 0.001), spill));
      } else if (p_layer == 2.0) {
        float arc = (st.y + 0.32 * abs(st.x)) * p_ridges * 0.36;
        float rib = smoothstep(-0.42, 0.44, cos(6.283185 * arc));
        float edge = smoothstep(-0.32, -0.09, d);
        paint = mix(mix(c0, c2, 0.24 + 0.64 * rib), c1, edge);
        opacity = fillw(d * width, width);
      } else {
        float pane = dot(v, vec2(dot(crossDir, vec2(0.86, -0.51)), dot(dir, vec2(0.86, -0.51))));
        float sheen = 1.0 - smoothstep(0.0, 0.26, abs(dot(uv, vec2(0.86, -0.51)) - (2.7 * U - 0.92)));
        float sweep = pane + width * (0.42 - 0.56 * sheen);
        float stripe = min(abs(sweep) - width * 0.115, abs(sweep + 0.048) - width * 0.043);
        float fade = length(v) - trace * (width + p_bloom * (0.55 + 0.62 * sheen));
        opacity = fillw(max(stripe, fade), 0.045) * (EDGE > 0.2 ? 0.37 + 0.56 * sheen : 1.0);
        paint = mix(c1, c0, 0.63 + 0.37 * sheen);
      }
      opacity *= mask;
      colour = mix(colour, paint, step(coverage, opacity));
      coverage = max(coverage, opacity);
    }
  }
  if (p_layer == 1.0) {
    float ridge = smoothstep(-0.055, 0.0, foot);
    vec3 skinTone = mix(c0, c1, 0.14 + 0.46 * hot + 0.22 * ridge);
    skinTone = mix(skinTone, c2, 0.55 * hot * ridge);
    float visible = EDGE > 0.2 ? smoothstep(0.12, 0.33, skin) : step(0.19, skin);
    return vec4(inked(skinTone, foot), fillw(foot, 0.18) * visible);
  }
  return vec4(colour, coverage);
}`,
});

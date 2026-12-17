import { defineShape } from '../core/define.ts';

/** A broken cap, stepped outer walls and vertical flutes on a tilted column of stone. */
export const pinnacle = defineShape({
  name: 'spire-fog-pinnacle',
  about: 'A rock spire with a sunlit face and fractures along the grain.',
  params: { lean: 0, crown: 0.28, facing: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = uv.y * 0.5 + 0.5;
  float phase = SEED * 6.28;
  float ledge = floor(11.0 * t + phase);
  float spine = p_lean * (t - 0.5) + 0.055 * sin(9.0 * t + phase);
  float x = (uv.x - spine) * p_facing;
  float reach = mix(0.71, p_crown, t) + 0.066 * sin(ledge * 2.1) + 0.025 * sin(t * 43.0 + phase);
  float cap = 0.90 - 0.15 * abs(x + 0.09) - 0.045 * floor(x * 4.0 + 0.2);
  float foot = -0.87 + 0.14 * abs(x) + 0.025 * sin(16.0 * x);
  float d = max(abs(x) - reach, max(uv.y - cap, foot - uv.y));
  float seam = x - 0.08 * sin(ledge * 0.91) + 0.10 * t;
  float grain = fract(seam * 4.5 + t * 0.55);
  float face = 0.12 + 0.53 * step(0.10, seam) + 0.16 * step(0.70, grain);
  vec3 rock = mix(c0, c1, face) * (0.44 + 0.48 * t);
  float rim = step(reach - 0.095, x) + step(cap - 0.045, uv.y);
  rock = mix(rock, c2, clamp(rim, 0.0, 1.0) * (0.26 + 0.68 * t));
  return vec4(inked(rock, d * 1.6), fillw(d, 0.23));
}`,
});

/** An uneven bank that parts in two, leaving thin skeins above the valley floor. */
export const valleyMist = defineShape({
  name: 'spire-fog-valley',
  about: 'A long cloud bank with a scalloped crest and a drifting opening.',
  params: { gap: 0, drift: 0, curl: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x + p_drift;
  float s = SEED * 6.28;
  float wave = sin(10.0 * x + s) + 0.52 * sin(23.0 * x - s) + 0.21 * sin(41.0 * x);
  float y = uv.y * 1.32 - p_curl * wave * 0.084 - 0.085 * sin(4.0 * x + s);
  float h = 0.62 + p_curl * 0.061 * wave;
  h *= 1.0 - 0.68 * smoothstep(0.48, 1.0, abs(uv.x));
  float cap = length(vec2(max(0.0, abs(uv.x) - 0.79) * 3.1, y)) - h;
  float breakUp = p_gap - abs(uv.x + 0.07 * sin(4.0 * y + s)) + 0.10 * y;
  float d = max(cap, breakUp * 2.0 + abs(y) * 0.64);
  vec3 colour = mix(c0, c1, smoothstep(-0.65, 0.62, y));
  colour = mix(colour, c2, 0.65 * smoothstep(h - 0.27, h, y));
  float cover = fill(d);
  if (EDGE > 0.2) cover = (1.0 - smoothstep(-0.53, 0.20, d)) * 0.84;
  return vec4(inked(colour, d * 2.5), cover);
}`,
});

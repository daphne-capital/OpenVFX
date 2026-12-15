// The screen shapes of the Earth's-shadow sky (ambient.atmosphere): the low haze, the shadow band, the pink rim above
// it and the dusk that takes them all. One shape each, so each is its own part with its own colours. uv is -1..1 across
// the whole screen, y up; the sky is everything above the horizon line `horizon`.
import { defineShape } from '../core/define.ts';

/**
 * Shared GLSL. `edgeY` is the shadow's upper edge: it stands `rise` above the horizon at the middle of the screen and
 * sags toward the sides by `arch`, so the band is a shallow dome. `cel` is 1 in a flat theme (hard edges, or art
 * pixels), where every gradient is drawn in a few solid steps instead of a smooth ramp.
 */
const SKY = `float edgeY(vec2 uv) {
  float x = uv.x * ASPECT * 0.5;
  return p_horizon + p_rise - p_arch * x * x;
}
float cel() {
  return max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
}
float aboveHorizon(vec2 uv) {
  float a = uv.y - p_horizon;
  return mix(smoothstep(0.0, 0.03, a), step(0.0, a), cel());
}
float feather() {
  return 0.02 + 0.11 * p_soft;
}
`;

/** The shadow: the dark blue band standing on the horizon. c0 near its edge, c1 deep toward the ground. */
export const earthShadow = defineShape({
  name: 'earth-shadow',
  about: 'The Earth\'s shadow on the sky: a dome of c0 standing on the horizon, deepening to c1 toward the ground. `rise` is the height of its edge above the horizon, `arch` how much it sags to the sides.',
  params: { horizon: -0.45, rise: 0.6, arch: 0.2, soft: 1, px: 0 },
  glsl: `${SKY}
vec4 shape(vec2 uv) {
  float e = edgeY(uv);
  float d = e - uv.y;
  float f = feather();
  float inside = mix(smoothstep(-f, f, d), step(0.0, d), cel());
  float t = clamp(d / max(0.02, e - p_horizon), 0.0, 1.0);
  float steps = min(1.0, floor(t * 3.0) * 0.5);
  float k = mix(t, steps, cel());
  vec3 colour = mix(c0, c1, k);
  return vec4(colour, inside * aboveHorizon(uv));
}`,
});

/**
 * The rim: the pink band just above the shadow's edge, hard against the shadow and fading upward. `width` is how far it
 * reaches, `wash` how far its colour has gone toward c1, the pale tone it loses itself in.
 */
export const skyRim = defineShape({
  name: 'sky-rim',
  about: 'The pink rim above the Earth\'s shadow: c0 right at the shadow\'s edge, going to c1 toward the top of the band and as `wash` rises from 0 to 1. `width` is its height in screen units.',
  params: { horizon: -0.45, rise: 0.6, arch: 0.2, width: 0.2, wash: 0, soft: 1, px: 0 },
  glsl: `${SKY}
vec4 shape(vec2 uv) {
  float e = edgeY(uv);
  float h = uv.y - e;
  float t = h / max(0.01, p_width);
  float f = feather();
  // Against the shadow the edge is sharper than anywhere else: the band is lit from just there.
  float foot = mix(smoothstep(0.0, 0.5 * f, h), step(0.0, h), cel());
  float soft = foot * (1.0 - smoothstep(0.3, 1.0, t));
  float flat3 = step(0.0, h) * step(t, 1.0) * (1.0 - 0.5 * step(0.6, t));
  float body = mix(soft, flat3, cel());
  float tone = clamp(t * 0.7 + p_wash, 0.0, 1.0);
  tone = mix(tone, step(0.5, tone), cel());
  return vec4(mix(c0, c1, tone), body * aboveHorizon(uv));
}`,
});

/** The haze: a low glow along the horizon. c0 at the ground, c1 where it thins. `depth` is its height in screen units. */
export const horizonHaze = defineShape({
  name: 'horizon-haze',
  about: 'A low haze along the horizon: c0 on the ground line, thinning to c1 and then to nothing `depth` above it.',
  params: { horizon: -0.45, depth: 0.4, soft: 1, px: 0 },
  glsl: `float cel() {
  return max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
}
vec4 shape(vec2 uv) {
  float a = uv.y - p_horizon;
  float t = a / max(0.02, p_depth);
  float soft = (1.0 - smoothstep(0.0, 1.0, t)) * smoothstep(0.0, 0.03, a);
  float flat2 = step(0.0, a) * step(t, 1.0) * (1.0 - 0.45 * step(0.5, t));
  float body = mix(soft, flat2, cel());
  float k = mix(clamp(t, 0.0, 1.0), step(0.5, t), cel());
  return vec4(mix(c0, c1, k), body);
}`,
});

/** The dusk: the whole sky taking one colour. c0 high up, c1 along the horizon. */
export const duskSky = defineShape({
  name: 'dusk-sky',
  about: 'The sky above the horizon in dusk colours: c0 at the top, warming to c1 at the horizon.',
  params: { horizon: -0.45, px: 0 },
  glsl: `float cel() {
  return max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
}
vec4 shape(vec2 uv) {
  float a = uv.y - p_horizon;
  float t = clamp(a / max(0.1, 1.0 - p_horizon), 0.0, 1.0);
  float k = mix(1.0 - smoothstep(0.0, 0.85, t), min(1.0, floor((1.0 - t) * 3.0) * 0.5), cel());
  float sky = mix(smoothstep(0.0, 0.03, a), step(0.0, a), cel());
  return vec4(mix(c0, c1, k), sky);
}`,
});

import { defineShape } from '../core/define.ts';

export const studioTruss = defineShape({
  name: 'studio-truss',
  about: 'Twin lighting rails with diagonal braces and a highlight along the upper tube.',
  params: { bays: 8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 rail = uv * vec2(1.12, 1.85);
  float x = abs(rail.x);
  float brace = abs(abs(fract(rail.x * p_bays * 0.5) - 0.5) * 2.4 - 0.6 - rail.y) - 0.13;
  float pipe = abs(abs(rail.y) - 0.63) - 0.2;
  float d = max(min(pipe, brace), max(abs(rail.y) - 0.83, x - 0.986));
  vec3 metal = mix(c0 * 0.45, c1 * 0.7, fillw(pipe, 0.2));
  metal = mix(metal, c2, stroke(rail.y - 0.73, 0.085));
  return vec4(inked(metal, d), fillw(d, 0.16));
}`,
});

export const studioHead = defineShape({
  name: 'studio-head',
  about: 'Hanging Fresnel can with a stirrup mount, flared side shutters and a recessed socket.',
  params: { count: 4, widthRatio: 2.3, reverse: 0, elapsed: 0, sweep: 1.54, cooling: 0.22, lens: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Work in the nearest mount's coordinates so a whole bank uses one draw per material.
  float cell = (uv.x + 1.0) * 0.5 * p_count;
  float index = clamp(floor(cell), 0.0, p_count - 1.0);
  float rank = mix(index, p_count - 1.0 - index, p_reverse);
  float power = 1.0 - smoothstep(0.0, p_cooling, p_elapsed - p_sweep * rank / (p_count - 1.0));
  float x = abs(cell - index - 0.5) * p_widthRatio;
  float y = uv.y * 1.4;
  float mouth = length(vec2(x, (y + 0.34) * 1.58));
  if (p_lens > 0.5) {
    float radius = 0.45 * power;
    float dLens = mouth - radius;
    float hot = 1.0 - smoothstep(0.0, max(0.001, radius), mouth);
    float bloom = EDGE * 0.48 * halo(max(dLens, 0.0), 0.19);
    return vec4(inked(mix(c0, c1, hot), dLens), max(fillw(dLens, 0.41), bloom) * min(1.0, power * 3.0));
  }
  float clampBar = max(x - 0.11, abs(y - 0.76) - 0.22);
  float hanger = max(abs(max(x - 0.65, y - 0.60)) - 0.069, -0.08 - y);
  float pivot = length(vec2(x - 0.66, y - 0.03)) - 0.126;
  float shell = max(x - 0.54, abs(y) - 0.41);
  shell = max(shell, x + y * 0.7 - 0.69);
  float fins = max(abs(y + 0.40) - 0.32, abs(x - 0.61 + (y + 0.4) * 0.47) - 0.15);
  float d = min(min(clampBar, hanger), min(min(shell, fins), min(pivot, mouth - 0.595)));
  vec3 casing = c0 * (0.36 + 0.27 * (1.0 - x));
  casing = mix(casing, c1 * 0.75, fillw(pivot, 0.2));
  float slot = max(x - 0.345, abs(abs(y - 0.225) - 0.075) - 0.029);
  casing = mix(casing, c1, fillw(slot, 0.08));
  casing = mix(casing, c0 * 0.24, fillw(mouth - 0.56, 0.42));
  float lip = stroke(mouth - 0.52, 0.072);
  casing = mix(casing, mix(c1 * 0.43, c2, power), lip);
  casing += c1 * power * 0.52 * fillw(fins, 0.2) * (0.5 - y);
  return vec4(inked(casing, d), fillw(d, 0.4));
}`,
});

export const studioShaft = defineShape({
  name: 'studio-shaft',
  about: 'A widening fan of raking light with feathered edges and narrow shafts in the haze.',
  params: { throat: 0.23, aim: 0, fan: 0.72, phase: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((0.94 - uv.y) / 1.81, 0.0, 1.0);
  float x = uv.x - p_aim * t;
  float w = mix(p_throat, p_fan, t) * max(0.001, p_power);
  float side = abs(x) - w;
  float s = x / max(w, 0.001);
  float foot = -0.87 - uv.y - 0.083 * sqrt(max(0.0, 1.0 - s*s));
  float d = max(side, max(uv.y - 0.94, foot));
  float stripe = 0.5 + 0.5 * sin(17.0 * s + p_phase);
  float band = abs(s + 0.29) - 0.11;
  if (EDGE < 0.2) {
    vec3 flatBeam = mix(c1, c0, step(abs(s), 0.73));
    flatBeam = mix(flatBeam, c2, step(band, 0.0));
    return vec4(inked(flatBeam, d * 2.2), fillw(d, 0.36));
  }
  float rim = 1.0 - smoothstep(0.58, 1.04, abs(s));
  float rays = 0.68 + 0.18 * stripe + 0.14 * halo(max(band, 0.0), 0.13);
  float light = (0.94 - 0.63 * sqrt(t)) * (0.48 + 0.52 * rim) * rays;
  vec3 shaft = mix(c2, mix(c1, c0, rim), smoothstep(0.0, 0.49, t));
  return vec4(shaft, fillw(d, 0.34) * light * p_power);
}`,
});

export const studioPool = defineShape({
  name: 'studio-pool',
  about: 'An elliptical pool with a reflected crescent on the downstage edge.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.86;
  float gleam = stroke(r - 0.73, 0.085) * smoothstep(0.12, 0.63, -uv.y);
  vec3 pool = mix(c1, c0, smoothstep(0.12, 0.8, r));
  pool = mix(pool, c2, gleam);
  float a = EDGE < 0.2 ? fill(d) : fill(d) * (1.0 - 0.54 * r) + gleam * 0.27;
  return vec4(inked(pool, d), a);
}`,
});

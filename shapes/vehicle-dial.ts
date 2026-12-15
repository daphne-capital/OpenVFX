// Round dashboard dials: the face with its bezel, the ticks round it and a needle. All three share one arc: zero at
// the lower left, sweeping clockwise through `sweep` radians. Colour only through c0, c1 and c2 (the layer's colours).
import { defineShape } from '../core/define.ts';

/**
 * A dial's face: a dark glass disc tinted by c2, a bezel ring in c0 and a thin bright lip in c1 just inside it.
 * radius is a fraction of the quad's half-size, width the bezel's thickness.
 */
export const dialFace = defineShape({
  name: 'dial-face',
  about: 'A dashboard dial: darkened face in c2, bezel in c0, thin inner lip in c1.',
  params: { radius: 0.8, width: 0.07, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float w = max(p_width, 1.5 * PIXEL);
  float eb = abs(r - (p_radius - w * 0.5)) - w * 0.5;
  float lip = abs(r - (p_radius - w - 0.025)) - max(0.012, 0.9 * PIXEL);
  vec3 col = c2 * 0.7;
  col = mix(col, c1, fillw(lip, 0.04));
  col = mix(col, c0, fillw(eb, 0.08));
  float a = max(fill(d), EDGE * 0.4 * p_bloom * halo(max(d, 0.0), 0.12));
  return vec4(inked(col, d), a);
}`,
});

/**
 * The ticks round a dial, major ones with minor ones between. lit lights the ticks from zero up to that share of the
 * sweep (c1, dim c0 beyond), and flash turns the lit ones the hot colour c2.
 */
export const dialTicks = defineShape({
  name: 'dial-ticks',
  about: 'Ticks round a dial: unlit in dimmed c0, lit up to lit in c1, flash turns them c2. count majors with minor ticks between.',
  params: { radius: 0.7, sweep: 4.7, count: 9, minor: 2, len: 0.13, tick: 0.017, lit: 0, flash: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float s = mod(1.5707963 + p_sweep * 0.5 - atan(uv.y, uv.x), 6.2831853);
  float steps = (max(p_count, 2.0) - 1.0) * max(p_minor, 1.0);
  float stp = p_sweep / steps;
  float cell = clamp(floor(s / stp + 0.5), 0.0, steps);
  float da = s - cell * stp;
  float major = step(mod(cell, max(p_minor, 1.0)), 0.01);
  float len = p_len * mix(0.55, 1.0, major);
  float tw = max(p_tick * mix(0.6, 1.0, major), 0.8 * PIXEL);
  float d = max(abs(r * da) - tw, abs(r - (p_radius - len * 0.5)) - len * 0.5);
  float lit = step(cell / steps, p_lit + 0.0001);
  vec3 col = mix(c0 * 0.65, mix(c1, c2, p_flash), lit);
  float a = max(fill(d), EDGE * 0.5 * p_bloom * lit * halo(max(d, 0.0), 0.05));
  return vec4(col, a);
}`,
});

/**
 * A tapered needle with a short tail and a hub. value 0 is the dial's rest, 1 its end (it may pass 1 a little for
 * an overshoot). c0 is the needle, c1 the hub, c2 its tip.
 */
export const dialNeedle = defineShape({
  name: 'dial-needle',
  about: 'A dial needle at value 0..1 of the sweep: needle in c0, hub in c1, tip in c2.',
  params: { radius: 0.7, sweep: 4.7, value: 0, width: 0.04, hub: 0.075, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float ang = 1.5707963 + p_sweep * 0.5 - clamp(p_value, -0.2, 1.3) * p_sweep;
  vec2 l = rot2(ang) * uv;
  float L = p_radius * 0.92;
  float tail = p_radius * 0.17;
  float hw = max(mix(p_width, 0.2 * p_width, clamp(l.x / L, 0.0, 1.0)), 0.8 * PIXEL);
  float db = max((abs(l.y) - hw) * 0.9, max(-l.x - tail, l.x - L));
  float dh = length(uv) - p_hub;
  float dn = min(db, dh);
  vec3 col = mix(c0, c2, smoothstep(0.7, 0.95, l.x / L) * step(db, dh));
  col = mix(col, c1, step(dh, db));
  float a = max(fill(dn), EDGE * 0.55 * p_bloom * halo(max(dn, 0.0), 0.07));
  return vec4(inked(col, dn * 3.0), a);
}`,
});

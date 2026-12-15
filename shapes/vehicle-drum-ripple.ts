// A ripple packet that bends around something in the water: the shape of vehicle.dragon-boat-mid-autumn.
import { defineShape } from '../core/define.ts';

/**
 * Up to three crests of one ripple, spreading from the centre. Where the ring meets a wake (round the angle `aim`, from
 * the radius `meet` on) its front is held back in the middle and swings out to either side, as a wave does going past
 * a hull. radius, width, gap and meet are fractions of the quad's half-size; arc and aim are in radians.
 */
export const drumRipple = defineShape({
  name: 'drum-ripple',
  about: 'A packet of one to three ripple crests with a dent where it meets a wake and a bulge on either side of it.',
  params: { radius: 0.5, width: 0.1, bloom: 1, crests: 2, gap: 0.09, bend: 0.5, aim: 0, arc: 0.4, meet: 0.4, ragged: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = max(length(uv), 0.0001);
  float th = atan(uv.y, uv.x);
  float dth = th - p_aim;
  dth = atan(sin(dth), cos(dth));
  float x = dth / max(p_arc, 0.05);
  float e = exp(-0.5 * x * x);
  float hat = (1.0 - x * x) * e;
  float dhat = (x * x * x - 3.0 * x) * e;
  // The wake bites in as the ring passes it and goes on holding it back as it spreads.
  float k = p_bend * smoothstep(p_meet, p_meet + 0.16, p_radius);
  float amp = 0.15 * p_radius * k;
  float slope = -amp * dhat / max(p_arc, 0.05) / r;
  float rag = p_ragged * 0.05 * p_radius * (vnoise(vec2(cos(th), sin(th)) * 2.2 + PLAY * 17.0) - 0.5);
  float front = p_radius - amp * hat + rag;
  float norm = 1.0 / sqrt(1.0 + slope * slope);
  float a = 0.0;
  float dmain = 1.0;
  float inkD = 1.0;
  vec3 col = c0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float w = p_width * (1.0 - 0.3 * fi);
    float d = (abs(r - (front - fi * p_gap)) * norm) - w * 0.5;
    float pres = clamp(p_crests - fi, 0.0, 1.0);
    float ai = fill(d) * (1.0 - 0.28 * fi) * pres;
    vec3 ci = i == 0 ? mix(c0, c1, clamp(d / max(w, 0.001) + 0.5, 0.0, 1.0)) : mix(c2, c0, 0.25 * fi);
    if (ai > a) { a = ai; col = ci; inkD = d * max(1.0, 0.12 / max(w, 1e-4)); }
    if (i == 0) dmain = d;
  }
  a = max(a, EDGE * 0.5 * p_bloom * halo(max(dmain, 0.0), p_width * 1.5 + 0.02));
  return vec4(inked(col, inkD), a);
}`,
});

import { defineShape } from '../core/index.ts';

// The front and back lips of a thin, uneven gas shell catch the same pulse.
export const stellarVeil = defineShape({
  name: 'stellar-veil',
  about: 'A hollow stellar envelope with a rippled limb and curls of excited gas.',
  params: { beat: 0, folds: 7, depth: 0.14, drift: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) + PLAY * 6.283185;
    float w = p_folds * a + p_drift;
    float flow = sin(w + 1.4 * sin(3.0*a - p_drift)) + 0.44 * sin(2.0*w - 3.0*a);
    float rim = 0.81 + 0.024 * flow + 0.025 * sin(2.0*a + 0.7);
    float heat = 0.5 + 0.5 * cos(3.0*a - 0.8 * flow + p_drift);
    float thick = p_depth * (0.52 + 0.55*heat + 0.24*p_beat);
    float d = r - rim;
    float edge = max(d, -d-thick);
    float fold = abs(d + thick * (1.45 + 0.4*sin(w))) - 0.017;
    float strand = max(fold, 0.12*(0.46 - heat));
    float band = min(edge, strand);
    float light = smoothstep(-thick, 0.012, d);
    vec3 gas = mix(c0, c1, 0.18 + 0.68*light);
    gas = mix(gas, c2, heat*heat*(0.35 + 0.6*p_beat));
    float coverage = fillw(band, 0.18);
    if (p_flat > 0.5) return vec4(inked(gas, edge*3.0), fillw(edge, 0.18));
    float mist = halo(max(0.0, band), 0.14) * (0.14 + 0.15*p_beat);
    return vec4(gas, max(mist, coverage*(0.43 + 0.24*heat + 0.28*p_beat)));
  }`,
});

export const stellarHaze = defineShape({
  name: 'stellar-haze',
  about: 'Light leaking through the inner wall of the envelope.',
  params: { flat: 0, beat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float field = 0.54 + 0.08 * p_beat;
    if (p_flat > 0.5) {
      float d = r - field * 0.68;
      return vec4(inked(mix(c0, c1, 0.4 * fill(r - field*0.46)), d), fill(d));
    }
    return vec4(mix(c1, c0, smoothstep(0.0, field, r)), halo(r, field));
  }`,
});

export const stellarHeart = defineShape({
  name: 'stellar-heart',
  about: 'A small furnace with tapered diffraction rays and an optional long, dim trailing point.',
  params: { beat: 0, waist: 0.22, tail: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    q.x /= 0.77;
    if (uv.x < 0.0) {
      q.x /= 1.0 + 1.85*p_tail;
      q.y *= 1.0 + 3.5*p_tail*abs(uv.x);
    }
    float r = length(uv);
    float rays = (q.x + q.y + q.x*q.y*16.0) * (1.0 + 1.8 * p_tail) - 0.86;
    float d = min(length(q) - p_waist, max(rays / (2.0 + 12.0*length(q)), r - 0.8));
    float hot = 1.0 - smoothstep(0.0, p_waist*1.2, r);
    vec3 star = mix(c0, c1, smoothstep(0.0, 0.95, hot + p_beat * 0.24));
    star = mix(star, c2, smoothstep(0.42, 0.9, hot));
    float body = fillw(d, 0.18);
    if (p_flat > 0.5) return vec4(inked(star, 2.2*d), body);
    return vec4(star, max(body, 0.42 * halo(max(d, 0.0), 0.08)));
  }`,
});

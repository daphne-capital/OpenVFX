import { defineShape } from '../core/index.ts';

// Refract a light through two crossing wave fronts. The outer lens catches
// broken crescents; the inner light follows the same waves at a smaller scale.
export const submergedLens = defineShape({
  name: 'submerged-lens',
  about: 'A rippling lens with moving caustic seams and a broken rim.',
  params: { ripple: 0.05, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * U;
    vec2 q = uv;
    q.x += p_ripple * sin(9.0 * uv.y + t + 6.28 * PLAY);
    q.y += p_ripple * 0.65 * sin(7.0 * uv.x - t);
    float r = length(q);
    float a = sin(10.0*q.y + 3.0*q.x + t) + 0.58*sin(8.0*q.x - t);
    float b = sin(8.0*q.x - 5.0*q.y + t + PLAY*5.0) + 0.64*cos(12.0*q.y - t);
    float seam = min(abs(a),abs(b));
    float lit = smoothstep(0.24,0.62,r) * (1.0-smoothstep(0.04,0.27,seam));
    float edge = 0.76 + 0.038*a;
    float d = r-edge;
    float rim = stroke(d,0.027) * smoothstep(0.34,0.88,b+0.6*q.y);
    float body = mix(halo(max(r-0.24,0.0),0.56),fill(r-0.54),p_flat);
    float shards = lit * fillw(d,0.18);
    float wave = sin(20.0*q.y + 1.15*sin(5.0*q.x+t) + t);
    float glint = stroke(wave*0.05,0.024) * smoothstep(0.28,0.68,a) * fillw(d,0.15);
    float coverage = max(max(body,shards),max(glint,rim));
    vec3 col = mix(c1,c0,smoothstep(0.30,0.62,r));
    col = mix(col,c2, max(glint,max(rim,shards*0.68)));
    return vec4(col,coverage);
  }`,
});

export const submergedHeart = defineShape({
  name: 'submerged-heart',
  about: 'Nested hot and cool bands bent sideways by the water.',
  params: { ripple: 0.04, flat: 0, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * U;
    vec2 q = uv;
    q.x += p_ripple * (sin(12.0*q.y + t) + 0.4*cos(21.0*q.y - 2.0*t));
    q.y *= 0.92 + 0.035*sin(t);
    float r = length(q);
    float d = r-0.56;
    float inner = length(q - vec2(-0.06,0.045));
    float hot = mix(1.0-smoothstep(0.02,0.39,inner),fillw(inner-0.21,0.3),p_flat);
    float band = mix(smoothstep(0.28,0.66,r),smoothstep(0.40,0.43,r),p_flat);
    vec3 col = mix(c0,c1,band*0.63);
    col = mix(col,c2,hot*(0.72+0.28*p_heat));
    float haze = halo(max(0.0,r-0.26),0.38);
    return vec4(col,mix(haze,fill(d),p_flat));
  }`,
});

import { defineShape } from '../core/define.ts';

/** The same beating wings are projected onto the pool of light below each bug. */
export const lanternBug = defineShape({
  name: 'lantern-bug',
  about: 'Paired wings, antennae and a luminous, banded abdomen with an optional cast silhouette.',
  params: { beat: 1, shine: 1, cast: 0, slope: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x + p_slope * uv.y), uv.y);
  vec2 q = p - vec2(0.13, 0.12);
  vec2 axis = normalize(vec2(p_beat, 0.64));
  vec2 w = vec2(dot(q,axis), dot(q,vec2(-axis.y,axis.x)));
  float span = 0.24 + 0.13 * p_beat;
  float wing = (length((w - vec2(span,0.0)) / vec2(span,0.165)) - 1.0) * 0.165;
  float hind = (length((q - vec2(0.27,-0.145)) / vec2(0.26,0.12)) - 1.0) * 0.12;
  float head = length(p - vec2(0.0,0.29)) - 0.19;
  float feeler = length(p - vec2(0.22,0.615)) - 0.052;
  vec2 a = p - vec2(0.08,0.41);
  vec2 b = vec2(0.14,0.205);
  feeler = min(feeler,length(a - b * clamp(dot(a,b)/dot(b,b),0.0,1.0)) - 0.026);
  vec2 tail = (p + vec2(0.0,0.20)) / vec2(0.245,0.47);
  float body = (length(tail) - 1.0) * 0.245;
  float d = min(min(wing,hind),min(body,min(head,feeler)));
  if (p_cast > 0.5) {
    return vec4(inked(mix(c0,c1,0.16 - 0.15 * p.y) * 0.56,d),fillw(d,0.23));
  }
  vec3 glass = mix(c0,c2,0.20 + 0.58 * smoothstep(0.03,0.52,w.x));
  vec3 rgb = mix(c1,glass,fillw(wing,0.1));
  float cap = min(head,min(feeler,body));
  float bulb = max(body + 0.012,p.y + 0.12);
  vec3 shell = c1 * (0.32 + 0.42 * smoothstep(0.04,0.23,p.x));
  float band = abs(p.y + 0.065) - 0.026;
  shell = mix(shell,c0,fillw(max(body,band),0.05));
  float eye = length(p - vec2(0.086,0.32)) - 0.044;
  vec3 lamp = mix(c0,c2,0.25 + 0.74 * p_shine) * (1.0 + 0.68 * p_shine);
  shell = mix(shell,lamp,fillw(min(eye,bulb),0.09));
  rgb = mix(rgb,shell,fillw(cap,0.15));
  return vec4(inked(rgb,d),fillw(d,0.12));
}`,
});

export const fireflyRadiance = defineShape({
  name: 'firefly-radiance',
  about: 'A pool of radiance edged with isolated rays in flat styles.',
  params: { power: 1, pool: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float light = (1.0 - smoothstep(0.0,0.98,r)) * p_power;
  vec3 rgb = mix(c1,c0,light);
  if (EDGE > 0.2) return vec4(rgb,light * 0.78);
  if (p_pool > 0.5) {
    float d = length((uv - vec2(-0.12,0.39)) * vec2(1.0,2.9)) - 0.59;
    float rim = abs(length((uv - vec2(-0.12,0.39)) * vec2(1.0,2.9)) - 0.76) - 0.038;
    return vec4(rgb,fillw(min(d,rim),0.16));
  }
  float ray = abs(sin(atan(uv.y,uv.x + 0.0001) * 5.0)) - 0.31;
  float d = max(ray,abs(r - 0.67) - 0.11);
  return vec4(inked(c0,d),fillw(d,0.1));
}`,
});

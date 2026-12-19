import { defineShape } from '../core/define.ts';

export const inkTransfer = defineShape({
  name: 'ink-transfer',
  about: 'A loaded brush turns through an open loop, leaving split bristles, a pooled heel and stray spatters.',
  params: { grain: 0.12, pressure: 1, dry: 0, flecks: 0, salt: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.015, -0.075);
  vec2 key = vec2(p_salt, 3.7 * p_salt);
  float pulp = vnoise(8.0*q + key);
  float tooth = vnoise(32.0*q + key);
  float grit = p_grain * (0.68 * (pulp - 0.5) + 0.52 * (tooth - 0.5));
  float d;
  float tint;
  if (p_flecks > 0.5) {
    d = length(q - vec2(-0.56,0.57)) - 0.075;
    d = min(d,length(q - vec2(-0.72,0.42)) - 0.036);
    d = min(d,length(q - vec2(0.49,-0.57)) - 0.084);
    d = min(d,length(q - vec2(0.65,-0.49)) - 0.039);
    d = min(d,length(q - vec2(0.39,0.44)) - 0.048);
    d = min(d,length(q - vec2(-0.65,-0.45)) - 0.052);
    d = min(d,length(q - vec2(-0.53,-0.63)) - 0.026);
    d += 0.29 * grit + 0.115 * p_dry;
    tint = pulp;
  } else {
    // Sweep from a broad, wet upper tip around to the thin return at lower right.
    float r = length(q);
    vec2 dir = q / max(0.001,r);
    float track = r - 0.46 - 0.042 * dir.x * dir.y - 0.028 * dir.y;
    float weight = (0.133 - 0.064*dir.x + 0.047*dir.y) * p_pressure;
    float bristle = vnoise(vec2(track*66.0, 2.0*dir.y) + key);
    float split = max(0.0,bristle - 0.58) * (0.32 + 0.24*dir.x);
    float cut = min(q.x - 0.24 + 0.34*q.y, 0.38*q.x + 0.12 - abs(q.y));
    d = max(abs(track) - weight + split, cut);
    // A diagonal flick cuts through the loop and breaks into two pointed bristles.
    vec2 flick = vec2(0.88*q.x + 0.475*q.y, -0.475*q.x + 0.88*q.y);
    float along = clamp((flick.x + 0.45) / 1.21, 0.0, 1.0);
    float sweep = flick.y + 0.14 - 0.08*along*along;
    float nib = max(abs(sweep) - (0.147 - 0.14*along)*p_pressure, abs(flick.x - 0.155) - 0.605);
    float strand = max(abs(sweep + 0.088) - 0.031, abs(flick.x - 0.27) - 0.35);
    d = min(d, min(nib, strand));
    // Two short tongues of pigment soak into the plaster under the heel.
    vec2 lip = q - vec2(-0.29,clamp(q.y,-0.85,-0.37));
    vec2 nick = q - vec2(-0.12,clamp(q.y,-0.67,-0.42));
    d = min(d, length(lip) - 0.058*p_pressure);
    d = min(d, length(nick) - 0.035*p_pressure);
    d += grit + p_dry * (0.19 + 0.26*tooth);
    tint = clamp(0.52 + 2.6*track + 0.65*(pulp-0.5) + 0.16*dir.y, 0.0, 1.0);
  }
  vec3 dye = mix(mix(c1,c0,smoothstep(0.13,0.5,tint)),c2,smoothstep(0.55,0.92,tint));
  return vec4(inked(dye, d*2.8), fillw(d,0.13));
}`,
});

import { defineShape } from '../core/define.ts';

// A damp patch retreats towards the heel of the print. Both surfaces sample it in pad coordinates.
const moisture = `
float clayDry(vec2 p) {
  float front = length((p - vec2(0.08,-0.12)) * vec2(1.08,0.91));
  front += 0.19 * (vnoise(p * 6.0 + PLAY * 13.0) - 0.5);
  return smoothstep(1.03, 1.28, front + p_dry * 1.4);
}`;

export const clayPiece = defineShape({
  name: 'fingerprint-clay-piece',
  about: 'A thumb-smoothed piece of clay with a rolled edge and a retreating pool of slip.',
  params: { dry: 0, grain: 1 },
  glsl: moisture + `
float slab(vec2 p) {
  p.x += 0.06 * p.y;
  vec2 v = abs(p * vec2(1.05,1.13));
  float lumps = vnoise(p * 4.8 + PLAY * 18.0) - 0.5;
  return pow(pow(v.x, 2.7) + pow(v.y, 2.7), 1.0/2.7) - 0.86 + 0.11 * lumps;
}
vec4 shape(vec2 uv) {
  float d = slab(uv);
  float floorD = slab(uv + vec2(0.012,0.095));
  float edge = min(d, floorD);
  float dry = clayDry(uv);
  float pores = vnoise(uv * 63.0 + PLAY * 6.0);
  float grit = p_grain * ((pores - 0.5) * 0.22 + (vnoise(uv * 13.0) - 0.5) * 0.19);
  float sun = dot(uv, vec2(-0.55,0.83));
  vec3 body = mix(c1, c0, 0.66 + 0.15 * sun + 0.25 * dry);
  body = mix(body, c2, dry * (0.22 + 0.12 * sun));
  float roll = smoothstep(-0.12,-0.018,d);
  body = mix(body, mix(c1 * 0.54,c2,0.5 + 0.49 * sun),roll);
  body *= 1.0 + grit * (0.4 + 0.65 * dry) - 0.16 * smoothstep(0.78,0.91,pores) * dry;
  vec3 side = c1 * (0.43 + 0.15 * sun + grit + 0.15 * dry);
  vec3 paint = mix(side, body, fillw(d,0.06));
  return vec4(inked(paint, edge * 1.65), fillw(edge,0.12));
}`,
});

export const clayPrint = defineShape({
  name: 'fingerprint-clay-print',
  about: 'An off-centre loop of fingertip furrows with broken ends and wet bevels that dull as they set.',
  params: { dry: 0, press: 1, breadth: 0.5, tilt: 0.2, ridges: 6, depth: 1, curl: 0.4 },
  glsl: moisture + `
vec4 shape(vec2 uv) {
  float dry = clayDry(uv);
  vec2 p = rot2(p_tilt) * uv;
  p = vec2(p.x / p_breadth, p.y / 0.64);
  p.x *= 1.0 - 0.09 * p.y;
  float rim = length(p) - p_press;
  // Bend the ridge axis sideways below the core. The lower folds turn back under the loop.
  vec2 q = p - vec2(-0.09,0.21);
  float heel = max(-q.y,0.0);
  q.x -= p_curl * heel * heel + 0.025 * sin(6.0 * p.y + 5.0 * PLAY);
  q.y *= q.y < 0.0 ? 0.22 : 1.0;
  float curve = length(q);
  float base = -p.y - 0.18 + 0.13 * cos(p.x * 4.0 + 1.0);
  float h = max(0.24 - abs(curve-base),0.0);
  float field = max(curve,base) + h*h/0.96;
  float ridge = field * p_ridges + 0.085 * vnoise(p * 8.0 + PLAY);
  float cycle = fract(ridge) - 0.5;
  float cut = abs(cycle) - 0.245;
  float chip = vnoise(vec2(floor(ridge) * 8.0 + PLAY * 17.0, p.y * 7.0 + p.x * 3.2));
  float endGap = smoothstep(0.16,0.29,chip);
  float line = fillw(cut / p_ridges,0.045) * endGap;
  float ledge = smoothstep(0.0,0.22,cycle) * (1.0 - smoothstep(0.22,0.45,cycle)) * endGap;
  float wet = (1.0 - dry) * smoothstep(0.52,0.78,vnoise(p * 3.7 + PLAY));
  vec3 bed = mix(c1,c0,0.53 + dry * 0.44);
  bed = mix(bed,c2,dry * 0.19);
  vec3 darkGroove = c1 * (0.26 + 0.22 * dry);
  vec3 paint = mix(bed,darkGroove,line * p_depth);
  paint = mix(paint,c2,ledge * p_depth * (0.68 - 0.31 * dry));
  paint += wet * ledge * c2 * 0.85;
  float wall = smoothstep(-0.13,-0.015,rim);
  paint = mix(paint,mix(c1 * 0.32,c2,clamp(0.47 - 0.48*p.y + 0.24*p.x,0.0,1.0)),wall);
  return vec4(paint,fillw(rim * 0.5,0.08));
}`,
});

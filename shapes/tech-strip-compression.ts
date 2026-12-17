import { defineShape } from '../core/define.ts';

/** The ribs sample the undeformed strip at a higher density under the load. */
export const stripPress = defineShape({
  name: 'strip-press',
  about: 'A ribbed strip pinched between two moving pressure marks.',
  params: { layer: 0, front: 0, span: 0.3, depth: 0.7, set: 0, ribs: 14, phase: 0, load: 1, release: 0 },
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * 1.22;
  float x = uv.x / 0.88;
  float t = (x - p_front) / p_span;
  float squeeze = exp(-t*t*1.8);
  float pressed = t <= 0.0 ? 1.0 : squeeze;
  float force = p_load * p_depth;
  float h = 0.55 * (1.0 - force * mix(squeeze, pressed, p_set));
  float y = uv.y / h;
  float d = max((abs(x)-1.0)*ASPECT*0.88,abs(uv.y)-h);
  float u = x + 0.94 * force * (x-p_front) * squeeze;
  float tooth = fract((u+1.0)*0.5*p_ribs + p_phase + 0.065*y);
  if (p_layer < 0.5) {
    float bevel = smoothstep(-0.80,-0.60,y) * (1.0-smoothstep(0.72,0.87,y));
    float shine = 1.0-smoothstep(0.04,0.34,abs(y-0.40+0.18*sin(9.0*u)));
    vec3 metal = mix(c1,c0,bevel*(0.68+0.24*y));
    metal = mix(metal,c2,0.65*shine+0.25*squeeze);
    metal = mix(metal,c2,0.78*stroke(y-0.85,0.10));
    return vec4(inked(metal,d),fillw(d,0.26));
  }
  if (p_layer < 1.5) {
    float ridge = (abs(tooth-0.5)-0.17) * 1.76 * ASPECT / p_ribs;
    float edge = max(ridge,max(d+0.06,(abs(y)-0.74)*h));
    vec3 rib = mix(c0,c1,smoothstep(0.45,0.56,tooth));
    return vec4(mix(rib,c2,squeeze*0.56),fillw(edge,0.10));
  }
  vec2 q = vec2(abs(uv.x-p_front*0.88)*max(ASPECT,1.9),abs(uv.y));
  float tip = q.y - 0.55*(1.0-force);
  float jaw = max(abs(tip-0.135-q.x*0.72)-0.084,q.x-0.26);
  float band = max(d,abs(t)*0.6-0.18);
  float line = min(jaw+0.23*p_release,band+0.48*p_release);
  return vec4(mix(c0,c1,1.0-smoothstep(0.0,0.24,q.x)),
    max(fillw(line,0.14),EDGE*halo(max(line,0.0),0.26)*(1.0-p_release)));
}`,
});

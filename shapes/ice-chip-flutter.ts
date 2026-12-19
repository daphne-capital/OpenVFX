import { defineShape } from '../core/define.ts';

// The cut planes are shared by the flake, its projection and the band of light refracted past it.
export const iceChip = defineShape({
  name: 'ice-chip-flutter',
  about: 'A broken ice flake with a shifting bevel, its cast silhouette and a caustic fringe.',
  params: { cut: 0.5, tilt: 0, pass: 0, shine: 0.5 },
  glsl: `float flakeEdge(vec2 q) {
  float left = max(-q.x - 0.78, -0.61*q.x + 0.79*q.y - 0.62);
  float right = max(0.89*q.x + 0.46*q.y - 0.68, 0.53*q.x - 0.85*q.y - 0.58);
  float top = q.y + (p_cut-0.5)*0.64*q.x - 0.57;
  float base = max(-q.y - 0.52, -0.38*q.x - 0.92*q.y - 0.56 + 0.15*p_cut);
  return max(max(left,right),max(top,base));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x += (p_cut-0.5)*0.26*q.y;
  float d = flakeEdge(q);
  if (p_pass < 0.5) {
    float bend = flakeEdge(q + vec2(0.06*p_tilt,0.015));
    float fringe = stroke(bend + 0.06, 0.065 + 0.042*p_shine);
    float arc = fringe*smoothstep(-0.2,0.37,q.x*p_tilt-q.y);
    vec3 pool = mix(c0,c1,0.29 + 0.24*q.x);
    float edgeLight = 0.32 + 0.68*smoothstep(-0.43,0.38,q.x*p_tilt-q.y);
    return vec4(mix(pool,c2,arc)*edgeLight,fillw(d,0.72));
  }
  if (p_pass < 1.5) {
    float edge = smoothstep(-0.28,0.0,d);
    vec3 shade = mix(c0*0.24,c1*0.46,edge*0.64);
    return vec4(shade,fillw(d,0.68));
  }
  float seam = q.x + 0.48*q.y - 0.18*p_tilt;
  float ridge = q.y - 0.32*q.x + 0.09*p_tilt;
  float facet = step(0.0,seam)*0.48 + step(0.0,ridge)*0.52;
  vec3 ice = mix(c0,c1,facet);
  float side = flakeEdge(q + vec2(0.08*p_tilt,-0.15));
  ice = mix(ice,c0*0.58,fillw(-side,0.19));
  float bevel = flakeEdge(q + vec2(-0.13,0.13+0.08*p_tilt));
  float ray = stroke(seam,0.075)*smoothstep(-0.21,0.08,ridge);
  float fracture = abs(q.y-0.14-0.28*abs(q.x+0.12)+0.19*p_cut);
  float glint = stroke(fracture,0.048)*smoothstep(0.05,0.42,-seam);
  float shine = max(fillw(-bevel,0.14),max(ray,glint));
  ice = mix(ice,c2,0.31*step(0.0,ridge)+0.13*p_shine);
  ice = mix(ice,c2,shine*(0.72+0.28*p_shine));
  return vec4(inked(ice,d),fillw(d,0.55));
}`,
});

import { defineShape } from '../core/define.ts';

// The two roof slopes meet the vertical seam at the front corner. Erode the
// centres of all three faces together so a fading print keeps its perspective.
export const fallingCube = defineShape({
  name: 'falling-cube-echo',
  about: 'A three-faced block with chamfered edges that can recede to a wire cage.',
  params: { pitch: 0.39, rim: 0.065, hollow: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float slope = p_pitch / 0.76;
  float norm = inversesqrt(1.0 + slope * slope);
  float side = x - 0.76;
  float cap = (abs(uv.y) + slope*x - 0.45 - p_pitch) * norm;
  float hull = max(side,cap);
  float roof = (uv.y - 0.45 + p_pitch - slope*x) * norm;
  float joint = min(abs(roof), length(vec2(x,max(0.0,uv.y - 0.45 + p_pitch))));
  float edge = min(-hull,joint);
  float bevel = p_rim + 0.22*PIXEL;
  float band = max(1.35*bevel,1.08*PIXEL);
  float skin = max(hull,edge - mix(0.56,band,p_hollow));
  vec3 face = mix(c0,c1*0.78,step(0.0,uv.x));
  face = mix(face,c2,step(0.0,roof));
  float crest = 1.0-smoothstep(0.42*bevel,bevel,edge);
  vec3 trim = mix(c0,c2,0.54+0.36*uv.y);
  vec3 rgb = mix(face,trim*1.23,crest);
  return vec4(inked(rgb,skin*1.5),fillw(skin,0.24));
}`,
});

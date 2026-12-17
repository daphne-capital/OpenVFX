import { defineShape } from '../core/index.ts';

// All three pieces share the same local frame, with the first contact at its origin.
export const pitcherCup = defineShape({
  name: 'pitcher-cup',
  about: 'A hanging pitcher with a rolled, striped lip, spotted belly and hooked petiole.',
  params: { breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 2.0;
  float t = clamp((-q.y - 0.54) / 1.14, 0.0, 1.0);
  float x = (q.x + 0.075 - 0.13 * sin(3.3*t)) / p_breadth;
  float r = (0.64 - 0.27*sin(5.6*t) + 0.10*sin(9.5*t)) * sqrt(max(0.0, 1.0-t*t));
  float body = max(abs(x)-r, max(q.y+0.54, -1.68-q.y));
  vec2 rim = vec2((q.x+0.075)/0.755, (q.y+0.54)/0.21);
  float lip = (length(rim)-1.0)*0.21;
  vec2 a = q-vec2(-0.65,-0.57);
  vec2 b = vec2(-0.13,0.185);
  float hinge = length(a-b*clamp(dot(a,b)/dot(b,b),0.0,1.0))-0.083;
  vec2 vine = q - vec2(-0.68,-1.22);
  float curl = max(abs(length(vine)-0.40)-0.051, min(vine.x+0.22,vine.y));
  vec2 leaf = q-vec2(-1.12,-0.72);
  float mid = dot(leaf,vec2(-0.74,0.67));
  float across = dot(leaf,vec2(0.67,0.74))+0.31*mid*mid;
  float blade = abs(across) - 0.155 + 0.92*mid*mid;
  float plant = min(curl,blade);
  float d = min(min(body,lip),min(hinge,plant));
  float face = x / max(0.001,r);
  vec3 col = mix(c1, c0, smoothstep(-0.94,-0.48,face)*(1.0-smoothstep(0.24,0.86,face)));
  col = mix(col,c2,0.72*fillw(abs(face+0.45+0.09*sin(6.0*t))-0.085,0.06));
  vec2 freckle = vec2(x*5.3+t*1.8,t*5.2);
  freckle.x += floor(freckle.y)*0.49;
  float spots = length((fract(freckle)-0.5)*vec2(1.0,1.6))-0.21;
  col = mix(col,c2,fillw(spots,0.18)*(1.0-smoothstep(0.48,0.82,t)));
  vec3 foliage = mix(c1,c0,step(0.0,across));
  foliage = mix(foliage,c2,fillw(abs(across)-0.018,0.028));
  col = mix(col,mix(c1,foliage,fillw(blade,0.10)),fillw(plant,0.07)*(1.0-fillw(body,0.12)));
  col = mix(col,c1,fillw(hinge,0.14));
  vec3 band = mix(c2,c0,0.55*step(0.35,cos(22.0*atan(rim.y,rim.x))));
  float mouth = (length(rim*vec2(1.19,1.92))-1.0)*0.12;
  band = mix(band,c1*0.42,fillw(mouth,0.08));
  col = mix(col,band,fillw(lip,0.15));
  return vec4(inked(col,d*0.84),fillw(d*0.5,0.24));
}`,
});

export const pitcherLid = defineShape({
  name: 'pitcher-lid',
  about: 'A hinged leaf with a midrib, paired oblique veins and a drooping pointed tip.',
  params: { turn: 0.25, span: 1.72, depth: 0.19 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv*2.0 - vec2(-0.78,-0.385);
  vec2 axis = vec2(cos(p_turn),sin(p_turn));
  float along = dot(q,axis);
  float s = clamp(along/p_span,0.0,1.0);
  float y = dot(q,vec2(-axis.y,axis.x)) + 0.19*pow(s,5.0);
  float r = p_depth * pow(max(0.0,4.0*s*(1.0-s)),0.74);
  float edge = max(abs(y)-r,max(-along,along-p_span));
  float joint = length(q)-0.105;
  float d = min(edge,joint);
  float rib = y+0.024*sin(3.14159*s);
  vec3 col = mix(c1,c0,smoothstep(-0.024,0.025,rib));
  float vein = abs(fract(5.0*s-abs(rib)*2.7+0.12)-0.5);
  col = mix(col,c2,0.93*fillw(vein-0.072,0.09));
  col = mix(col,c2,fillw(abs(rib)-0.024,0.024));
  col = mix(col,c2,fillw(joint,0.09));
  col = mix(col,c1,fillw(length(q)-0.047,0.04));
  return vec4(inked(col,d*0.94),fillw(d*0.5,0.13));
}`,
});

export const pitcherBead = defineShape({
  name: 'pitcher-bead',
  about: 'A pear-shaped bead squashing to an oval, with a crescent reflection and high catchlight.',
  params: { horizontal: 0, bottom: 0, radius: 0.17, aspect: 1, point: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv*2.0-vec2(p_horizontal,p_bottom))/max(0.001,p_radius);
  q = vec2(q.x*sqrt(p_aspect),q.y/p_aspect-1.0);
  q.x *= 1.0+p_point*max(0.0,q.y);
  q.y /= 1.0+p_point*0.34*max(0.0,q.y);
  float d = length(q)-1.0;
  vec3 col = mix(c0,c1,smoothstep(-0.75,0.76,q.y));
  float crescent = max(length(q)-0.87,0.89-length(q-vec2(-0.17,0.25)));
  col = mix(col,c2,0.84*fillw(crescent,0.25));
  float glint = length((q-vec2(-0.35,0.36))*vec2(1.3,1.0))-0.26;
  col = mix(col,c2,fillw(glint,0.3));
  return vec4(inked(col,d*0.28),fillw(d*0.10,0.08));
}`,
});

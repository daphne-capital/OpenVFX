import { defineShape } from '../core/index.ts';

export const turnedWood = defineShape({
  name: 'turned-wood',
  about: 'A shallow turned wooden counter with a bevel, a routed rim and grain bending around a knot.',
  params: { turn: 0, depth: 0.26, tilt: 0.56, knot: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  float h = p_depth * 0.5;
  vec2 top = vec2(uv.x, (uv.y - h) / p_tilt);
  vec2 side = vec2(uv.x, (uv.y - clamp(uv.y, -h, h)) / p_tilt);
  float d = length(side) - 0.89;
  float r = length(top);
  float ca = cos(p_turn), sa = sin(p_turn);
  vec2 g = vec2(ca*top.x + sa*top.y, ca*top.y - sa*top.x);
  vec2 k = (g - vec2(p_knot, -0.14)) * vec2(1.55, 3.6);
  float burl = dot(k,k);
  float bend = g.y + 0.08*sin(g.x*3.7 + 1.4*g.y) - 0.21*exp(-burl);
  float grain = sin(bend*27.0 + 1.2*sin(9.0*bend) + 0.6*g.x);
  float line = smoothstep(0.48, 0.96, grain);
  vec3 face = mix(c0, c1*0.42, 0.24 + 0.48*line);
  face *= 0.98 + 0.12*top.y - 0.1*top.x;
  face = mix(face, c1*0.52, 1.0-smoothstep(0.05,0.15,burl));
  float key = clamp(0.5 + 0.56*top.y - 0.41*top.x, 0.0, 1.0);
  face = mix(face, c1*0.5, stroke(r-0.685,0.042));
  face = mix(face, mix(c0*0.78,c2,key), smoothstep(0.755,0.79,r));
  float wall = 0.31 + 0.29*(1.0-uv.x*uv.x) - 0.09*uv.x;
  vec3 body = mix(c1,c0,0.31)*wall;
  body *= 0.94 + 0.06*sin(uv.x*51.0 + p_turn*8.0);
  body = mix(body,c0*0.78,stroke(d+0.085,0.033));
  vec3 wood = mix(body,face,fillw(r-0.878,0.18));
  return vec4(inked(wood,d), fillw(d,0.32));
}`,
});

import { defineShape } from '../core/define.ts';

// Fold one forked branch into the six sectors of a snow crystal.
export const spearRime = defineShape({
  name: 'spear-rime',
  about: 'A six-armed ice crystal with paired branches and a diamond heart.',
  params: { thickness: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  float a = mod(atan(uv.y,uv.x)+0.523599,1.047198)-0.523599;
  vec2 q = length(uv)*vec2(cos(a),abs(sin(a)));
  float ray = max(q.y, q.x-0.86);
  vec2 b = q-vec2(0.43,0.0);
  vec2 v = vec2(0.68,0.7332);
  float fork = length(b-v*clamp(dot(b,v),0.0,0.34));
  float d = min(min(ray, fork)-p_thickness, q.x-0.21);
  vec3 col = mix(c0,c1,smoothstep(0.2,0.82,q.x));
  return vec4(inked(col,d*2.3),fillw(d,0.16));
}`,
});

// A single cut crystal: a diamond heel, a fluted shaft and a notched leaf point.
export const frostSpear = defineShape({
  name: 'frost-spear',
  about: 'A long ice lance with a split bevel and a travelling reflection.',
  params: { shoulder: 0.58, shine: 0, roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = 0.5 + uv.x / 1.9;
  float y = uv.y;
  float h = abs(y);
  float t = (x - p_shoulder) / (1.0 - p_shoulder);
  float heel = min(4.6*x, 0.74 - 3.25*x);
  float shaft = min(0.17 + 0.10*x, min(5.0*x, 4.0*(p_shoulder + 0.1 - x)));
  float socket = 0.49 - abs(t + 0.15)*3.6;
  float barb = min(0.87 - 1.52*(t + 0.09), 2.9*(t + 0.2) + h*0.54);
  float leaf = min(0.92*(1.0 - t), 0.41 + 2.8*t);
  float edge = max(max(heel, shaft), max(socket, max(barb, leaf)));
  float d = max(h - edge, max(-x, x - 1.0)*6.0);
  float ridge = y - p_roll * max(edge, 0.0);
  vec3 col = mix(c2, c1, step(0.0, ridge));
  float cut = step(0.20, t + h*0.44);
  col = mix(col, mix(c1,c0,step(0.0,ridge)), 0.7*cut);
  float side = step(0.56*edge, h);
  col = mix(col, mix(c1,c2,step(0.0,ridge)), side*0.82);
  float band = abs(t + 0.2 - 0.13*y);
  col = mix(col, c0, max(1.0-smoothstep(0.015,0.033,band), 1.0-smoothstep(0.018,0.05,abs(ridge))));
  float gleam = abs(x - p_shine - y*0.065);
  col = mix(col,c0,0.86*(1.0-smoothstep(0.009,0.07,gleam)));
  col = mix(col,c0,0.72*step(0.0,y)*(1.0-smoothstep(0.015,0.085,-d)));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});

import { defineShape } from '../core/index.ts';

export const splitVane = defineShape({
  name: 'split-vane',
  about: 'A curved flight feather with a bare quill and staggered breaks in the two vanes.',
  params: { breadth: 0.27, curve: 0.14, barbs: 9 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axis = normalize(vec2(0.81, 0.73));
  float x = dot(uv, axis);
  float y = dot(uv, vec2(-axis.y, axis.x)) - p_curve*x*x;
  float t = clamp((x+0.78)/1.86, 0.0, 1.0);
  float side = step(0.0, y);
  float span = p_breadth * pow(max(0.0, 4.0*t*(1.0-t)), 0.68) * (1.28-0.63*t) * mix(0.79,1.0,side);
  float v = abs(y);
  // A barb leans farther up the shaft as it leaves the spine.
  float lane = (t - v*(0.54+0.42*t) + side*0.039)*p_barbs;
  float split = abs(fract(lane)-0.5);
  float depth = 0.31 + 0.48*fract(floor(lane)*0.618+side*0.43+PLAY);
  float cut = max((split-0.115)*1.65/p_barbs, span*depth-v);
  float body = max(max(v-span, max(-0.78-x, x-1.08)), -cut);
  float shaft = max(v-max(0.021-0.015*x,min(PIXEL*0.56,0.046)), max(-1.10-x, x-1.04));
  float d = min(body,shaft);
  vec3 vane = mix(c1,c0, 0.12+0.62*side+0.19*t);
  vane = mix(vane,c2,0.14+0.43*smoothstep(0.48,0.98,v/max(span,0.001)));
  vane *= 0.83+0.17*smoothstep(0.04,0.23,split);
  vec3 col = mix(inked(vane,body*1.8),c2,fillw(shaft,0.055));
  return vec4(col, fillw(d,0.12));
}`,
});

export const pinStar = defineShape({
  name: 'pin-star',
  about: 'A point of light with four concave rays and a round centre.',
  params: { waist: 0.22, haze: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.21,1.0);
  float longAxis = max(q.x,q.y);
  float d = min(q.x,q.y) - p_waist*pow(max(0.0,1.0-longAxis/0.91),2.0);
  d = max(d,longAxis-0.91);
  vec3 col = mix(c0,c1,smoothstep(0.11,0.52,longAxis));
  return vec4(col,max(fillw(d,0.22),p_haze*halo(length(uv),0.82)));
}`,
});

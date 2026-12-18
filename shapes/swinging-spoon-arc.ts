import { defineShape } from '../core/define.ts';

// In handle-length coordinates the hinge is at zero and the bowl is one unit down.
export const swingingUtensil = defineShape({
  name: 'swinging-utensil',
  about: 'Polished spoon with a bright rolled lip, or a pendant shade and its bulb.',
  params: { breadth: 1, lamp: 0, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.52, 0.76) - vec2(0.0, 0.57);
  float x = q.x, y = q.y;
  float stem = length(vec2(x, y - clamp(y, -0.87, 0.0)));
  if (p_lamp > 0.5) {
    float cord = stem - 0.016;
    float socket = max(abs(x)-0.064, abs(y+0.76)-0.085);
    float skirt = max(abs(y + 0.91) - 0.12, abs(x)/p_breadth - 0.195 + 0.87*(y+0.91));
    float lip = length(vec2(max(abs(x)-0.305*p_breadth,0.0),y+1.03))-0.024;
    float bulb = length(vec2(x,y+1.025))-0.108;
    float d = min(min(cord,socket),min(bulb,min(skirt,lip)));
    vec3 metal = mix(c1,c0,smoothstep(-0.1,0.06,-x));
    metal = mix(metal,c2,fillw(abs(x+0.12+(y+0.91)*0.46)-0.025,0.07));
    vec3 paint = y < -1.005 ? mix(c0,c2,step(-0.001,lip)) : metal;
    return vec4(inked(paint,3.4*d),fillw(d,0.09));
  }
  float grip = stem - (0.031 + 0.034*smoothstep(-0.58,0.01,y));
  float eye = length(vec2(x,y+0.016))-0.023;
  vec2 b = vec2(x / (0.151*p_breadth), (y+1.0)/0.222);
  b.x *= 1.0 + 0.19*b.y;
  float r = length(b);
  float d = max(min(grip,(r-1.0)*0.16),-eye);
  float across = x+0.012+0.012*p_shine;
  vec3 handle = mix(c0,c1,smoothstep(-0.006,0.028,across));
  handle = mix(handle,c2,fillw(abs(across+0.009)-0.009,0.035));
  vec3 well = mix(c1,c0,smoothstep(-0.22,0.68,b.x*0.53-b.y+0.25*p_shine));
  float crescent = abs(length(b-vec2(0.11,-0.09))-0.69)-0.065;
  well = mix(well,c2,fillw(max(crescent,b.x+0.2*b.y+0.28)*0.15,0.04));
  vec3 rim = mix(c0,c2,smoothstep(-0.5,0.7,b.y-b.x));
  vec3 bowl = mix(well,rim,smoothstep(0.79,0.88,r));
  vec3 paint = mix(handle,bowl,1.0-smoothstep(0.96,1.02,r));
  return vec4(inked(paint,3.7*d),fillw(d,0.10));
}`,
});

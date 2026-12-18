import { defineShape } from '../core/define.ts';

// Unbend the sample position rather than rotating separate boards. A knot, its
// surrounding grain, the nail and the lip of snow all move in the same space.
export const fenceSnow = defineShape({
  name: 'fence-snow',
  about: 'Pinned wooden rails or a suspended cable with a breaking mantle of snow.',
  params: { wire: 0, bow: 0, twist: 0, width: 0.065, depth: 0.1, shed: 0, salt: 0, snow: 0, natural: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float ax = abs(x);
  float flex = max(0.0, 1.0 - x*x/0.6724);
  float offset = flex * (p_bow + p_twist*x);
  float height = mix(0.19, 0.0, p_wire);
  float y = uv.y - offset;
  float lower = (1.0 - p_wire) * (1.0 - step(0.0, y));
  float plank = y - height * (1.0 - 2.0*lower);
  float w = p_width;
  float edge = ax - 0.94;
  float rail = max(edge, abs(plank) - w);
  float px = ax - 0.82;
  float postTop = 0.46 - 0.56*abs(px);
  float post = max(abs(px)-0.082, max(uv.y-postTop, -0.52-uv.y));
  post = mix(post, 2.0, p_wire);
  if (p_snow > 0.5) {
    float bumps = 0.84 + 0.13*sin(x*17.0+p_salt+lower*3.0) + 0.07*sin(x*41.0-lower*7.0);
    float peel = p_shed - 0.19*lower - 0.17*ax + 0.025*sin(21.0*x+p_salt);
    float left = 1.0 - smoothstep(-0.035, 0.075, peel);
    float h = p_depth * bumps * left;
    float lip = plank - w + 0.017*left;
    float bank = max(max(lip-h, -lip-0.014*left*(1.0+sin(31.0*x))), edge + 0.024 - 0.021*left);
    bank = max(bank, (0.12-left)*0.15);
    float cap = length(vec2(px*0.85, uv.y-0.405)) - min(0.114, 0.061+0.44*p_depth);
    cap = max(cap, 0.392-uv.y+0.01*sin(36.0*x));
    float d = min(bank, mix(cap, 2.0, p_wire));
    float ridge = bank < cap ? lip / max(h, 0.001) : (uv.y-0.4)*10.0;
    vec3 paint = mix(c0, c1, smoothstep(-0.08, 0.24, ridge));
    paint = mix(paint, c2, smoothstep(0.28, 0.5, ridge));
    return vec4(inked(paint, d*4.0), fillw(d, 0.09));
  }
  float d = min(rail, post);
  float knotX = x + mix(0.35, -0.48, lower) + 0.08*sin(p_salt);
  float knot = length(vec2(knotX*0.46, plank+0.009));
  float grain = plank + 0.007*sin(8.0*x+p_salt) + 0.019*exp(-96.0*knotX*knotX);
  float streak = smoothstep(0.65, 0.92, sin(175.0*grain + 2.0*sin(5.0*x)));
  float face = 0.65 + 0.25*plank/w - 0.24*streak - 0.42*(1.0-smoothstep(0.01,0.018,knot));
  vec3 shade = mix(c1, c0*0.22, p_natural);
  vec3 wood = mix(shade, c0*0.79, clamp(face,0.0,1.0));
  wood = mix(wood, c2, 0.6*smoothstep(0.54, 0.75, plank/w));
  float nail = length(vec2(px, plank));
  wood = mix(wood, shade*0.48, (1.0-p_wire)*(1.0-smoothstep(0.022,0.031,nail)));
  wood = mix(wood, c2, (1.0-p_wire)*(1.0-smoothstep(0.009,0.015,nail)));
  vec3 timber = mix(shade, c0*0.85,0.35 + 0.21*sin(px*72.0+sin(uv.y*10.0)) + 0.27*step(px,-0.038));
  vec3 paint = mix(timber, wood, 1.0-smoothstep(-0.006,0.0,rail));
  return vec4(inked(paint, d*3.6), fillw(d, 0.08));
}`,
});

import { defineShape } from '../core/define.ts';

/** The sockets and enamel share the same slipping horizontal slices as the outer contour. */
export const skullSmear = defineShape({
  name: 'skull-smear',
  about: 'A folded ink stain that straightens into a skull with hollow eyes and a split nasal cavity.',
  params: { blur: 1, bend: 0.27, phase: 0, eyes: 1, jaw: 1, shift: 0, glint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float b = p_blur;
  float row = uv.y / (1.0 - 0.48*b);
  float t = p_phase + 2.3*b;
  float fold = 0.59*sin(9.0*row+t) + 0.25*sin(22.0*row-t) + 0.16*sin(46.0*row+t);
  float drag = b*(p_bend*fold + p_shift);
  vec2 q = vec2((uv.x-drag)/(1.0+0.18*b), row + b*0.075*sin(7.0*uv.x+t));
  float x = abs(q.x);
  float y = q.y;
  float dome = length(vec2(x, (y-0.176)*1.06))-0.57;
  float cheek = length(vec2((x-0.37)*1.1, y+0.195))-0.154;
  float muzzle = max(x-0.34-0.19*(y+0.4), abs(y+0.28)-0.185);
  float d = min(dome,min(cheek,muzzle));
  // Five individual teeth with a curved bite line and rounded tips.
  float toothX = min(2.0, floor(x/0.129+0.5));
  float toothY = y+0.418-0.018*toothX*toothX;
  float gap = min(0.014, 0.35*PIXEL);
  vec2 tooth = vec2(abs(x-0.129*toothX)-0.016+gap, abs(toothY+0.094*p_jaw)-0.095*p_jaw);
  d = min(d, length(max(tooth,vec2(0.0)))-0.037);
  vec2 eye = vec2(x-0.269, y+0.042-0.27*(x-0.269));
  float socket = length(vec2(eye.x, 1.12*eye.y))-0.183*p_eyes;
  socket = max(socket, eye.y-0.115*p_eyes);
  float nose = max(abs(y+0.278)-0.096, x-0.065+0.44*(y+0.278));
  nose = max(nose, -0.319-y-x*1.9);
  float hollows = min(socket,nose) + 0.225*b*b;
  d = max(d,-hollows);
  float slash = abs(q.x+0.163+0.45*(y-0.55)-0.073*smoothstep(0.50,0.55,y));
  d = max(d,min(0.017*smoothstep(0.385,0.66,y)-slash, y-0.39));
  float planes = smoothstep(-0.24,0.54,y-0.45*q.x) * (1.0-smoothstep(0.34,0.57,x));
  float lip = 1.0-smoothstep(0.025,0.082,abs(hollows));
  float enamel = 1.0-smoothstep(-0.49,-0.39,y);
  float ridge = 1.0-smoothstep(0.013,0.075,abs(dome+0.07));
  float shine = max(max(ridge*smoothstep(0.18,0.36,y), lip),enamel*0.8);
  float scan = 1.0-smoothstep(0.02,0.18,abs(y+0.32*q.x-p_glint));
  vec3 rgb = mix(c1,c0,0.28+0.72*planes);
  rgb = mix(rgb,c2,clamp(0.72*shine+0.68*scan+0.35*b*fold,0.0,1.0));
  float edge = fillw(d,0.26+0.74*b);
  float haze = halo(max(d,0.0),0.018+0.138*b);
  return vec4(inked(rgb,d*1.85), max(edge,EDGE*b*0.65*haze));
}`,
});

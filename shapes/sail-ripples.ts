import { defineShape } from '../core/define.ts';

// Both drawings use the waterline as their pivot when the boat is taken in.
export const skiffRig = defineShape({
  name: 'skiff-rig',
  about: 'A raked bow, sheer stripe, mast and a flying swallowtail at the masthead.',
  params: { air: 1, flutter: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv + vec2(0.0, 0.81)) / max(0.001, p_open) - vec2(0.0, 0.81);
  float x = q.x;
  float y = q.y;
  float deck = -0.63 + 0.075*x*x + 0.055*x;
  float keel = -0.83 + 0.08*x*x;
  float hull = max(max(y-deck, keel-y), max(-x-0.69-0.48*(y+0.81), x-0.53-1.48*(y+0.81)));
  float mast = max(abs(x-0.045)-max(0.023,0.56*PIXEL), abs(y-0.15)-0.80);
  float t = (x-0.045)/(0.23+0.19*p_air);
  float fold = y-0.865+0.055*t*(1.0-p_air)+0.037*t*sin(7.0*t+p_flutter);
  float flag = max(max(-t, t-0.72-4.0*abs(fold)), abs(fold)-0.079+0.018*t);
  flag = max(flag, max(t-1.0, abs(y-0.865)-0.16));
  float d = min(hull,min(mast,flag));
  vec3 paint = mix(c0,c1,smoothstep(-0.075,-0.052,y-deck));
  if (mast < hull) paint = c1;
  if (flag < min(hull,mast)) paint = c2;
  return vec4(inked(paint, d*1.8), fillw(d,0.22)*step(0.015,p_open)*step(max(abs(q.x),abs(q.y)),1.0));
}`,
});

export const reachingSails = defineShape({
  name: 'reaching-sails',
  about: 'A loose-footed mainsail and a jib, cut into bowed cloth panels by the wind.',
  params: { air: 1, camber: 0.2, flutter: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv + vec2(0.0, 0.81)) / max(0.001, p_open) - vec2(0.0, 0.81);
  bool jib = q.x > 0.045;
  float x = jib ? q.x-0.115 : -q.x-0.028;
  float h = (q.y+0.49)/(jib ? 1.10 : 1.27);
  float arch = max(0.0,4.0*h*(1.0-h));
  float draft = p_camber*p_air*arch;
  float reach = (jib ? 0.65 : 0.83)*(0.56+0.44*p_air);
  float leech = reach*(1.0-h) + draft*(jib ? 1.05 : 0.84);
  leech += (1.0-p_air)*0.029*arch*sin(15.0*h+p_flutter);
  float s = clamp(x/max(leech,0.025),0.0,1.0);
  float foot = 0.095*s - (0.115-0.085*p_air)*sin(3.14159*s) + 0.015*s*sin(p_flutter);
  float d = max(max(-x, (x-leech)*0.78),foot-h);
  float arc = h + (0.04+0.085*p_air)*sin(s*3.14159) - 0.07*s;
  float seam = abs(fract(arc*4.0+0.5)-0.5);
  float fold = sin(3.14159*pow(s,0.74));
  vec3 cloth = mix(c0,c1,0.16+0.84*smoothstep(0.12,0.91,fold));
  if (jib) cloth = mix(c2,c0,0.28+0.68*fold);
  if (arc > 0.49 && arc < 0.63) cloth = mix(c0,c2,0.52+0.48*fold);
  cloth = mix(c0,cloth,0.64+0.36*smoothstep(0.0,0.038,seam));
  if (h-foot < 0.043) cloth = c2;
  return vec4(inked(cloth,d*1.65),fillw(d,0.34)*step(0.015,p_open)*step(max(abs(q.x),abs(q.y)),1.0));
}`,
});

export const windCatsPaws = defineShape({
  name: 'wind-cats-paws',
  about: 'Small trains of capillary waves gather into moving patches where a gust touches the water.',
  params: { rows: 9, chop: 0.5, drift: 0, pressure: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.038*sin(7.0*x+2.0*p_drift) + 0.018*sin(21.0*x-p_drift);
  float lane = y*p_rows*0.5;
  float row = floor(lane+0.5);
  float r = hash21(vec2(row+11.0,PLAY));
  float w = x*(1.75+1.35*r) - p_drift*0.159155 + 4.0*r;
  float crest = fract(w)-0.5;
  float gustBand = 0.5+0.5*cos(5.2*x-p_drift+1.6*y+0.8*sin(5.0*y+PLAY));
  float shore = 1.0 - x*x - y*y + 0.09*(r-0.5);
  float depth = smoothstep(0.02,0.48,shore)*(0.24+0.76*gustBand)*p_pressure;
  float halfSpan = (0.38+0.11*r)*pow(depth,0.33);
  float ridge = lane-row+0.16*cos(6.28318*crest+r*3.0);
  float d = abs(ridge) - p_chop*depth*(0.42+0.31*r)*(1.0 - crest*crest/max(0.0001,halfSpan*halfSpan));
  vec3 paint = mix(c0,c1,smoothstep(0.05,0.9,gustBand));
  if (ridge > 0.06+0.075*r) paint = c2;
  return vec4(paint,fillw(max(d,abs(crest)-halfSpan)*2.0/p_rows,0.13)*smoothstep(0.0,0.09,depth));
}`,
});

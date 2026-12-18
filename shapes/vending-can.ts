import { defineShape } from '../core/define.ts';

const corners = `float bevel(vec2 v, vec2 b, float r) {
  vec2 q = abs(v) - b + r;
  return length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0) - r;
}`;

export const dispenser = defineShape({
  name: 'vending-cabinet',
  about: 'A chilled display, selector lights and a recessed pickup bay with a lifting shutter.',
  params: { open: 0, choice: 1 },
  glsl: `${corners}
vec4 shape(vec2 uv) {
  float shell = bevel(uv,vec2(.72,.95),.095);
  vec3 base = mix(c0,c1,.18 + .38*smoothstep(-.65,.58,-uv.y));
  base *= 1.0 - .36*smoothstep(.60,.65,uv.x);
  float windowD = bevel(uv-vec2(-.10,.46),vec2(.50,.37),.055);
  vec3 pane = c1*(.26 + .36*(uv.y-.1));
  vec2 shelf = uv-vec2(-.1,.46);
  float col = clamp(floor(shelf.x/.23+2.0),0.,3.);
  float row = step(0.,shelf.y);
  vec2 bottle = shelf - vec2((col-1.5)*.23,(row-.5)*.33+.018);
  float tin = bevel(bottle,vec2(.067,.102),.025);
  vec3 paint = mix(c0,c2,step(1.0,mod(col+row,2.0)));
  paint = mix(paint,c2,fillw(abs(bottle.y-.38*bottle.x)-.019,.04));
  pane = mix(pane,paint,fillw(tin,.12));
  float rail = bevel(vec2(shelf.x,bottle.y+.14),vec2(.49,.021),.01);
  pane = mix(pane,c0,fillw(rail,.07));
  pane = mix(pane,c2,.2*fillw(abs(shelf.x-.52*shelf.y+.19)-.052,.12));
  base = mix(base,c1*.24,fillw(windowD-.026,.3));
  base = mix(base,pane,fillw(windowD,.25));
  vec2 pad = uv-vec2(.515,.44);
  base = mix(base,c1*.38,fillw(bevel(pad,vec2(.079,.272),.038),.18));
  float lamp = length(pad-vec2(0.,.154))-.045;
  base = mix(base,c2,fillw(lamp,.08));
  base = mix(base,c0,fillw(bevel(pad+vec2(0.,.075),vec2(.018,.096),.012),.06));
  vec2 button = uv - vec2((col-1.5)*.23-.10,-.018);
  float lit = 1.-step(.5,abs(col-p_choice));
  base = mix(base,mix(c1*.48,c2,lit),fillw(bevel(button,vec2(.083,.037),.032),.09));
  vec2 bay = uv+vec2(0.,.50);
  float cut = bevel(bay,vec2(.577,.345),.065);
  base = mix(base,c2,fillw(cut-.022,.2));
  vec3 recess = c1*(.16+.21*smoothstep(-.31,.25,-bay.y));
  float lip = .31 - .62*(1.-p_open);
  recess = mix(recess,c0*.66,fillw(lip-bay.y,.09));
  recess = mix(recess,c2,fillw(abs(lip-bay.y)-.024,.05));
  recess = mix(recess,c1*.82,fillw(bay.y+.263,.1));
  base = mix(base,recess,fillw(cut,.22));
  return vec4(inked(base,shell),fillw(shell,.32));
}`,
});

export const drink = defineShape({
  name: 'vending-drink',
  about: 'Rolled rims, curved label, pull tab and a moving reflection on a drink can.',
  params: { gleam: 0 },
  glsl: `${corners}
vec4 shape(vec2 uv) {
  float end = smoothstep(.67,.79,abs(uv.y));
  float side = .478-.065*end;
  vec2 v = vec2(uv.x,uv.y+.085*(1.-uv.x*uv.x*4.));
  float body = bevel(v,vec2(side,.805),.066);
  float rim = bevel(vec2(v.x,abs(v.y)-.805),vec2(.447,.039),.034);
  vec2 lid = (uv-vec2(0.,.806))*vec2(1.,4.35);
  float cap = (length(lid)-.45)*.25;
  float d = min(min(body,rim),cap);
  float curve = smoothstep(-.38,.45,v.x);
  vec3 label = mix(c0,c1,.13+.70*curve);
  float band = abs(v.y-.38*sin(2.9*v.x+.42)-.08);
  label = mix(label,c2,fillw(band-.19,.24));
  label = mix(label,c2,fillw(abs(band-.266)-.018,.05));
  float badge = length(v-vec2(-.075,.157))-.186;
  label = mix(label,c1,fillw(badge,.17));
  label = mix(label,c2,fillw(length(v-vec2(-.112,.203))-.097,.10));
  label *= .82+.18*smoothstep(.0,.14,side-abs(v.x));
  float shine = abs(v.x-p_gleam);
  label = mix(label,c2,.50*fillw(shine-.033,.12));
  label = mix(label,c2,fillw(rim,.055));
  label = mix(label,mix(c1,c2,.55),fillw(cap,.06));
  label = mix(label,c2,fillw(abs(cap)-.018,.045));
  float tab = abs(length((lid+vec2(.05,0.))*vec2(1.,.69))-.114)-.038;
  label = mix(label,c1,fillw(tab,.045));
  return vec4(inked(label,1.6*d),fillw(d,.23));
}`,
});

export const glove = defineShape({
  name: 'vending-grip',
  about: 'Gloved palm and cuff behind the can, with a closing thumb in front.',
  params: { front: 0, grip: 0 },
  glsl: `${corners}
vec4 shape(vec2 uv) {
  vec2 v = 1.48*uv+vec2(.54,0.);
  float palm = bevel(v-vec2(.52,-.22),vec2(.53,.421),.295);
  float wrist = bevel(v-vec2(1.31,-.282),vec2(.56,.267),.15);
  float cuff = bevel(v-vec2(1.07,-.26),vec2(.147,.368),.088);
  float finger = bevel(v-vec2(.22,.09+.17*(1.-p_grip)),vec2(.53,.135),.12);
  float d = min(min(palm,finger),min(wrist,cuff));
  vec3 skin = mix(c0,c2,.34+.27*v.y);
  vec3 rgb = mix(skin,c1,fillw(wrist,.1));
  rgb = mix(rgb,c0,fillw(cuff,.15));
  rgb = mix(rgb,c2,fillw(abs(v.x-1.11)-.034,.08)*fillw(cuff,.1));
  if (p_front > .5) {
    vec2 t = v-vec2(.62-.27*p_grip,.18-.27*p_grip);
    vec2 a = vec2(.94*t.x-.34*t.y,.34*t.x+.94*t.y);
    d = bevel(a,vec2(.378,.144),.138);
    float knuckle = clamp(floor((.16-v.y)/.207),0.,2.);
    vec2 tip = v - vec2(-.455+.052*knuckle,.055-.207*knuckle);
    float curl = bevel(tip,vec2(.144,.091),.083) + .25*(1.-p_grip);
    d = min(d,curl);
    rgb = mix(c0,c2,.2+.54*smoothstep(-.14,.105,a.y));
    rgb = mix(rgb,mix(c0,c2,.36),fillw(curl,.08));
  }
  return vec4(inked(rgb,d),fillw(d*.68,.15));
}`,
});

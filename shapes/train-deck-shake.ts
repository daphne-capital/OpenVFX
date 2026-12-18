import { defineShape } from '../core/define.ts';

// The coach pivots independently of the axles. Its local drawing is twice as wide as it is tall.
export const deckCoach = defineShape({
  name: 'deck-coach',
  about: 'A passenger coach with a clerestory roof, recessed doors and a row of lit windows.',
  params: { panes: 5, blind: 2 },
  glsl: `float coachBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x,q.y),0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(2.0 * uv.x, uv.y);
  vec2 a = vec2(abs(p.x),p.y);
  float body = coachBox(p-vec2(0.0,-0.05),vec2(1.81,0.67),0.13);
  float eave = coachBox(p-vec2(0.0,0.57),vec2(1.86,0.15),0.14);
  float crown = coachBox(p-vec2(0.0,0.72),vec2(1.24,0.12),0.09);
  float skirt = coachBox(p+vec2(0.0,0.72),vec2(1.68,0.095),0.05);
  float d = min(min(body,eave),min(crown,skirt));
  vec3 col = mix(c0,c1,0.24*fillw(p.y+0.23,0.12));
  col = mix(col,c1,fillw(abs(p.y-0.135)-0.31,0.16));
  col = mix(col,c2,fillw(abs(p.y+0.34)-0.075,0.09));
  col = mix(col,0.55*c1,fillw(skirt,0.09));
  col = mix(col,0.70*c1,fillw(min(crown,eave),0.12));
  col = mix(col,c0,fillw(abs(p.y-0.62)-0.048,0.07));
  float pitch = 2.32 / p_panes;
  float cell = clamp(floor((p.x+1.16)/pitch),0.0,p_panes-1.0);
  vec2 win = p - vec2(-1.16+(cell+0.5)*pitch,0.135);
  float glass = coachBox(win,vec2(pitch*0.39,0.2),0.055);
  vec3 lit = mix(c2,c0,0.62*fillw(win.y-0.015,0.09)*step(abs(cell-p_blind),0.2));
  col = mix(col,lit,fillw(glass,0.14));
  vec2 door = a - vec2(1.46,-0.1);
  float frame = coachBox(door,vec2(0.215,0.53),0.045);
  col = mix(col,0.57*c1,fillw(frame,0.1));
  col = mix(col,mix(c0,c1,0.32),fillw(frame+0.045,0.08));
  col = mix(col,c2,fillw(coachBox(door-vec2(0.0,0.235),vec2(0.112,0.185),0.035),0.1));
  col = mix(col,c2,fillw(coachBox(door+vec2(0.0,0.43),vec2(0.15,0.03),0.02),0.04));
  return vec4(inked(col,d),fillw(d,0.22));
}`,
});

export const railTrucks = defineShape({
  name: 'deck-rail-trucks',
  about: 'A coupled line of wheel trucks beneath the rocking passenger cabins.',
  params: { cars: 3 },
  glsl: `vec4 shape(vec2 uv) {
  float span = uv.x * (p_cars + 0.2);
  float car = clamp(floor(0.5*(span+p_cars)),0.0,p_cars-1.0);
  vec2 p = vec2(abs(span + p_cars - 1.0 - 2.0*car)*5.0, uv.y);
  float bar = max(p.x-4.99,abs(p.y-0.40)-0.16);
  float chassis = max(p.x-4.12,abs(p.y-0.58)-0.23);
  float bogie = max(abs(p.x-2.85)-1.14,abs(p.y-0.17)-0.28);
  float axle = length(vec2(abs(p.x-2.85)-0.63,p.y+0.22));
  float d = min(min(bar,chassis),min(bogie,axle-0.59));
  vec3 col = 0.78*c0;
  col = mix(col,c1,fillw(abs(axle-0.445)-0.135,0.13));
  col = mix(col,c2,fillw(axle-0.225,0.18));
  return vec4(inked(col,d),fillw(d,0.28));
}`,
});

export const tremorMarks = defineShape({
  name: 'deck-tremor-marks',
  about: 'Two tapered flicks over the corners of a jolting carriage.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float t = (abs(uv.x)-0.685)/0.235;
  float arc = uv.y-0.38+0.69*t*t+0.25*t;
  float d = length(vec2(t,arc*3.4))-0.96;
  return vec4(mix(c0,c1,0.5+0.45*t),fillw(d,0.28));
}`,
});

export const railDeck = defineShape({
  name: 'deck-rail-span',
  about: 'Steel bridge deck with a continuous rail, open triangular bays and pinned end plates.',
  params: { bays: 8 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.9;
  float bay = (x+1.0)*0.5*p_bays;
  float tri = abs(fract(bay)*2.0-1.0);
  float y = uv.y;
  float rail = abs(y-0.77)-0.12;
  float girder = abs(y-0.41)-0.19;
  float foot = abs(y+0.7)-0.125;
  float strut = abs(y+0.66-tri*1.0)-0.175;
  float cap = max(0.945-abs(x),abs(y+0.105)-0.7);
  float d = max(abs(x)-1.0,min(min(rail,girder),min(min(foot,strut),cap)));
  vec3 col = mix(0.58*c0,c0,fillw(foot,0.13));
  col = mix(col,c1,fillw(min(girder,cap),0.14));
  col = mix(col,c2,fillw(rail,0.1));
  float pin = length(vec2((tri-0.88)*1.25,y-0.4))-0.083;
  col = mix(col,c2,fillw(pin,0.08));
  return vec4(inked(col,d*2.0),fillw(d,0.1));
}`,
});

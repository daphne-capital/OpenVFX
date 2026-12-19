import { defineShape } from '../core/define.ts';

/** An oblique view of a shaker deck. The near edge has a folded reinforcing lip. */
export const shakerDeck = defineShape({
  name: 'slurry-shaker-deck',
  about: 'A framed wire screen with open cells, rolled rails and paired fasteners.',
  params: { cells: 9, gauge: 0.11, mute: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 deckPoint = uv*1.18;
  float h = (deckPoint.y - 0.04) / 0.72;
  float x = (deckPoint.x - 0.062*h) / (0.85 - 0.055*h);
  vec2 edge = abs(vec2(x,h));
  vec2 cell = vec2(0.5*p_cells*(x+1.0), 1.5*(h+1.0));
  vec2 wire = abs(fract(cell + 0.5) - 0.5);
  float bars = min((wire.x-p_gauge)*2.0/p_cells, (wire.y-p_gauge)*0.66);
  float frame = max(edge.x-0.94, edge.y-0.87);
  float deck = max(max(edge.x-1.0, edge.y-1.0), min(-frame, bars));
  float lip = max(abs(x)-1.0, abs(h+1.07)-0.145);
  float d = min(deck, lip);
  float sheen = 0.28+0.32*smoothstep(0.02,0.08,wire.y);
  vec3 steel = mix(c1,c0,sheen);
  if (frame > 0.0) steel = mix(c1,c0,0.5+0.35*h);
  if (lip < 0.0) steel = mix(c1,c0,0.28+0.11*sin(x*11.0));
  float trim = min(abs(h+0.92)-0.035, abs(h-0.95)-0.025);
  float stud = length(vec2((abs(x)-0.954)*3.5, h+1.055))-0.076;
  steel = mix(steel,c2,1.0-smoothstep(0.0,0.025,min(stud,trim)));
  steel = mix(steel, 0.5*(c0+c1), p_mute);
  return vec4(inked(steel, d*4.0),fillw(d,0.06));
}`,
});

/** Surface waves spread away from the feed. Fine inclusions rotate with the slurry. */
export const slurryBank = defineShape({
  name: 'slurry-bank',
  about: 'A lobed bank of gritty liquid with a lifted rim and travelling wet crescents.',
  params: { phase: 0, grit: 0.4, speed: 1, spread: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float t = T*p_speed+p_phase;
  vec2 q = vec2(uv.x,uv.y*1.13);
  float r = length(q);
  float wave = sin(r*19.0-t*8.0+1.6*q.y);
  float lump = vnoise(q*vec2(5.3,2.2)+vec2(t*0.5,p_phase));
  float d = r-0.78-(lump-0.5)*p_spread-0.024*wave;
  float bend = q.y + 0.12*wave + 0.26*(lump-0.5);
  vec3 mud = mix(c1,c0, smoothstep(-0.57,0.36,bend));
  float grit = vnoise(vec2(q.x*28.0,q.y*6.0)+vec2(p_phase-t*0.8,t*0.34));
  mud = mix(mud,c1,p_grit*smoothstep(0.56,0.8,grit));
  float gleam = smoothstep(0.76,0.97,wave)*smoothstep(-0.18,0.38,bend)*(0.6+0.4*lump);
  float rim = (1.0-smoothstep(0.012,0.06,abs(d+0.093)))*smoothstep(0.1,0.42,uv.y);
  mud = mix(mud,c2,max(rim,gleam));
  return vec4(inked(mud,d*1.5),fillw(d,0.27));
}`,
});

export const slurryJet = defineShape({
  name: 'slurry-jet',
  about: 'A viscous rope that necks between surges, with sediment and a broken stripe of reflected light.',
  params: { phase: 0, speed: 1, grit: 0.6, pulse: 0.25, skew: 0, width: 1, start: 0, end: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = clamp(0.5-0.62*uv.y,0.0,1.0);
  float z = mix(p_start,p_end,y);
  float t = p_phase + T*p_speed;
  float a = 17.0*sqrt(z+0.08)-t*9.0;
  float surge = sin(a)+0.46*sin(1.84*a+3.0*p_phase);
  float tip = 0.28*exp(-14.0*z) + 0.26*exp(-24.0*(1.0-z));
  float radius = 0.58*(1.0-0.33*z+p_pulse*surge+tip);
  float x = (uv.x-p_skew*(z*z-0.5))/p_width - 0.19*z*sin(0.65*a+p_phase);
  float side = x/max(radius,0.06);
  float d = max((abs(x)-radius)*p_width, abs(uv.y)-0.806+0.045*side*side);
  float grit = vnoise(vec2(2.5*side+0.4*sin(a),a*1.4));
  vec3 body = mix(c0,c1,smoothstep(0.1,0.92,side+0.26*sin(a)));
  body = mix(body,c1,p_grit*smoothstep(0.58,0.8,grit));
  float strip = abs(side+0.42+0.13*sin(a+grit));
  float shine = (1.0-smoothstep(0.07,0.29,strip))*(0.37+0.63*smoothstep(-0.6,0.5,surge));
  body = mix(body,c2,shine);
  return vec4(inked(body,d*1.5),fillw(d,0.19));
}`,
});

import { defineShape } from '../core/index.ts';

// A common local frame keeps the inlaid light and the branching split registered
// with each column, including when the two shorter columns have different heights.
export const failingColonnade = defineShape({
  name: 'failing-colonnade',
  about: 'Stepped stone piers with luminous inlays and a fracture that forks through the shaft.',
  params: { layer: 0, spacing: 0.52, height: 0.8, girth: 0.15, stagger: 0.1, split: 0.017, jewel: 0.08, drain: 0.32 },
  glsl: `float pierSegment(vec2 q, vec2 a, vec2 b) {
    vec2 v = b-a;
    return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
  }
  vec4 shape(vec2 uv) {
    float col = clamp(floor(uv.x/p_spacing+0.5),-1.0,1.0);
    float rise = p_height*(1.0-abs(col)*0.18+col*0.028);
    float stage = U - (col+1.0)*p_stagger;
    float spent = smoothstep(0.15,0.15+p_drain,stage);
    float power = 1.0-spent;
    float grow = smoothstep(0.075,0.32,stage);
    float side = col < 0.0 ? -1.0 : 1.0;
    float x = (uv.x-col*p_spacing)*side;
    float y = (uv.y+0.78)/(rise+0.78);
    float ax = abs(x);
    float w = p_girth;
    float z = ax/w;
    float taper = 0.81-0.12*y;
    float shaft = max(ax-w*taper,abs(y-0.5)-0.433);
    float foot = max(ax-w*1.22,abs(y-0.035)-0.035);
    float stepBase = max(ax-w*(1.08-2.3*(y-0.07)),abs(y-0.095)-0.032);
    float crown = max(ax-w*1.18,abs(y-0.966)-0.034);
    float neck = max(ax-w*(0.85+3.7*(y-0.873)),abs(y-0.905)-0.035);
    float d = min(shaft,min(min(foot,stepBase),min(crown,neck)));
    float face = fillw(d,0.14);
    float chip = floor((x/w)*4.0);
    float brokenEdge = 0.08*abs(fract(z*1.9+col)*2.0-1.0)+0.055*sin(chip*7.1+col*12.0);
    float erode = smoothstep(0.68,0.965,U-0.012*col);
    float cut = y-1.18+1.37*erode+brokenEdge;
    float remain = fillw(cut,0.05);
    if (p_layer < 0.5) {
      float bevel = step(z,taper-0.17);
      vec3 stone = mix(c1,c0,0.08+0.18*bevel+0.12*y);
      stone *= 0.65+0.29*bevel-0.23*step(0.49*w,x);
      stone = mix(stone,c2*0.84,0.65*step(x,-0.43*w)*step(z,taper));
      float bands = max(step(y,0.129),step(0.87,y));
      float rim = min(min(abs(y-0.059),abs(y-0.116)),min(abs(y-0.919),abs(y-0.989)));
      stone = mix(stone,mix(c1,c2*0.94,fillw(rim-0.007,0.012)),bands);
      float slot = max(ax-0.27*w,abs(y-0.5)-0.354);
      stone *= 1.0-0.52*fillw(slot,0.045);
      stone *= 1.0-0.53*spent;
      return vec4(inked(stone,d),face*remain);
    }
    if (p_layer < 1.5) {
      float gem = ax+abs(y-0.755)*0.73-p_jewel;
      float channel = max(ax-0.145*w,abs(y-0.49)-0.337);
      float line = min(channel,gem);
      line = min(line,max(abs(ax-0.47*w)-0.038*w,abs(y-0.495)-0.30));
      float trim = max(ax-1.05*w,min(abs(y-0.952),abs(y-0.048))-0.011);
      line = min(line,trim);
      float level = 1.12-spent*1.24-y;
      float lit = fillw(-level,0.06);
      float burn = fillw(line,0.04)*lit;
      vec3 energy = mix(c0,c2,step(0.65,y));
      energy = mix(energy,c1,fillw(gem+0.032,0.025));
      float bloom = EDGE*halo(max(line,0.0),0.15)*0.58*power;
      return vec4(energy,remain*max(burn,bloom));
    }
    // Only the fracture layer needs segment distances. Keep the same fault
    // through the play, but give each shaft its own branching angles.
    float bend = 0.24*sin(col*2.35+PLAY*4.0);
    vec2 q = vec2(x,y);
    vec2 a = vec2(-0.84*w,0.72+0.22*bend);
    vec2 b = vec2((0.15+bend)*w,0.608);
    vec2 c = vec2((-0.31+bend)*w,0.52-0.12*bend);
    vec2 e = vec2((0.40-bend)*w,0.423);
    vec2 f = vec2((0.05-bend)*w,0.353+0.1*bend);
    vec2 g = vec2(0.84*w,0.245-0.34*bend);
    float seam = min(pierSegment(q,a,b),pierSegment(q,b,c));
    seam = min(seam,min(pierSegment(q,c,e),pierSegment(q,e,f)));
    seam = min(seam,pierSegment(q,f,g));
    vec2 fork = vec2((0.38+bend)*w,0.71);
    float branch = min(pierSegment(q,b,fork),pierSegment(q,fork,vec2(0.74*w,0.79)));
    branch = min(branch,pierSegment(q,c,vec2(-0.84*w,0.43+0.22*bend)));
    branch = min(branch,pierSegment(q,f,vec2(-0.61*w,0.17)));
    seam = min(seam,branch*1.65);
    float open = fillw(0.81-y-grow*0.69,0.035)*smoothstep(0.0,0.2,grow);
    float fissure = seam-max(0.54*PIXEL,p_split*(0.58+0.52*spent));
    float lip = fillw(fissure-0.016,0.024);
    float pit = fillw(fissure,0.024);
    vec3 cracked = mix(c2*(0.6+0.4*power),c1*0.13,pit);
    cracked = mix(cracked,c0,fillw(seam-p_split*0.47,0.01)*power);
    return vec4(cracked,lip*open*face*remain);
  }`,
});

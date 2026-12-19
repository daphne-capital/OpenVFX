import { defineShape } from '../core/define.ts';

// Work backwards from the softened case into the original flat dial. Keeping all three
// passes in these coordinates lets an oxide island ride a fold without sliding over it.
export const pocketWatch = defineShape({
  name: 'rusting-pocket-watch',
  about: 'Buckled watch case, advancing stippled corrosion and a pair of tapered hands.',
  params: { pass: 0, tilt: 0, sag: 0.5, dent: -0.35, rim: 0.15, grain: 7, seed: 1, turn: 0, front: 0 },
  glsl: `float watchNeedle(vec2 q, float angle, float reach, float width) {
  vec2 axis = vec2(sin(angle), cos(angle));
  float t = dot(q,axis);
  float w = width * (1.0 - 0.65 * smoothstep(0.3 * reach, reach, t));
  return max(abs(dot(q,vec2(axis.y,-axis.x))) - w, max(-0.13-t,t-reach));
}
vec4 shape(vec2 uv) {
  float ct = cos(p_tilt), st = sin(p_tilt);
  vec2 q = 1.8 * vec2(ct*uv.x+st*uv.y,ct*uv.y-st*uv.x);
  float fold = q.x - p_dent;
  float pull = p_sag * (0.85 * exp(-7.5*fold*fold) + 0.28 * smoothstep(0.08,0.82,q.x));
  pull *= 1.0 - smoothstep(0.0,0.92,q.y);
  q.y = (q.y + 0.34 * pull) / (1.0 + 0.66 * pull);
  float r = length(q);
  float dial = 1.0 - p_rim;
  if (p_pass < 0.5) {
    vec2 neck = q - vec2(0.0,1.065);
    float bow = abs(length(q - vec2(0.0,1.305))-0.165)-0.04;
    float knob = max(abs(neck.x)-0.128, abs(neck.y)-0.101);
    float dist = min(r-1.0,min(bow,knob));
    float shine = 0.5 + 0.5 * cos(9.0 * (q.x+0.58*q.y));
    float bevel = (r-dial)/p_rim;
    vec3 brass = mix(0.44*c1,c2,0.36+0.64*shine);
    brass = mix(brass,c0,0.65*stroke(bevel-0.68,0.14));
    brass = mix(brass,0.3*c1,0.8*stroke(bevel-0.24,0.12));
    brass = mix(brass,c2,0.75*fillw(knob,0.1)*(0.6+0.4*cos(80.0*q.x)));
    vec3 face = mix(c0,c2,0.1 + 0.2*r*r);
    float a = atan(q.y,q.x+0.00001);
    float major = abs(sin(6.0*a))*r/6.0;
    float minor = abs(sin(30.0*a))*r/30.0;
    float inset = dial-r;
    float ticks = max(max(major-0.027,inset-0.19),0.055-inset);
    float minutes = max(max(minor-0.009,inset-0.095),0.045-inset);
    float rail = abs(inset-0.032)-0.012;
    face = mix(face,c1*0.26,fillw(min(ticks,min(minutes,rail)),0.05));
    vec3 metal = mix(brass,face,fillw(r-dial,0.12));
    return vec4(inked(metal,dist*1.5),fillw(dist,0.22));
  }
  if (p_pass < 1.5) {
    vec2 grain = q*p_grain + vec2(p_seed,3.7);
    float dirt = vnoise(grain);
    float pits = vnoise(3.5*grain);
    float fine = hash21(floor(grain*9.0));
    float damage = 0.46*(dirt-0.5) + 0.24*(pits-0.5) + 0.08*(fine-0.5);
    float edge = min(length(q-vec2(-0.81,0.37)),0.42+length(q-vec2(0.54,-0.79)));
    // Raised hour batons and the rounded outer bead resist the stain longer.
    float sector = atan(q.y,q.x+0.00001);
    vec2 index = vec2(abs(sin(6.0*sector))*r/6.0, max(0.0,abs(dial-r-0.12)-0.056));
    float baton = length(index)-0.039 + 0.07*(dial-r-0.12);
    float bead = abs(r-1.0+0.32*p_rim)-0.018;
    float bite = max(edge + damage - p_front, -min(baton,bead) + 0.022*(pits-0.6));
    vec3 oxide = mix(0.22*c1,c0*0.68,clamp(0.23+0.5*pits+0.33*dirt,0.0,1.0));
    oxide = mix(oxide,c2,0.65*smoothstep(0.55,0.94,fine)*pits);
    oxide = mix(oxide,0.12*c1,fillw(pits-0.24,0.07));
    oxide = mix(oxide,c2,0.88*fillw(-bite-0.049,0.07));
    return vec4(oxide,fillw(max(bite,r-0.985),0.07));
  }
  float minute = watchNeedle(q,-0.91+p_turn,dial*0.81,0.071);
  float hour = watchNeedle(q,1.86+p_turn/12.0,dial*0.61,0.096);
  float d = min(minute,hour);
  vec3 hand = mix(c0,c2,step(minute,hour));
  hand = mix(0.16*c1,hand,fillw(d+0.015,0.04));
  hand = mix(hand,c1*0.22,fillw(r-0.098,0.08));
  hand = mix(hand,c0,fillw(r-0.057,0.05));
  return vec4(hand,fillw(min(d-0.008,r-0.098),0.06));
}`,
});

import { defineShape } from '../core/index.ts';

// Link space has one unit between centres. Test both families so the two
// crossings at a joint can have opposite depth without splitting a mesh.
export const shadowChain = defineShape({
  name: 'shadow-chain',
  about: 'Interwoven forged links, optional scarab shells and the rolling edge of a climbing shadow.',
  params: { layer: 0, count: 7, gauge: 0.145, curl: 0.16, shell: 0, plume: 0.19, phase: 0, sway: 0.08, drift: 0, front: 0 },
  glsl: `float limb(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(v - a - ab * clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float slide = (p_drift + PLAY) * 6.283 + p_phase;
  float y = uv.y;
  float x = uv.x - p_sway * (1.0 - y*y) * sin(y*3.6 + slide*0.46);
  float stepY = 1.8 / (p_count + 0.7);
  float row = y / stepY + 0.5 * (p_count - 1.0);
  float broad = clamp(2.0 * floor(0.5 * row + 0.5), 0.0, 2.0 * floor((p_count-1.0)*0.5));
  float thin = clamp(2.0 * floor(0.5 * row) + 1.0, 1.0, 2.0 * floor((p_count-2.0)*0.5)+1.0);
  vec2 a = vec2(x/stepY, row-broad);
  vec2 b = vec2(x/stepY, row-thin);
  vec2 va = vec2(a.x, a.y - clamp(a.y,-0.24,0.24));
  vec2 vb = vec2(b.x, b.y - clamp(b.y,-0.46,0.46));
  float wire = max(p_gauge,min(0.195,0.64*PIXEL/stepY));
  float da = abs(length(va)-0.46)-wire;
  float db = abs(length(vb)-0.215)-wire;
  if (p_layer < 0.5) {
    bool over = db < 0.0 && (da > 0.0 || a.x * a.y > 0.0);
    vec2 v = over ? vb : va;
    float radius = over ? 0.215 : 0.46;
    float edge = clamp((length(v) - radius) / wire,-1.0,1.0);
    vec2 n = v / max(length(v),0.001);
    float lit = dot(n,vec2(-0.66,0.75));
    float stripe = sin(7.0 * (over ? b.y : a.y) - a.x*2.4 + slide*0.32);
    float spec = smoothstep(0.61,0.92,cos(edge*4.4 - lit*1.7 + 0.45*stripe));
    vec3 base = mix(c1,c0,0.46+0.34*lit+0.18*stripe);
    vec3 metal = mix(base*(0.85-0.63*edge*edge),c2,spec*(0.74+0.24*stripe));
    metal += c2 * (0.55*spec*spec*max(0.0,stripe));
    metal *= 1.0 - 0.64 * (1.0-smoothstep(0.0,0.12,over ? da : db)) * step(0.0,over ? da : db);
    float d = min(da,db);
    if (p_shell > 0.001) {
      vec2 bug = a / p_shell;
      vec2 side = vec2(abs(bug.x),bug.y);
      float shell = (length(bug * vec2(1.08,1.0))-0.55);
      float head = length((bug-vec2(0.0,0.47))*vec2(1.0,1.3))-0.28;
      float feet = 2.0;
      for (int j=0; j<3; j++) {
        float t = float(j)-1.0;
        vec2 knee = vec2(0.73-0.1*abs(t),t*0.43+0.07);
        feet = min(feet,min(limb(side,vec2(0.34,t*0.22),knee),limb(side,knee,vec2(0.9-0.09*abs(t),t*0.6-0.06)))-0.052);
      }
      float armour = min(min(shell,head),feet);
      if (armour < 0.0) {
        float seam = min(abs(side.y-0.19+0.32*side.x*side.x),side.y<0.18 ? side.x : 1.0);
        float shine = 1.0-smoothstep(0.0,0.18,length((side-vec2(0.24,0.01))*vec2(1.4,0.6)));
        metal = mix(c1,c0,step(0.035,seam)*step(shell,-0.05));
        metal = mix(metal,c2,max(shine,1.0-smoothstep(0.035,0.07,length(side-vec2(0.16,0.51)))));
      }
      d = min(d,armour*p_shell);
    }
    return vec4(inked(metal,d),fillw(d*stepY,stepY*0.23));
  }
  float behind = p_front - y;
  float wave = sin(y*13.0-slide);
  float ripple = sin(y*23.0+slide*1.3);
  float waveX = x - p_plume*(0.44*wave+0.15*ripple);
  float width = p_plume*(0.86+0.15*ripple+0.11*cos(31.0*y-slide));
  float tip = behind + 0.047*wave - 3.2*waveX*waveX
            + 0.066*cos(38.0*waveX + slide*1.3) + 0.034*sin(54.0*x - slide);
  float wake = smoothstep(0.08,0.74,behind);
  float edge = abs(waveX) - width * (1.0-0.81*wake);
  float d = max(max(edge,-tip),abs(y)-0.892+0.045*sin(34.0*x+slide));
  if (p_layer < 1.5) {
    float seam = 1.0-smoothstep(0.0,0.033,abs(d+0.015));
    vec3 shade = mix(c0,c2,0.16+0.12*ripple)*(0.12+0.13*wave*wave);
    shade = mix(shade,c1,seam*(0.72-0.52*wake));
    return vec4(inked(shade,d*3.5),fillw(d,0.14));
  }
  float filament = 1.0;
  for (int i=0; i<4; i++) {
    float fi = float(i);
    float signX = mod(fi,2.0)*2.0-1.0;
    float h = behind + 0.1 - 0.115*fi;
    float t = clamp(h/0.79,0.0,1.0);
    float arc = sin(t*3.142);
    float curl = (p_plume*0.52+p_curl*arc*(0.83+0.43*sin(7.0*t+slide+fi*2.2)));
    float thread = abs(x-signX*curl-0.047*wave) - arc*(0.018+0.012*cos(11.0*t+fi));
    filament = min(filament,max(thread,max(-h,h-0.79)));
  }
  filament = max(filament,abs(y)-0.91);
  vec3 rim = mix(c0,c1,0.38+0.32*wave);
  return vec4(mix(rim,c2,0.42*(1.0-wake)),fillw(filament,0.045));
}`,
});

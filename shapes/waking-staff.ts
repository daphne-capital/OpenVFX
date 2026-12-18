import { defineShape } from '../core/index.ts';

// One local frame keeps the socket, the moving seam and the light aligned through the lift.
export const wakingStaff = defineShape({
  name: 'waking-staff',
  about: 'A tapered bound staff with a forked crown, travelling inlay and cut jewel.',
  params: { layer: 0, lift: 0, tilt: 0, gem: 0.2, shaft: 0.06, heat: 0, bloom: 0, count: 5, scatter: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv * 1.65 - vec2(0.0, p_lift);
  float ca = cos(p_tilt), sa = sin(p_tilt);
  vec2 q = vec2(ca*v.x-sa*v.y, sa*v.x+ca*v.y);
  vec2 g = q - vec2(0.0, 0.79);
  float x = abs(q.x);
  float w = p_shaft * (0.91 + 0.16*q.y);
  float facet = (x*1.38 + abs(g.y)) / p_gem;
  float jewel = (facet-1.0)*p_gem*0.6;
  float front = mix(-0.78, 1.04, p_heat);
  float warm = smoothstep(0.0,0.18,p_heat)*(1.0-smoothstep(front-0.16, front+0.08, q.y));
  if (p_layer < 0.5) {
    float rod = max(x-w, abs(q.y+0.225)-0.85);
    float grip = max(x-p_shaft*1.35, abs(q.y+0.33)-0.25);
    float butt = max(x-p_shaft*1.42, abs(q.y+1.01)-0.065);
    float collar = max(x-p_shaft*1.74, abs(q.y-0.435)-0.062);
    float t = clamp((q.y-0.46)/0.47, 0.0, 1.0);
    float fork = max(abs(x-(0.03+p_gem*(1.15*t+0.27*sin(3.14159*t))))-(0.068-0.058*t), abs(q.y-0.695)-0.235);
    float body = min(min(rod,grip), min(butt,min(collar,fork)));
    float outer = min(body,jewel);
    float bevel = smoothstep(-0.8,0.35,-q.x/p_shaft);
    vec3 paint = mix(c1,c0,0.18+0.48*bevel);
    if (grip < 0.0) {
      float thread = fract(9.0*q.y+q.x*2.4);
      paint = mix(c1,c0,0.16+0.38*step(0.73,thread));
    }
    if (min(collar,min(butt,fork)) < 0.0) paint = mix(c1,c2,0.36+0.50*bevel+0.14*warm);
    if (jewel < body) {
      float face = 0.16+0.24*step(0.0,-q.x)+0.24*step(0.0,g.y+0.5*q.x);
      paint = mix(c1,c2,face*(0.62+0.38*warm));
    }
    paint *= mix(0.48,1.0,warm);
    return vec4(inked(paint,outer*1.35),fillw(outer/1.65,0.045));
  }
  if (p_layer < 1.5) {
    float seam = max(abs(q.x+0.012)-w*0.54,abs(q.y+0.055)-0.635);
    float wave = max(abs(q.y-front+0.08)+0.42*x-0.087, x-0.18);
    wave = max(wave,abs(q.y+0.04)-0.61);
    float band = max(x-p_shaft*1.56, abs(abs(q.y+0.33)-0.23)-0.025);
    float tip = max(x-p_shaft*1.85,abs(q.y-0.435)-0.025);
    float d = max(min(wave,min(seam,min(band,tip))), q.y-front);
    float edge = abs(q.y-front);
    vec3 metal = mix(c0,c1,smoothstep(0.0,0.26,edge));
    return vec4(metal,fillw(d/1.65,0.025));
  }
  if (p_layer < 2.5) {
    float d = (facet-0.94*p_bloom)*p_gem*0.6;
    float face = 0.22+0.38*step(q.x,0.0)+0.24*step(0.0,g.y+0.4*q.x);
    vec3 stone = mix(c1,c0,face);
    stone = mix(stone,c2,1.0-smoothstep(0.12,0.54,facet));
    return vec4(stone,fillw(d/1.65,0.06));
  }
  if (p_layer < 3.5) {
    float radius = p_bloom*p_scatter;
    vec2 b = abs(g);
    float star = (sqrt(b.x)+sqrt(b.y*1.5));
    float d = star*star-radius;
    float a = fillw(d/1.65,0.035);
    if (EDGE > 0.2) a = max(a,0.60*halo(length(g),max(radius,0.001)));
    return vec4(mix(c0,c1,smoothstep(0.0,0.47,length(g))),a);
  }
  float dots = 2.0;
  for (int i=0; i<8; i++) {
    float j = float(i);
    if (j < p_count) {
      float f = fract(PLAY+0.618*j);
      float a = 6.283185*(j/p_count+0.16*PLAY);
      float phase = clamp((p_bloom-0.21*f)*1.28,0.0,1.0);
      vec2 pos = vec2(cos(a),sin(a)*(sin(a)>0.0 ? 0.57 : 0.82)) * (p_gem+phase*p_scatter*(0.52+0.36*f));
      vec2 z = abs(g-pos);
      float r = (0.085+0.058*f)*sin(3.14159*phase);
      if (phase > 0.0 && phase < 1.0) dots = min(dots, z.x*1.26+z.y-r);
    }
  }
  return vec4(mix(c0,c1,step(0.0,g.x)),fillw(dots/1.65,0.024));
}`,
});

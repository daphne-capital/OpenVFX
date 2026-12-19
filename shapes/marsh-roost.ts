import { defineShape } from '../core/define.ts';

export const roostBird = defineShape({
  name: 'marsh-roost-bird',
  about: 'A wader turning its long trailing legs down and folding two feathered wings over its back.',
  params: { face: 1, strokeY: .5, open: 1, reach: 1, look: 0 },
  glsl: `float plume(vec2 v, vec2 a, vec2 b, float r, float tip) {
  vec2 ab = b-a;
  float h = clamp(dot(v-a,ab)/max(dot(ab,ab),.0001),0.,1.);
  return length(v-a-h*ab)-mix(r,tip,h);
}
float fanWing(vec2 v, vec2 wrist, vec2 finger, float spread) {
  float d = plume(v,vec2(.02,.015),wrist,.145,.118);
  d = min(d,plume(v,wrist,finger,.117,.013));
  vec2 gap = vec2(-.075,-.105)*spread;
  d = min(d,plume(v,wrist+gap*.55,finger+gap,.103,.014));
  d = min(d,plume(v,vec2(-.16,0.),finger+2.*gap,.128,.01));
  return d;
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x*p_face,uv.y);
  vec2 head = vec2(.34-.117*p_reach,.19+.234*p_reach+p_look);
  vec2 elbow = vec2(.24,.075+.08*p_reach);
  float body = length((v+vec2(.045,0.))*vec2(.55,1.))-.196;
  body = min(body,plume(v,vec2(-.24,.02),vec2(-.57,-.074),.122,.033));
  body = min(body,plume(v,vec2(.10,-.065),elbow,.129,.08));
  body = min(body,plume(v,elbow,head,.082,.091));
  body = min(body,length(v-head)-.127);
  float bill = plume(v,head+vec2(.077,-.01),head+vec2(.445,-.062+p_look),.057,.004);
  float legs = 2.;
  for (int i=0;i<2;i++) {
    float dx = float(i)*.135-.077;
    vec2 toe = vec2(dx-.69*(1.-p_reach),-.155-.337*p_reach);
    vec2 knee = mix(vec2(dx,-.095),toe,.55)-vec2(.047,.012);
    float legWidth = max(.036,.51*PIXEL);
    legs = min(legs,plume(v,vec2(dx,-.095),knee,legWidth+.009,legWidth));
    legs = min(legs,plume(v,knee,toe,legWidth,legWidth));
    legs = min(legs,plume(v,toe,toe+vec2(.115*p_reach,0.),legWidth+.01,legWidth*.7));
  }
  float flap = p_strokeY*p_open;
  vec2 wrist = vec2(-.16+.055*p_open,.045+.48*flap);
  vec2 tip = vec2(-.51-.20*p_open,-.048+.84*flap);
  float nearWing = fanWing(v,wrist,tip,p_open);
  float farWing = fanWing(v,wrist+vec2(.33,.06)*p_open,tip+vec2(.65,.09)*p_open,p_open);
  float d = min(min(nearWing,farWing),min(min(body,bill),legs));
  vec3 col = mix(c1,c2,fillw(min(bill,legs),.05));
  col = mix(col,c0,fillw(body,.23));
  col = mix(col,mix(c1,c2,smoothstep(.29,.44,length(v))),fillw(nearWing,.17));
  float eye = length(v-head-vec2(.05,.027))-.035;
  col = mix(col,c1,fillw(eye,.05));
  return vec4(inked(col,2.3*d),fillw(d,.17));
}`,
});

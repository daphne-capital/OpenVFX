import { defineShape } from '../core/define.ts';

export const seedHopper = defineShape({
  name: 'feeder-seed-hopper',
  about: 'Loop handle, pitched cap, clear grain window and a rolled base.',
  params: { grain: .65 },
  glsl: `float boxD(vec2 q, vec2 b) {
  vec2 a = abs(q) - b;
  return length(max(a, vec2(0.0))) + min(max(a.x, a.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(.9, 2.05);
  float x = abs(p.x);
  float loopD = abs(length(p - vec2(0.0, 1.72)) - .164) - .045;
  float barrel = boxD(p + vec2(0.0,.27), vec2(.445,1.34)) - .057;
  float tray = boxD(p + vec2(0.0,1.69),vec2(.54,.065)) - .058;
  float roof = max(max(x-.77,1.02-p.y), p.y-1.57+.58*x) - .025;
  float lip = boxD(p-vec2(0.0,1.04),vec2(.75,.037))-.051;
  float d = min(min(loopD,barrel),min(tray,min(roof,lip)));
  vec3 col = mix(c1,c0,.23+.55*smoothstep(-.43,.05,-p.x));
  float pane = boxD(p+vec2(0.0,.29),vec2(.325,1.19))-.057;
  float level = -1.47+2.34*p_grain+.075*sin(8.0*p.x);
  float row = floor(7.0*p.y);
  vec2 cell = fract(vec2(5.0*p.x+.5*row,7.0*p.y))-.5;
  float kernel = length(cell*vec2(1.0,1.25))-.33;
  vec3 seed = mix(c0,c2,.37+.6*fillw(kernel,.12));
  vec3 glass = mix(.56*c1,seed,fillw(p.y-level,.18));
  glass = mix(glass,c2,.45*fillw(abs(p.x+.244)-.03,.06));
  col = mix(col,glass,fillw(pane,.28));
  col = mix(col,c1,fillw(min(tray,roof),.26));
  col = mix(col,c0,fillw(max(roof,p.x+.025),.25));
  float trim = min(min(lip,loopD),max(tray,abs(p.y+1.65)-.035));
  col = mix(col,c2,fillw(trim,.12));
  return vec4(inked(col,d),fillw(d,.32));
}`,
});

export const landingPeg = defineShape({
  name: 'feeder-landing-peg',
  about: 'One feeding port with a rounded sill and its own projecting foot rail.',
  params: { side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x*p_side,uv.y*.68);
  float rail = length(vec2(q.x-clamp(q.x,-.68,.81),q.y+.38))-.082;
  float stopD = length(q-vec2(.8,-.358))-.116;
  float port = length(q-vec2(-.563,.26))-.29;
  float sill = length(vec2(q.x-clamp(q.x,-.814,-.22),q.y-.015))-.073;
  float d = min(min(rail,stopD),min(port,sill));
  vec3 col = mix(c1,c0,fillw(-.371-q.y,.1));
  col = mix(col,c2,fillw(min(stopD,port),.17));
  col = mix(col,.28*c1,fillw(port+.085,.15));
  col = mix(col,c0,fillw(sill,.14));
  return vec4(inked(col,d),fillw(d,.25));
}`,
});

export const landingFinch = defineShape({
  name: 'feeder-landing-finch',
  about: 'Side-view finch with a forked tail, articulated primaries, cheek and dipping bill.',
  params: { face: 1, fan: 0, peck: 0, tail: .82 },
  glsl: `float ovalD(vec2 p, vec2 radius) {
  return (length(p/radius)-1.0)*min(radius.x,radius.y);
}
float featherD(vec2 p, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b-a;
  float h = clamp(dot(p-a,v)/dot(v,v),0.0,1.0);
  return length(p-a-h*v)-mix(r,tip,h);
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x*p_face,uv.y);
  vec2 foot = vec2(abs(p.x-.02)-.113,p.y+.46);
  float leg = featherD(foot,vec2(0.0),vec2(.02,.22),.027,.034);
  float toe = featherD(foot,vec2(-.038,0.0),vec2(.083,-.012),.03,.025);
  float tail = min(featherD(p,vec2(-.23,.02),vec2(-p_tail,.125),.125,.048),
                   featherD(p,vec2(-.25,.02),vec2(.07-p_tail,-.05),.113,.05));
  float body = ovalD(p-vec2(.003,-.025),vec2(.421,.337));
  vec2 head = p-vec2(.281+.102*p_peck,.219-.263*p_peck);
  float crown = length(head)-.265;
  vec2 bill = head-vec2(.21,-.008);
  float beak = max(-bill.x,abs(bill.y+.42*p_peck*bill.x)+.382*bill.x-.099);
  float d = min(min(leg,toe),min(tail,min(body,min(crown,beak))));
  vec3 col = mix(c2,c1,fillw(tail,.16));
  col = mix(col,c0,fillw(min(body,crown),.25));
  float bib = ovalD(p-vec2(.195,-.218),vec2(.297,.226));
  col = mix(col,c2,fillw(max(bib,body),.2));
  col = mix(col,c1,fillw(max(crown,.052-head.y-.35*head.x),.17));
  col = mix(col,c2,fillw(beak,.1));
  float eye = length(head-vec2(.105,.04));
  col = mix(col,c2,fillw(eye-.098,.1));
  col = mix(col,c1*.09,fillw(eye-max(.064,.55*PIXEL),.06));
  col = mix(col,c2,fillw(length(head-vec2(.122,.064))-.021,.03));
  // Swing the folded wing from the shoulder, then splay its outer feathers.
  float a = -.225+1.21*p_fan;
  vec2 axis = vec2(-cos(a),sin(a));
  vec2 w = p-vec2(-.035,.04);
  vec2 q = vec2(dot(w,axis),dot(w,vec2(axis.y,-axis.x)));
  float wing = ovalD(q-vec2(.195,0.0),vec2(.34,.206));
  float outer = featherD(q,vec2(.22,.093),vec2(.55+.28*p_fan,.04+.105*p_fan),.098,.046);
  float middle = featherD(q,vec2(.19,0.0),vec2(.51+.225*p_fan,-.017-.028*p_fan),.104,.047);
  float inner = featherD(q,vec2(.18,-.096),vec2(.43+.164*p_fan,-.081-.13*p_fan),.094,.048);
  wing = min(wing,min(outer,min(middle,inner)));
  vec3 plume = mix(c1,c0,.34*fillw(outer,.09));
  plume = mix(plume,c2,fillw(abs(q.x+.31*q.y-.278)-.041,.08));
  col = mix(col,inked(plume,wing),fillw(wing,.22));
  d = min(d,wing);
  return vec4(inked(col,1.45*d),fillw(d,.24));
}`,
});

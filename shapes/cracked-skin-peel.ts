import { defineShape } from '../core/define.ts';

// The wrist tapers into the heel of the hand. A separate drawing lets a host
// use its own hand or place the shedding layer on a different limb.
export const sheddingHand = defineShape({
  name: 'shedding-hand',
  about: 'Back of an outstretched hand, with bent thumb, nail beds and knuckle creases.',
  params: { spread: 1 },
  glsl: `float finger(vec2 p, vec2 root, vec2 tip, float radius) {
  vec2 v = tip - root;
  float t = clamp(dot(p-root,v)/dot(v,v),0.0,1.0);
  return length(p-root-v*t) - radius*(1.0-0.21*t);
}
float joinSkin(float a, float b, float k) {
  float h = max(0.0,k-abs(a-b))/k;
  return min(a,b)-0.25*k*h*h;
}
vec4 shape(vec2 uv) {
  vec2 p = uv + vec2(0.0,0.05);
  float palm = length(vec2(p.x, (p.y+0.02)*0.85))-0.387;
  float wrist = max(abs(p.x+0.045*(p.y+0.3)) - (0.246-0.10*(p.y+0.41)),abs(p.y+0.515)-0.345);
  float d = joinSkin(palm,wrist,0.15);
  float thumb = min(finger(p,vec2(-0.27,-0.14),vec2(-0.52,0.065),0.125),
                    finger(p,vec2(-0.51,0.055),vec2(-0.635,0.255),0.10));
  d = joinSkin(d,thumb,0.115);
  float nail = length((p-vec2(-0.617,0.231))*vec2(1.25,0.97))-0.052;
  float crease = abs(p.y+0.445-0.18*p.x*p.x+0.03*sin(p.x*10.0))+abs(p.x)*0.06;
  for(int i=0;i<4;i++) {
    float j = float(i)-1.5;
    vec2 base = vec2(j*0.18,0.215-0.043*j*j);
    vec2 tip = vec2(j*(0.18+0.075*p_spread),0.91-0.066*j*j-0.045*j-0.085*max(j-0.5,0.0));
    float r = 0.097 - 0.012*max(j-0.5,0.0);
    d = joinSkin(d,finger(p,base,tip,r),0.055);
    vec2 axis = normalize(tip-base);
    vec2 q = vec2(dot(p-tip,vec2(axis.y,-axis.x)),dot(p-tip,axis));
    nail = min(nail,length(vec2(q.x,(q.y+0.024)*0.74))-0.54*r);
    float joint = abs(q.y+0.33*length(tip-base)+q.x*q.x*2.3)+abs(q.x)*0.15;
    crease = min(crease,joint);
  }
  float shade = clamp(0.48-0.60*p.x+0.25*p.y+0.19*smoothstep(0.0,0.15,-d),0.0,1.0);
  vec3 paint = mix(c1,c0,shade);
  paint = mix(paint,c1,0.7*fillw(crease-0.011,0.06));
  paint = mix(paint,c2,0.68*fillw(nail,0.06));
  return vec4(inked(paint,1.9*d),fillw(d,0.18));
}`,
});

// Find the two closest islands in a warped cell grid. Their distance
// difference gives continuous branching seams. Each island rolls back on
// its own slant; the exposed underside follows that very same moving edge.
export const peelingSkin = defineShape({
  name: 'peeling-skin',
  about: 'A patch of dry skin that splits into flakes and turns back at the torn edges.',
  params: { seed: 1, cells: 4, split: 0.07, age: 0, curl: 0.23, underside: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 bias = vec2(p_seed,0.37*p_seed);
  vec2 wobble = vec2(vnoise(uv*8.0+bias),vnoise(uv*9.0-bias))-0.5;
  vec2 q = uv + wobble*0.067;
  float edge = length(q*vec2(1.38,0.98)) - 0.81 + 0.16*(vnoise(uv*4.0+bias)-0.5);
  vec2 grid = q*p_cells + bias;
  float nearD = 6.0;
  float nextD = 6.0;
  vec2 local = vec2(0.0);
  float id = 0.0;
  for(int j=-1;j<=1;j++) {
    for(int i=-1;i<=1;i++) {
      vec2 cell = floor(grid)+vec2(float(i),float(j));
      vec2 off = vec2(hash21(cell),hash21(cell+vec2(13.7,5.2)));
      vec2 delta = grid-cell-(0.14+0.72*off);
      float dist = dot(delta,delta);
      if(dist<nearD) {
        nextD = nearD;
        nearD = dist;
        local = delta;
        id = off.x;
      } else {
        nextD = min(nextD,dist);
      }
    }
  }
  float gap = 0.5*(sqrt(nextD)-sqrt(nearD));
  float wave = length(q+vec2(0.15,-0.24));
  float crack = smoothstep(0.0,0.29,p_age-0.24*wave);
  float delay = 0.32+0.24*id+0.18*(0.8-q.y+local.y/p_cells);
  float turn = smoothstep(delay,delay+0.54,p_age);
  float lip = 0.76-1.69*turn-local.y-(id-0.5)*local.x-0.35*local.x*local.x;
  float seam = gap-p_split*crack+0.032*(1.0-crack);
  float body = max(edge,max(-seam,-lip)/p_cells);
  float ridge = p_curl*sin(turn*3.141593);
  float grain = vnoise(q*31.0+bias);
  vec3 skin = mix(c0,c1,0.19+0.38*id+0.14*grain);
  skin = mix(skin,c2,0.75*crack*(1.0-smoothstep(0.0,0.075,seam)));
  skin *= 1.0-0.72*crack*(1.0-smoothstep(0.0,0.045,seam));
  skin *= 1.0-0.48*(1.0-smoothstep(0.0,0.13,lip-ridge))*smoothstep(0.0,0.07,ridge);
  if(p_underside>0.5) {
    body = max(body,(lip-ridge)/p_cells);
    float roll = clamp(lip/max(ridge,0.001),0.0,1.0);
    skin = mix(c0,c1,smoothstep(0.0,0.96,roll));
    skin = mix(skin,c2,0.9*pow(max(0.0,1.0-abs(roll-0.32)*2.2),2.0));
    body = max(body,0.02-ridge);
  }
  return vec4(inked(skin,body*3.5),fillw(body,0.075));
}`,
});

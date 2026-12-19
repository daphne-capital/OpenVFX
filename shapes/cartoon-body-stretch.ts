import { defineShape } from '../core/define.ts';

export const suctionPool = defineShape({
  name: 'suction-pool',
  about: 'A foreshortened spiral with a separate near lip to cover the crossing.',
  params: { spin: 0, lip: 0, rim: 0.13 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001);
    float wave = sin(3.0*a + p_spin - 13.0*r);
    float edge = r - 0.86 - 0.018*wave;
    float band = abs(edge + 0.5*p_rim) - 0.5*p_rim;
    float shine = smoothstep(0.25, 0.8, cos(a*4.0 + p_spin*0.6 - 2.0*r));
    vec3 lip = mix(c0, c2, 0.3 + 0.7*shine);
    if (p_lip > 0.5) {
      float front = max(band, uv.y + 0.04);
      return vec4(inked(lip, edge), fillw(front, 0.18));
    }
    vec3 well = mix(c1*0.22, c1, smoothstep(0.0, 0.76, r));
    float curl = smoothstep(0.24, 0.51, wave) * smoothstep(0.07, 0.39, r);
    well = mix(well*0.72, mix(c0,c2,0.28), curl*0.91);
    vec3 col = mix(well, lip, fillw(band, 0.18));
    return vec4(inked(col, edge), max(fillw(edge, 0.33), EDGE*0.45*halo(abs(edge), 0.1)));
  }`,
});

export const rubberTraveler = defineShape({
  name: 'rubber-traveler',
  about: 'A startled tufted traveler pulled feet first through a horizontal opening.',
  params: { head: 1.65, feet: 0.25, lean: 0, pull: 0, reach: 1, flail: 0 },
  glsl: `float beanLine(vec2 pt, vec2 a, vec2 b, float ra, float rb) {
    vec2 v = b-a;
    float f = clamp(dot(pt-a,v)/max(dot(v,v),0.0001),0.0,1.0);
    return length(pt-a-f*v)-mix(ra,rb,f);
  }
  float beanOval(vec2 pt, vec2 radii) {
    return (length(pt/radii)-1.0)*min(radii.x,radii.y);
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv*vec2(1.6,2.06) + vec2(0.0, 1.15);
    float h = p_head;
    float f = p_feet;
    float t = clamp((q.y-f)/max(h-f,0.01),0.0,1.0);
    q.x -= p_lean*t*t;
    vec2 b = vec2(abs(q.x), q.y);
    float waist = h - 0.54 - 0.46*p_pull;
    float hip = mix(f+0.36, waist, 0.28);
    float legX = mix(0.19,0.068,p_pull);
    float leg = beanLine(b, vec2(legX,f), vec2(legX*0.74,hip), 0.079, 0.115);
    float shoe = beanOval(b-vec2(legX+0.055,f),vec2(0.173,0.115));
    float body = beanLine(b, vec2(0.0,hip),vec2(0.0,h-0.28),0.27-0.16*p_pull,0.31);
    float side = sign(q.x);
    float lift = p_flail*side + p_pull*0.47;
    vec2 elbow = vec2(0.55*p_reach,h-0.53+0.45*lift);
    vec2 hand = vec2(0.82*p_reach,h-0.34+lift);
    float arm = min(beanLine(b,vec2(0.22,h-0.4),elbow,0.102,0.072),beanLine(b,elbow,hand,0.072,0.087));
    vec2 palm = b-hand;
    float glove = min(length(palm)-0.156,length(palm-vec2(-0.111,0.094))-0.078);
    glove = min(glove,beanLine(palm,vec2(0.05,0.06),vec2(0.112,0.18),0.069,0.057));
    vec2 face = q-vec2(0.0,h);
    face.y /= 1.0+0.19*p_pull;
    float skull = beanOval(face,vec2(0.52-0.064*p_pull,0.453));
    float tuft = beanLine(face,vec2(-0.08,0.34),vec2(-0.25,0.56),0.156,0.038);
    tuft = min(tuft,beanLine(face,vec2(0.06,0.34),vec2(0.07,0.525),0.127,0.038));
    skull = min(skull,tuft);
    float limbs = min(min(leg,shoe),min(arm,glove));
    float d = min(skull,min(limbs,body));
    vec3 col = mix(c0,c1,0.18+0.32*smoothstep(-0.23,0.22,-q.x));
    col = mix(col,c1,fillw(min(glove,shoe),0.07));
    float stripe = abs((q.y-hip)/max(0.1,h-hip)-0.36)-0.081;
    col = mix(col,c1,fillw(max(stripe,body),0.06));
    col = mix(col,c2,fillw(skull-0.018,0.04));
    col = mix(col,mix(c0,c1,0.22*smoothstep(-0.35,0.33,face.y-face.x)),fillw(skull+0.016,0.04));
    vec2 eye = vec2(abs(face.x)-0.168,face.y-0.053);
    float whites = beanOval(eye,vec2(0.146,0.197));
    col = mix(col,c2,fillw(whites-0.016,0.04));
    col = mix(col,c1,fillw(whites,0.04));
    float pupil = beanOval(eye-vec2(-0.024,-0.061),vec2(0.067,0.094));
    float mouth = beanOval(face+vec2(0.0,0.242),vec2(0.091+0.031*p_pull,0.089+0.042*p_pull));
    col = mix(col,c2,fillw(min(mouth,pupil),0.04));
    float glint = length(eye-vec2(-0.04,-0.024))-0.023;
    col = mix(col,c1,fillw(glint,0.02));
    float cut = -q.y - 0.13 + 0.18*q.x*q.x;
    d = max(d,cut);
    col = mix(c2,col,fillw(d+0.035,0.04));
    col = mix(col,c1,0.76*fillw(-0.057-cut,0.038));
    return vec4(inked(col,d*3.0),fillw(d,0.065));
  }`,
});

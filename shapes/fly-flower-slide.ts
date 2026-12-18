import { defineShape } from '../core/index.ts';

export const slideBloom = defineShape({
  name: 'slide-bloom',
  about: 'A tilted rosette with folded petals, radiating veins and a beaded pollen disk.',
  params: { petals: 8 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y * 1.15);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) * p_petals;
    float lobe = 0.5 + 0.5 * cos(a);
    float rim = 0.54 + 0.36 * sqrt(lobe) + 0.035 * q.y;
    float d = r - rim;
    vec3 petal = mix(c1, c0, smoothstep(0.18,0.78,r) * (0.48 + 0.52*lobe));
    float vein = smoothstep(0.93,1.0,lobe) * (1.0-smoothstep(0.34,0.75,r));
    petal = mix(petal, c2, 0.55*vein);
    float seed = length(q - vec2(0.0,0.035));
    vec3 disk = mix(c1,c2,0.6 + 0.38*smoothstep(-0.18,0.1,q.y));
    disk = mix(disk,c0,0.7*fillw(abs(seed-0.17)-0.033*cos(a),0.06));
    petal = mix(petal,inked(disk,seed-0.275),fillw(seed-0.275,0.28));
    return vec4(inked(petal,d),fillw(d,0.3));
  }`,
});

export const slidingFly = defineShape({
  name: 'sliding-fly',
  about: 'Side view of a bracing fly with jointed legs, a compound eye and two beating wings.',
  params: { beat: 0.5, grip: 0.5, span: 1 },
  glsl: `float flyOval(vec2 p, vec2 radius) {
    return (length(p/radius)-1.0)*min(radius.x,radius.y);
  }
  float flyLine(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b-a;
    return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.0,1.0));
  }
  vec2 wingSpace(vec2 q, float angle) {
    vec2 v = vec2(cos(angle),sin(angle));
    return vec2(dot(q,v),dot(q,vec2(-v.y,v.x)));
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.14,0.06);
    float legs = 2.0;
    for (int i=0; i<3; ++i) {
      float j = float(i)-1.0;
      vec2 hip = vec2(-0.04,j*0.14);
      vec2 knee = vec2(-0.31,j*0.32+0.1*p_grip);
      vec2 foot = vec2(-0.51+0.06*j,j*0.43-0.07+0.15*p_grip);
      legs = min(legs,min(flyLine(q,hip,knee),flyLine(q,knee,foot)));
    }
    legs -= max(0.038,0.62*PIXEL);
    vec2 wing = q-vec2(0.1,0.06);
    vec2 w1 = wingSpace(wing,0.44+0.16*PLAY+0.51*p_beat);
    vec2 w2 = wingSpace(wing,-0.42+0.48*p_beat);
    float reach = 0.405*p_span;
    float farWing = flyOval(w1-vec2(reach,0.0),vec2(reach,0.148));
    float nearWing = flyOval(w2-vec2(reach,0.0),vec2(reach,0.187));
    float wings = min(nearWing,farWing);
    vec3 membrane = mix(c0,c2,0.48+0.44*smoothstep(-0.04,0.18,w2.y));
    membrane = mix(membrane,c1,0.55*fillw(abs(w2.y+0.03*sin(7.0*w2.x))-0.012,0.04));
    vec3 rgb = mix(c1,inked(membrane,wings),fillw(wings,0.16));
    vec2 belly = wingSpace(q-vec2(0.06,-0.28),0.28);
    float abdomen = flyOval(belly,vec2(0.205,0.31));
    float thorax = length(q)-0.235;
    float head = length(q-vec2(-0.105,0.26))-0.226;
    float body = min(head,min(thorax,abdomen));
    float bands = smoothstep(0.36,0.58,cos(35.0*belly.y+4.0*belly.x));
    vec3 shell = mix(c1,c0,0.75*bands);
    shell = mix(shell,inked(mix(c1,c0,0.34),thorax),fillw(thorax,0.19));
    shell = mix(shell,c1,fillw(head,0.2));
    vec2 eye = q-vec2(-0.127,0.29);
    shell = mix(shell,c0,fillw(length(eye)-0.155,0.13));
    shell = mix(shell,c2,fillw(length(eye-vec2(-0.045,0.056))-0.052,0.05));
    rgb = mix(rgb,inked(shell,body),fillw(body,0.22));
    return vec4(rgb,fillw(min(legs,min(wings,body)),0.1));
  }`,
});

import { defineShape } from '../core/index.ts';

// An orthographic slice through a hinged slab. Project the same depth vector for
// every link so the near edge of the scroll stays continuous as the faces turn.
export const amberSlab = defineShape({
  name: 'amber-slab',
  about: 'A chipped stone panel with a cut end, a mineral seam and exposed bedding planes.',
  params: { angle: 0, half: 0.32, depth: 0.7, thick: 0.12, grain: 0.5, heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 along = vec2(cos(p_angle), sin(p_angle));
    vec2 up = vec2(-along.y, along.x);
    vec2 span = vec2(0.68, 1.0) * p_depth;
    vec2 axis = vec2(dot(along, span), dot(up, span));
    vec2 q = vec2(dot(uv, along), dot(uv, up));
    vec2 h = vec2(p_half, p_thick);
    vec2 front = q + axis * 0.5;
    vec2 n = normalize(vec2(axis.y, -axis.x));
    vec2 slab = abs(q) - h - abs(axis) * 0.5;
    float side = abs(dot(q,n)) - dot(h,abs(n));
    float dist = max(max(slab.x, slab.y), side);
    vec2 corner = abs(front) - h;
    float bevel = (corner.x + corner.y + 0.046) * 0.707;
    float cap = max(max(corner.x,corner.y),bevel);
    float limits = h.x + h.y - 0.042;
    float diag = abs(q.x + q.y) - 0.5 * abs(axis.x + axis.y);
    float crossDiag = abs(q.x - q.y) - 0.5 * abs(axis.x - axis.y);
    dist = max(dist, (max(diag,crossDiag) - limits) * 0.707);
    vec2 phase = vec2(p_grain*17.0,p_grain*9.0);
    float rough = vnoise(uv*17.0+phase) - 0.5;
    dist += 0.032*rough;
    vec2 t = (front * sign(axis) - h) / max(abs(axis),vec2(0.001));
    float z = clamp(max(t.x,t.y),0.0,1.0);
    vec2 face = (front-axis*z)/h;
    float broad = step(t.x,t.y);
    float x = mix(face.y,face.x,broad);
    float stratum = vnoise(vec2(x*2.1,z*6.0)+phase);
    float vein = abs(x - (0.55*p_grain-0.28) - 0.34*abs(z*3.0-1.0) + 0.22*abs(z*4.0-2.7) + rough*0.18);
    float light = mix(0.43,0.88,broad) + 0.12*step(0.57,stratum);
    vec3 rock = mix(c1*0.48,c0,light) * (0.78+0.2*stratum+0.14*rough);
    rock = mix(rock,c2,0.46*step(0.80,abs(x)) + 0.13*step(0.78,z));
    rock = mix(rock,c1*0.32,0.86*fillw(vein-0.065,0.08));
    rock = mix(rock,c2,fillw(vein-0.032,0.045)*(0.3+0.7*p_heat));
    float strata = front.y / p_thick + 0.22*front.x + 0.36*rough;
    vec3 endFace = mix(c1*0.4,c0*0.68,0.27+0.36*step(0.14,strata)+0.12*step(-0.5,strata));
    endFace = mix(endFace,c0,0.55*step(0.64,strata));
    rock = mix(rock,endFace,fillw(cap,0.12));
    rock = mix(rock,c2,(0.38+0.56*p_heat)*stroke(cap,0.024));
    rock *= 0.68 + 0.32*smoothstep(0.0,0.033,-dist);
    return vec4(inked(rock,dist),fillw(dist,0.13));
  }`,
});

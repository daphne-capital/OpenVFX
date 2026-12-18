import { defineShape } from '../core/define.ts';

export const puppet = defineShape({
  name: 'puppet-reveal',
  about: 'Articulated wire mannequin with a second pass for its polished outer casing.',
  params: { skin: 0, level: 0, bend: 0, build: 1, gauge: 0.01, rows: 3, stance: 0.2 },
  glsl: `
// Store the nearest link, its transverse coordinate, its longitudinal coordinate and its radius.
vec4 linkAt(vec2 q, vec2 a, vec2 b, float r, float endR) {
  vec2 ab = b - a;
  float along = dot(q-a, ab) / dot(ab, ab);
  float t = clamp(along, 0.0, 1.0);
  float rad = mix(r, endR, t) * p_build;
  vec2 pos = q - a - ab*t;
  return vec4(length(pos) - rad, dot(pos, normalize(vec2(-ab.y,ab.x))) / rad, along, rad);
}
vec4 closerLink(vec4 a, vec4 b) { return a.x < b.x ? a : b; }
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float side = uv.x < 0.0 ? -1.0 : 1.0;
  vec2 shoulder = vec2(0.206, 0.396);
  vec2 elbow = vec2(0.343, 0.152 + 0.045 * side);
  vec2 wrist = elbow + 0.26 * vec2(cos(p_bend * side), sin(p_bend * side));
  vec2 hip = vec2(0.094,-0.124);
  vec2 knee = vec2(0.145,-0.455);
  vec2 ankle = vec2(p_stance,-0.793);
  vec4 body = linkAt(q,vec2(0.0,0.322),vec2(0.0,0.043),0.199,0.104);
  body = closerLink(body,linkAt(q,vec2(0.0,0.492),vec2(0.0,0.596),0.062,0.055));
  body = closerLink(body,linkAt(q,vec2(0.0,-0.037),vec2(0.0,-0.108),0.135,0.149));
  body = closerLink(body,linkAt(q,shoulder,elbow,0.078,0.048));
  body = closerLink(body,linkAt(q,elbow,wrist,0.062,0.038));
  body = closerLink(body,linkAt(q,wrist,wrist+(wrist-elbow)*0.23,0.054,0.047));
  body = closerLink(body,linkAt(q,hip,knee,0.096,0.057));
  body = closerLink(body,linkAt(q,knee,ankle,0.073,0.042));
  body = closerLink(body,linkAt(q,ankle,ankle+vec2(0.083,-0.048),0.061,0.049));
  vec4 head = linkAt(q,vec2(0.0,0.721),vec2(0.0,0.654),0.147,0.12);
  body = closerLink(body,head);
  float d = body.x;
  float pins = min(min(length(q-shoulder),length(q-elbow)),min(length(q-wrist),length(q-knee)));
  float joint = pins - 0.046*p_build;
  float front = p_level - q.y;
  if (p_skin < 0.5) {
    float across = abs(body.y);
    float meridian = abs(across-0.39)*body.w;
    float rings = abs(fract((q.y + 0.035*(1.0-across*across))*p_rows + 0.5)-0.5)/p_rows;
    float edging = stroke(d,p_gauge*1.65);
    float lattice = stroke(min(meridian,rings),p_gauge)*fillw(d,0.05);
    float rivets = fillw(joint,0.05);
    vec3 col = mix(c1,c0,edging);
    col = mix(col,mix(c2,c1,fillw(joint+0.021,0.02)),rivets);
    return vec4(col,max(max(lattice,edging),rivets));
  }
  float curvature = clamp(-d/body.w,0.0,1.0);
  float shade = clamp(0.16 + 0.81*curvature - 0.29*uv.x - 0.27*body.y*side,0.0,1.0);
  float gloss = smoothstep(0.51,0.75,shade);
  vec3 enamel = mix(c1,c0,0.12+0.81*shade);
  enamel = mix(enamel,c2,0.35*gloss+0.44*(1.0-smoothstep(0.0,0.2,curvature)));
  float visor = length(vec2(max(0.0,q.x-0.073),q.y-0.718)) - 0.043;
  float slit = length(vec2(max(0.0,q.x-0.054),q.y-0.719)) - 0.013;
  float crest = q.x+abs(q.y-0.345)*0.82-0.074;
  float belt = abs(q.y+0.008)-0.021;
  float plating = min(min(visor,crest),min(joint,belt));
  enamel = mix(enamel,c1,fillw(plating,0.06));
  enamel = mix(enamel,c2,fillw(min(visor,min(crest+0.027,joint+0.019)),0.022));
  enamel = mix(enamel,c1,fillw(slit,0.016));
  enamel = mix(enamel,c2,1.0-smoothstep(0.0,0.047,abs(front)));
  return vec4(inked(enamel,d*2.9),fillw(max(d,-front),0.06));
}`,
});

export const puppetBeam = defineShape({
  name: 'puppet-beam',
  about: 'Tapered scan filament with a pair of hollow diamond cursors.',
  params: { weight: 0.014 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.0,0.16);
  float line = max(q.y - max(0.56*PIXEL*0.16,p_weight*(1.0-0.45*q.x)), q.x-0.812);
  float arrow = abs(abs(q.x-0.867)+q.y-0.06)-p_weight;
  float dist = min(line,arrow);
  float haze = halo(max(dist,0.0),0.066)*EDGE;
  return vec4(mix(c1,mix(c0,c2,fillw(line,0.03)),fillw(dist,0.025)),max(fillw(dist,0.025),0.48*haze));
}`,
});

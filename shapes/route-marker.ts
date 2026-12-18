import { defineShape } from '../core/index.ts';

// Local origin is the contact point on the route, not the middle of the pin.
export const routeMarker = defineShape({
  name: 'route-marker',
  about: 'A pointed map marker with a punched eye, or a glass jar with a rolled lip and a liquid meniscus.',
  params: { vessel: 0, charge: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0, 0.76);
    if (p_vessel > 0.5) {
      vec2 box = abs(q - vec2(0.0,0.57)) - vec2(0.42,0.40);
      float body = length(max(box,0.0)) + min(max(box.x,box.y),0.0) - 0.17;
      vec2 neck = abs(q - vec2(0.0,1.16)) - vec2(0.39,0.15);
      vec2 lip = abs(q - vec2(0.0,1.36)) - vec2(0.48,0.055);
      float rim = length(max(lip,0.0)) + min(max(lip.x,lip.y),0.0) - 0.055;
      float d = min(rim,min(body,max(neck.x,neck.y)));
      float level = q.y - 0.66 - 0.13*p_charge - 0.045*cos(5.0*q.x);
      vec3 glass = mix(c1,c0,fillw(level,0.4));
      glass = mix(glass,c2,stroke(level,0.085));
      glass = mix(glass,c2,fillw(max(abs(q.x+0.39)-0.043,abs(q.y-0.74)-0.26),0.1));
      glass = mix(glass,c0,fillw(rim,0.18));
      return vec4(inked(mix(glass,c2,stroke(d+0.065,0.075)),d),fillw(d,0.5));
    }
    // Tangents from the point to a round crown meet it at y = 0.64.
    vec2 eye = q - vec2(0.0,1.0);
    float outer = q.y < 0.64 ? max(-q.y,0.8*abs(q.x)-0.6*q.y) : length(eye)-0.6;
    float inner = length(eye)-0.265;
    float d = max(outer,-inner);
    vec3 enamel = mix(c1,c0,fillw(0.78-q.y+0.48*q.x,0.35));
    enamel = mix(enamel,c2,stroke(inner-0.054,0.095));
    enamel = mix(enamel,c2,fillw(max(abs(outer+0.11)-0.035,eye.x-0.32*eye.y+0.24),0.12));
    return vec4(inked(enamel,d),fillw(d,0.45));
  }`,
});

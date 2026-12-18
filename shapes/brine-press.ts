import { defineShape } from '../core/index.ts';

// Project the barrel onto an inclined axis. The front lip is an ellipse;
// the axial flutes travel with the shaft, but its reflection stays put.
export const pressDrums = defineShape({
  name: 'brine-press-drums',
  about: 'Opposed fluted drums with recessed end plates and turning bolt circles.',
  params: { gap: 0.03, turn: 0, radius: 0.34, depth: 0.49 },
  glsl: `vec4 shape(vec2 uv) {
    vec3 col = c0;
    float edge = 3.0;
    for (int i = 0; i < 2; i++) {
      float side = float(i) * 2.0 - 1.0;
      vec2 q = uv - vec2(side * (p_radius + p_gap), 0.025);
      q.x -= 0.23 * q.y;
      float x = q.x / p_radius;
      vec2 cap = vec2(x, q.y / (p_radius * 0.72));
      float r = length(cap);
      float barrel = length(vec2(x, (q.y - clamp(q.y,0.0,p_depth))/(p_radius*0.72)));
      float d = (barrel - 1.0) * p_radius;
      edge = min(edge, d);
      if (d < 0.035) {
        float normal = sqrt(max(0.0, 1.0 - x*x));
        float z = (q.y - normal * p_radius * 0.72) / p_depth;
        float phase = asin(clamp(x,-1.0,1.0)) + side * p_turn;
        float groove = smoothstep(0.70,0.92,cos(phase * 16.0));
        float gleam = exp(-24.0*(x+0.38)*(x+0.38));
        vec3 steel = mix(c1*0.26, c0, 0.76 * normal);
        steel = mix(steel, c2, 0.78 * gleam + 0.16 * smoothstep(0.74,0.91,x));
        steel *= 1.0 - 0.58 * groove;
        float band = min(abs(z-0.085),abs(z-0.9));
        steel = mix(steel, mix(c1,c2,normal)*0.86, fillw(band-0.048,0.1));
        steel *= 1.0-0.58*smoothstep(0.92,1.0,z);
        vec3 face = mix(c1*0.34, c0, 0.48 + 0.33 * cap.y);
        face = mix(face, c2, 0.85*fillw(abs(r-0.9)-0.039,0.12));
        face = mix(face, c1*0.3, fillw(r-0.79,0.17));
        float a = atan(cap.y,cap.x+0.00001) - side*p_turn;
        float arc = mod(a + 0.392699,0.785398) - 0.392699;
        float bolt = length(vec2(r*cos(arc)-0.612, r*sin(arc)));
        face = mix(face, c2, fillw(bolt-0.077,0.09));
        face = mix(face, c0, fillw(r-0.39,0.14));
        face = mix(face, c2, fillw(r-0.29,0.14));
        face = mix(face, c1*0.38, fillw(r-0.19,0.1));
        face = mix(face, c0, fillw(max(abs(sin(a))*r-0.043,r-0.18),0.07));
        col = mix(steel,face,fillw(r-1.0,0.17));
      }
    }
    return vec4(inked(col,edge),fillw(edge,0.15));
  }`,
});

export const brineFan = defineShape({
  name: 'brine-press-fan',
  about: 'A glossy bead at the nip opens into a dark, split fan of expressed liquid.',
  params: { jet: 0.65, width: 0.24, wave: 0, tone: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float h = 0.11 - uv.y;
    float s = clamp(h / max(p_jet,0.001),0.0,1.0);
    float x = uv.x - 0.021*cos(14.0*h-p_wave)*s;
    float bead = length(vec2(uv.x-0.024, (uv.y-0.107)*0.65)) - 0.078;
    float dist = bead;
    float lightLine = abs(bead+0.019);
    float ribbon = 0.0;
    for (int i=0; i<3; i++) {
      float lane = float(i)-1.0;
      float bend = lane * p_width * pow(s,1.52) + 0.021*s*sin(18.0*h-p_wave+lane*2.3);
      float radius = p_width*(0.28-0.1*abs(lane))*(1.0+0.17*sin(25.0*h-p_wave+lane));
      float endY = p_jet * (1.0 - abs(lane) * (0.1+0.08*sin(p_wave+lane)));
      float dx = x-bend;
      float strip = length(vec2(dx, h-clamp(h,0.0,endY))) - radius;
      dist = min(dist,strip);
      lightLine = min(lightLine,abs(dx+radius*0.56)+max(h-endY,0.0));
      ribbon = max(ribbon,fillw(strip+radius*0.5,0.08));
    }
    float ripple = 0.5+0.5*sin(31.0*h-p_wave+uv.x*17.0);
    vec3 liquid = mix(c0,c1,0.32*ribbon+0.2*ripple)*p_tone;
    liquid = mix(liquid,c1,0.83*fillw(abs(dist+0.014)-0.011,0.022));
    liquid = mix(liquid,c2,fillw(lightLine-0.012,0.02)*smoothstep(0.24,0.69,ripple));
    return vec4(inked(liquid,dist*4.0),fillw(dist,0.035));
  }`,
});

export const brinePool = defineShape({
  name: 'brine-press-pool',
  about: 'Shallow scalloped catch pool with staggered ripples around the impact.',
  params: { wave: 0, breadth: 0.57, tone: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv-vec2(0.0,-0.56)) * vec2(1.0,3.8);
    float a = atan(q.y,q.x+0.00001);
    float r = length(q);
    float rim = r - p_breadth * (0.92+0.048*sin(7.0*a+p_wave*0.25)+0.03*sin(11.0*a));
    float ripple = cos(32.0*r-p_wave);
    vec3 col = mix(c0*p_tone,c1,0.45*smoothstep(0.54,0.98,ripple));
    col = mix(col,c1,fillw(abs(rim+0.029)-0.016,0.055));
    col = mix(col,c2,fillw(abs(rim+0.068)-0.012,0.04)*smoothstep(0.18,0.71,sin(4.0*a)));
    return vec4(inked(col,rim*1.6),fillw(rim,0.08));
  }`,
});

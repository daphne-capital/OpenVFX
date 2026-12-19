import { defineShape } from '../core/define.ts';

/** A flight feather, quill at the left and tip at the right. The signed bow mirrors its two vanes. */
export const partingPlume = defineShape({
  name: 'parting-plume',
  about: 'A bowed flight feather with a pale rachis, swept splits and a dipped tip.',
  params: { bow: 0.18, side: 1, cap: 0.2, salt: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.28;
  float along = (q.x + 0.96) / 1.92;
  float t = clamp(along, 0.0, 1.0);
  float y = q.y * p_side - p_bow * (4.0*t*(1.0-t));
  float v = clamp((t-0.105)/0.895, 0.0, 1.0);
  float span = pow(max(0.0, 4.0*v*(1.0-v)), 0.63) * (0.58 + 0.18*v);
  float w = span * (0.86 + 0.14*smoothstep(-0.06, 0.06, y));
  // Cuts slope out towards the tip, with different spacing on opposite sides of the quill.
  float barb = v - abs(y)*(0.24-0.08*v) + 0.04*p_salt + 0.055*step(0.0,y);
  float a = abs(barb-0.25), b = abs(barb-0.51), c = abs(barb-0.68);
  float split = max(0.0, max(max(0.31-15.0*a, 0.46-19.0*b), 0.23-14.0*c));
  float vane = max(abs(y)-w*(1.0-split), max(0.105-along,along-0.996)*3.0);
  float shaft = max(abs(y)-(0.076-0.056*t), abs(q.x+0.08)-0.88);
  float d = min(vane, shaft);
  float ridge = 0.5+0.5*cos(88.0*barb);
  vec3 face = mix(c1, c0, 0.18+0.68*smoothstep(-0.02,0.04,y)+0.09*ridge);
  float dip = v - 0.11*abs(y);
  face = mix(face, c1, 0.72*smoothstep(0.93-p_cap,0.955-p_cap,dip));
  face = mix(face, c2, smoothstep(0.99-p_cap,1.01-p_cap,dip));
  face = mix(face, c2, 0.8*fillw(shaft,0.19));
  return vec4(inked(face, d*1.65), fillw(d,0.42));
}`,
});

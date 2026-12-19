import { defineShape } from '../core/define.ts';

// The sleeve is drawn in stem space. The same curved line that extinguishes
// the liquid reflection uncovers the overlapping plates beneath it.
export const reedGlaze = defineShape({
  name: 'reed-glaze',
  about: 'A wet, round-ended dip coat that sets into ridged armour from the collar down.',
  params: { front: 0, ribs: 5, phase: 0, bevel: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float h = 0.5 - 0.5 * uv.y;
    float across = abs(x);
    float curve = h + 0.072 * x * x;
    float seam = curve - p_front + 0.014 * sin(7.0*x + p_phase);
    float setCoat = 1.0 - smoothstep(-0.035, 0.025, seam);
    float band = (h + 0.077*across + 0.015*x) * p_ribs;
    float ridge = fract(band);
    float lip = smoothstep(0.16, 0.85, ridge) * (1.0 - smoothstep(0.85, 1.0, ridge));
    float wet = 0.04 * sin(16.0*h - 5.0*U + p_phase) + 0.09 * smoothstep(0.55,0.83,h);
    float radius = 0.64 + 0.1*sin(3.14*h) + mix(wet, p_bevel*lip, setCoat);
    float side = across - radius;
    float rim = 0.074 - h - 0.042*x*x + 0.012*sin(x*5.0 + p_phase);
    float base = length(vec2(x, max(0.0,h-0.78)*4.8)) - radius;
    float d = max(max(side, base), rim*4.8);
    float shine = smoothstep(0.0,0.15,abs(x+0.31+0.058*sin(9.0*h-6.0*U)));
    vec3 liquid = mix(c1,c0,0.32+0.68*smoothstep(0.12,0.68,across));
    liquid = mix(liquid,c2,0.84*(1.0-shine));
    float plane = 0.12 + 0.56*step(-0.51,x) - 0.43*step(0.17,x) + 0.43*step(0.55,x);
    vec3 shell = mix(c1,c0,plane*(0.6+0.4*ridge));
    shell = mix(shell,c2,0.68*smoothstep(0.73,0.89,ridge)*(1.0-smoothstep(0.89,1.0,ridge)));
    vec3 paint = mix(liquid, shell, setCoat);
    paint = mix(paint,c2,1.0-smoothstep(0.008,0.058,abs(seam)));
    return vec4(inked(paint,d),fillw(d,0.32));
  }`,
});

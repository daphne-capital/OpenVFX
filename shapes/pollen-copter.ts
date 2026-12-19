import { defineShape } from '../core/define.ts';

/** Oblique view of a pollination drone, with opposite pairs of counter-rotating fans. */
export const pollenCopter = defineShape({
  name: 'pollen-copter',
  about: 'Four ducted propellers on crossed booms, a split cowling and a forward optical port.',
  params: { rotor: 0.29, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y * 1.45);
    vec2 corner = abs(q);
    vec2 hub = vec2(0.535, 0.465);
    vec2 fan = corner - hub;
    float r = length(fan);
    float blade = abs(dot(fan, vec2(cos(p_phase), sin(p_phase)))) - 0.058;
    float duct = abs(r - p_rotor) - max(0.067, 0.56 * PIXEL);
    float motor = r - 0.107;
    float arm = length(corner - hub * clamp(dot(corner, hub) / dot(hub, hub), 0.0, 1.0)) - 0.097;
    float frame = min(arm, min(duct, min(motor, max(blade, r - p_rotor + 0.038))));
    vec3 paint = mix(c1, c0, fillw(duct, 0.1));
    paint = mix(paint, c2, fillw(min(motor, max(blade, r - p_rotor + 0.055)), 0.09));
    vec2 b = vec2(q.x - 0.015, q.y);
    float shell = max(max(abs(b.x) - 0.385, abs(b.y) - 0.25), abs(b.x) + abs(b.y) - 0.50);
    vec3 hull = mix(c1, c0, fillw(abs(b.y - 0.032) - 0.16, 0.18));
    hull = mix(hull, c2, fillw(abs(b.x + 0.17) - 0.047, 0.09));
    float visor = length((b - vec2(0.235, 0.0)) * vec2(1.15, 0.83)) - 0.145;
    hull = mix(hull, c1, fillw(visor, 0.14));
    hull = mix(hull, c2, fillw(visor + 0.072, 0.07));
    paint = mix(paint, hull, fillw(shell, 0.28));
    float d = min(frame, shell);
    return vec4(inked(paint, d * 2.15), fillw(d, 0.13));
  }`,
});

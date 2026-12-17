import { defineShape } from '../core/define.ts';

/** The forewings and broader hindwings beat out of phase about a common thorax. */
export const pondDragonfly = defineShape({
  name: 'pond-dragonfly',
  about: 'Four swept wings with dark tips, twin eyes and a long banded abdomen.',
  params: { front: 1, back: 1, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float f = x / p_front;
  float b = x / p_back;
  float fy = y - 0.115 - f * (0.47 - 0.16 * p_front);
  float by = y - 0.045 + b * (0.38 - 0.13 * p_back);
  float fw = 0.111 * p_breadth;
  float bw = 0.133 * p_breadth;
  float fore = (length(vec2((f - 0.48) / 0.46, fy / fw)) - 1.0) * fw;
  float hind = (length(vec2((b - 0.43) / 0.41, by / bw)) - 1.0) * bw;
  float wing = min(fore, hind);
  float tip = fore < hind ? f : b;
  float rib = fore < hind ? fy : by;
  vec3 film = mix(fore < hind ? c0 : c2, c1, smoothstep(0.17, 0.88, tip));
  film = mix(film, c2, 0.91 * smoothstep(0.71, 0.77, tip));
  film = mix(film, c1, 0.7 * (1.0 - smoothstep(0.008, 0.029, abs(rib - 0.04))));
  float tail = max(x - max(0.068 + y * 0.016, PIXEL * 0.53), abs(y + 0.445) - 0.475);
  float thorax = length(vec2(x, (y - 0.06) * 0.66)) - 0.104;
  float eyes = length(vec2(x - 0.066, y - 0.254)) - 0.081;
  float body = min(min(tail, thorax), eyes);
  float bands = smoothstep(0.69, 0.87, cos(45.0 * y));
  vec3 shell = mix(c2, c0, y < -0.10 ? bands * 0.77 : 0.28);
  shell = mix(shell, c1, 1.0 - smoothstep(0.016, 0.042, length(vec2(x - 0.074, y - 0.28))));
  vec3 col = mix(inked(film, wing * 1.9), inked(shell, body * 2.5), fillw(body, 0.09));
  return vec4(col, fillw(min(wing, body), 0.14));
}`,
});

export const daybreakSun = defineShape({
  name: 'daybreak-sun',
  about: 'A disc rising through two thin strips of mist above a level waterline.',
  params: { elevation: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 skyPos = uv * 1.28;
  float disc = length(skyPos - vec2(0.0, p_elevation)) - 0.74;
  float mist = min(abs(skyPos.y - 0.10) - 0.027, abs(skyPos.y - 0.218) - 0.016);
  float d = max(max(disc, -skyPos.y), -mist);
  vec3 sky = mix(c0, c1, smoothstep(0.04, 0.76, skyPos.y));
  float haze = EDGE * 0.36 * halo(max(0.0, disc), 0.24) * smoothstep(0.0, 0.1, skyPos.y);
  return vec4(inked(sky, d * 2.0), max(fillw(d, 0.15), haze));
}`,
});

// Whether what an effect draws depends on its seed. A game plays the same effect many times, and with nothing drawn
// from `fx.rand` every play is the same picture. Twelve integer seeds must give twelve different frames at one
// instant: the rule core/player.test.ts holds every effect of the library to, checked here with the same plays, so
// that an effect meets it at the gate and not after it has landed.
import { createVfx } from '../../core/index.ts';
import { THEMES } from '../../themes/index.ts';

/** How many seeds are played. */
export const SEEDS = 12;

const cyclic = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

/** The standard run: a cyclic effect is stopped at twice its period (at least 1.2 s) and then released. */
function total(def) {
  if (!cyclic(def)) return def.duration;
  return Math.max(def.duration * 2, 1.2) + (def.release ?? 0.3);
}

/** Every number a renderer would read from a frame, as bytes, so that two frames can be compared exactly. */
export function frameBytes(f) {
  const parts = [
    Buffer.from(f.marks.buffer, f.marks.byteOffset, f.markCount * 80),
    Buffer.from(f.verts.buffer, f.verts.byteOffset, f.vertCount * 48),
  ];
  for (const item of f.items) {
    if (item.kind === 'shape') {
      parts.push(Buffer.from(`s${item.def.name}${item.screen}${item.add}`));
      parts.push(Buffer.from(Float64Array.from([...item.pos, ...item.u, ...item.v, ...item.t, item.aspect, ...(item.anchor ?? [])]).buffer));
      parts.push(Buffer.from(item.p.buffer.slice(0)), Buffer.from(item.c.buffer.slice(0)));
    } else if (item.kind === 'text') {
      parts.push(Buffer.from(`t${item.text}`), Buffer.from(Float64Array.from([...item.pos, ...item.u, ...item.v, ...item.rgba]).buffer));
    } else if (item.kind === 'mesh') {
      parts.push(Buffer.from(`${item.geometry}:${item.colors}:${item.alpha}:${item.add}:${item.erode}:${item.rim}:${item.age}:${item.seed}`), Buffer.from(item.instances.buffer));
    } else if (item.kind === 'field') {
      parts.push(Buffer.from(`f${item.count}`), Buffer.from(item.data.buffer, item.data.byteOffset, item.data.byteLength));
    } else parts.push(Buffer.from(`${item.kind}${item.first}+${item.count}`));
  }
  for (const l of f.lights) parts.push(Buffer.from(Float64Array.from([l.x, l.y, l.z, l.r, l.g, l.b, l.intensity, l.radius]).buffer));
  return Buffer.concat(parts);
}

/**
 * The most different frames that SEEDS seeds give at any one instant: SEEDS when the seed reaches the drawing.
 * The usual sample is 0.3 of the run. An effect may randomise only a short burst, so when that sample misses it,
 * every frame of the first cycle is tried; the frames must still differ at the same instant.
 */
export function seedCount(def) {
  const theme = THEMES.find((t) => t.id === 'neon') ?? THEMES[0];
  const distinct = (t) => {
    const seen = new Set();
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const vfx = createVfx({ theme, element: null, effects: [def], unit: 1, lights: true, on: { sound() {}, soundStop() {}, feel() {}, signal() {}, warn() {} } });
      vfx.play(def, { seed });
      vfx.setTime(t);
      seen.add(frameBytes(vfx.frame()).toString('base64'));
    }
    return seen.size;
  };
  let count = distinct(total(def) * 0.3);
  for (let i = 1; count < SEEDS && i < def.duration * 60; i += 1) count = Math.max(count, distinct(i / 60));
  return count;
}

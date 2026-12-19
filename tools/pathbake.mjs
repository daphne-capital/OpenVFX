// Offline trajectories in effect units, y up. No browser or physics engine required.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FIELD_PATH_NAMES } from '../core/field-paths.ts';
import { hash, Rng } from '../core/rng.ts';

const samples = 96, particles = 512, takes = 3;
const recipes = {
  debris: { duration: 1.8, gravity: 9, drag: 0.7, bounce: 0.51, obstacles: [[0.54, 0, 0, 0.34], [-0.45, 0, 0.38, 0.29]] },
  sparks: { duration: 1.4, gravity: 12, drag: 1.4, bounce: 0.68, obstacles: [[0.47, 0, 0.25, 0.23]] },
  vortex: { duration: 2.4, gravity: 0, drag: 0.24, bounce: 0, swirl: 5 },
  fountain: { duration: 1.6, gravity: 10, drag: 0.35, bounce: 0.26, obstacles: [[0.38, 0, 0, 0.25]] },
};

function encode(x) {
  const n = Math.round(x * 192) + 512;
  if (!(n >= 0 && n < 1024)) throw new RangeError(`Outside texture range: ${x}`);
  return n;
}

export function bakePath(name) {
  if (!FIELD_PATH_NAMES.includes(name)) throw new Error('Unknown path');
  const recipe = recipes[name], { duration, gravity, drag, bounce, obstacles = [], swirl } = recipe;
  const bytes = Buffer.alloc(samples * particles * takes * 4);
  const steps = 4, dt = duration / ((samples - 1) * steps), damping = 1 / (1 + drag * dt);
  for (let row = 0; row < particles * takes; row++) {
    const rng = new Rng(hash(863, FIELD_PATH_NAMES.indexOf(name), row));
    const angle = rng.range(0, 2 * Math.PI), c = Math.cos(angle), s = Math.sin(angle);
    const radius = swirl ? rng.range(0.1, 0.84) : 0;
    const speed = name === 'fountain' ? rng.range(0.12, 1.18) : name === 'sparks' ? rng.range(0.6, 3.5) : rng.range(0.38, 2.05);
    let x = c * radius, y = name === 'sparks' ? rng.range(0.65, 1.25) : 0, z = s * radius;
    let vx = c * speed, vz = s * speed, vy = rng.range(1.7, 5.7);
    if (swirl) { vx = -z * swirl; vz = x * swirl; vy = rng.range(0.48, 1.28); }
    if (name === 'fountain') vy = rng.range(4.2, 6.65);
    if (name === 'sparks') vy = -rng.range(1, 4);
    const restitution = bounce * rng.range(0.8, 1.08);
    for (let t = 0; t < samples; t++) {
      const offset = 4 * (row * samples + t), a = encode(x), b = encode(y), d = encode(z);
      bytes[offset] = a; bytes[offset + 1] = b; bytes[offset + 2] = d;
      bytes[offset + 3] = (a >> 8) | ((b >> 8) << 2) | ((d >> 8) << 4);
      for (let k = 0; k < steps; k++) {
        if (swirl) {
          // Tangential entrainment around the vertical axis and a centripetal acceleration.
          const turn = swirl * (1 - 0.12 * y);
          vx += (-x * turn * turn - 4 * (vx + z * turn)) * dt;
          vz += (-z * turn * turn - 4 * (vz - x * turn)) * dt;
        }
        vx *= damping; vy = (vy - gravity * dt) * damping; vz *= damping;
        x += vx * dt; y += vy * dt; z += vz * dt;
        for (const [cx, cy, cz, r] of obstacles) {
          const dx = x - cx, dy = y - cy, dz = z - cz, rr = dx * dx + dy * dy + dz * dz;
          if (rr >= r * r || !rr) continue;
          const push = r / Math.sqrt(rr) - 1;
          x += dx * push; y += dy * push; z += dz * push;
          const impulse = (1 + restitution) * Math.min(0, dx * vx + dy * vy + dz * vz) / rr;
          vx -= impulse * dx; vy -= impulse * dy; vz -= impulse * dz;
        }
        if (y < 0) {
          y = 0; vy = vy < -0.14 ? -vy * restitution : 0;
          vx *= 0.8; vz *= 0.8;
        }
      }
    }
  }
  const meta = { format: 'openvfx-path-rgb10-v1', name, samples, particles, takes, duration };
  return { bin: bytes, json: Buffer.from(`${JSON.stringify(meta, null, 2)}\n`) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, flag, dir, extra] = process.argv.slice(2);
  if (!['--ship', '--verify'].includes(mode) || (flag && (flag !== '--out' || !dir || extra))) {
    console.error('node tools/pathbake.mjs --ship|--verify [--out paths]'); process.exitCode = 2;
  } else {
    const out = dir ?? 'paths';
    if (mode === '--ship') mkdirSync(out, { recursive: true });
    let total = 0;
    for (const name of FIELD_PATH_NAMES) for (const [ext, data] of Object.entries(bakePath(name))) {
      const file = join(out, `${name}.${ext}`);
      if (mode === '--ship') writeFileSync(file, data);
      else if (!readFileSync(file).equals(data)) throw new Error(`${file} differs from the bake`);
      total += data.length;
      console.log(`${file} ${data.length}`);
    }
    console.log(`${mode === '--verify' ? 'Verified' : 'Wrote'} ${FIELD_PATH_NAMES.length} pairs, ${total} bytes`);
  }
}

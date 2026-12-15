// Seeded random numbers: every effect's variety comes from here, so the streams must be repeatable, spread evenly
// and independent of each other. Thresholds are loose enough for a fixed seed set and tight enough to catch a
// broken mixer (a stuck bit, a short cycle, neighbouring seeds that track each other).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { hash, hash01, noise1, Rng } from './rng.ts';

const TAU = Math.PI * 2;

function draws(seed: number, n: number): number[] {
  const r = new Rng(seed);
  return Array.from({ length: n }, () => r.next());
}

/** Pearson correlation of two equal-length lists. */
function correlation(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i += 1) {
    ma += a[i] ?? 0;
    mb += b[i] ?? 0;
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i += 1) {
    const x = (a[i] ?? 0) - ma;
    const y = (b[i] ?? 0) - mb;
    sab += x * y;
    saa += x * x;
    sbb += y * y;
  }
  return sab / Math.sqrt(saa * sbb);
}

/** Chi-square statistic of values in [0, 1) over `bins` equal bins. */
function chiSquare(values: readonly number[], bins: number): number {
  const counts = new Array<number>(bins).fill(0);
  for (const v of values) {
    const b = Math.min(bins - 1, Math.floor(v * bins));
    counts[b] = (counts[b] ?? 0) + 1;
  }
  const expected = values.length / bins;
  return counts.reduce((sum, c) => sum + ((c - expected) ** 2) / expected, 0);
}

// With 19 degrees of freedom, 43.8 is the 0.1% tail: a fair generator lands under it almost always, and the seeds
// here are fixed, so a pass is a pass every run.
const CHI_LIMIT_19 = 43.8;

describe('hash', () => {
  test('is a pure unsigned 32-bit integer function of its arguments', () => {
    for (let a = -50; a < 50; a += 1) {
      const h = hash(a, 3, 5, 7);
      assert.equal(h, hash(a, 3, 5, 7));
      assert.ok(Number.isInteger(h) && h >= 0 && h < 2 ** 32, `hash(${a}) = ${h}`);
    }
  });

  test('every argument changes the result', () => {
    const base = hash(11, 22, 33, 44);
    assert.notEqual(hash(12, 22, 33, 44), base);
    assert.notEqual(hash(11, 23, 33, 44), base);
    assert.notEqual(hash(11, 22, 34, 44), base);
    assert.notEqual(hash(11, 22, 33, 45), base);
  });

  test('flipping one input bit flips about half of the output bits (avalanche)', () => {
    let flipped = 0;
    let trials = 0;
    for (let a = 1; a < 400; a += 1) {
      for (let bit = 0; bit < 31; bit += 3) {
        const x = hash(a, 9) ^ hash(a ^ (1 << bit), 9);
        let n = 0;
        for (let v = x >>> 0; v !== 0; v >>>= 1) n += v & 1;
        flipped += n;
        trials += 1;
      }
    }
    const share = flipped / (trials * 32);
    assert.ok(share > 0.45 && share < 0.55, `average share of flipped bits ${share.toFixed(3)}`);
  });

  test('hash01 stays in [0, 1) and is spread evenly', () => {
    const values: number[] = [];
    for (let i = 0; i < 20000; i += 1) {
      const v = hash01(7, i);
      assert.ok(v >= 0 && v < 1);
      values.push(v);
    }
    const chi = chiSquare(values, 20);
    assert.ok(chi < CHI_LIMIT_19, `chi-square ${chi.toFixed(1)}`);
  });

  test('consecutive particle indices give uncorrelated numbers', () => {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < 5000; i += 1) {
      a.push(hash01(1, 3, i, 7919));
      b.push(hash01(1, 3, i + 1, 7919));
    }
    const r = correlation(a, b);
    assert.ok(Math.abs(r) < 0.05, `correlation ${r.toFixed(4)}`);
  });
});

describe('Rng', () => {
  test('the same seed gives the same stream, and reset() starts it again', () => {
    for (let seed = -20; seed < 200; seed += 7) {
      const a = draws(seed, 64);
      assert.deepEqual(draws(seed, 64), a);
      const r = new Rng(seed);
      for (let i = 0; i < 10; i += 1) r.next();
      r.reset(seed);
      assert.equal(r.next(), a[0]);
    }
  });

  test('different integer seeds give different streams', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 2000; seed += 1) seen.add(draws(seed, 3).join(','));
    assert.equal(seen.size, 2000);
  });

  test('next() stays in [0, 1); range, int, angle and sign keep their ranges', () => {
    const r = new Rng(42);
    const ints = new Set<number>();
    let minus = 0;
    for (let i = 0; i < 20000; i += 1) {
      const v = r.next();
      assert.ok(v >= 0 && v < 1, `next() = ${v}`);
      const x = r.range(-3, 5);
      assert.ok(x >= -3 && x < 5, `range = ${x}`);
      const k = r.int(7);
      assert.ok(Number.isInteger(k) && k >= 0 && k < 7, `int = ${k}`);
      ints.add(k);
      const a = r.angle();
      assert.ok(a >= 0 && a < TAU, `angle = ${a}`);
      const s = r.sign();
      assert.ok(s === 1 || s === -1);
      if (s < 0) minus += 1;
    }
    assert.equal(ints.size, 7, 'int(7) reaches every value');
    assert.ok(minus > 9500 && minus < 10500, `sign() gave -1 ${minus} times of 20000`);
  });

  test('streams are spread evenly (chi-square over 20 bins, ten seeds)', () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const chi = chiSquare(draws(seed, 20000), 20);
      assert.ok(chi < CHI_LIMIT_19, `seed ${seed}: chi-square ${chi.toFixed(1)}`);
    }
  });

  test('neighbouring seeds do not track each other, and a stream does not track itself one step on', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const a = draws(seed, 5000);
      const b = draws(seed + 1, 5000);
      const r = correlation(a, b);
      assert.ok(Math.abs(r) < 0.05, `seeds ${seed} and ${seed + 1}: correlation ${r.toFixed(4)}`);
      const lag = correlation(a.slice(0, -1), a.slice(1));
      assert.ok(Math.abs(lag) < 0.05, `seed ${seed}: lag-1 correlation ${lag.toFixed(4)}`);
    }
  });

  test('mean and variance match a uniform distribution', () => {
    const v = draws(99, 50000);
    const mean = v.reduce((s, x) => s + x, 0) / v.length;
    const variance = v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length;
    assert.ok(Math.abs(mean - 0.5) < 0.01, `mean ${mean}`);
    assert.ok(Math.abs(variance - 1 / 12) < 0.003, `variance ${variance}`);
  });

  // PlayOptions.seed is a plain number. A host that writes `seed: Math.random()` gets the same picture on every play,
  // because `seed | 0` truncates every value in (-1, 1) to 0. The contract says the picture is a function of the seed.
  test('fractional seeds give different streams', () => {
    assert.notDeepEqual(draws(0.25, 4), draws(0.75, 4));
  });

  test('seeds that differ by 2^32 give different streams', () => {
    assert.notDeepEqual(draws(1, 4), draws(2 ** 32 + 1, 4));
  });

  test('a thousand seeds from Math.random()-like fractions give a thousand streams, in Rng and in hash', () => {
    const streams = new Set<string>();
    const hashes = new Set<number>();
    for (let i = 0; i < 1000; i += 1) {
      const seed = (i * 0.618033988749895) % 1;
      streams.add(draws(seed, 3).join(','));
      hashes.add(hash(seed, 3, 5, 7));
    }
    assert.equal(streams.size, 1000);
    assert.equal(hashes.size, 1000);
  });

  test('a fractional seed\'s stream is spread evenly too', () => {
    const chi = chiSquare(draws(0.123456789, 20000), 20);
    assert.ok(chi < CHI_LIMIT_19, `chi-square ${chi.toFixed(1)}`);
  });

  test('integers that fit in 32 bits keep their old reading: an unsigned value and its signed twin are one stream', () => {
    // hash() returns unsigned values that are fed back in as seeds, so these must read as they always did.
    assert.deepEqual(draws(2 ** 32 - 1, 4), draws(-1, 4));
    assert.equal(hash(2 ** 31 + 5, 1), hash(-(2 ** 31) + 5, 1));
    assert.equal(hash(Number.NaN, 2), hash(0, 2), 'a seed that is not a number reads as 0, as before');
  });
});

describe('noise1', () => {
  test('stays in -1..1, is smooth and repeatable', () => {
    for (let seed = 0; seed < 5; seed += 1) {
      let prev = noise1(0, seed);
      for (let x = 0.001; x < 50; x += 0.001) {
        const v = noise1(x, seed);
        assert.ok(v >= -1 && v <= 1, `noise1(${x}) = ${v}`);
        // The steepest slope of smoothstep between two values in -1..1 is 3, so a step of 0.001 moves at most 0.003.
        assert.ok(Math.abs(v - prev) <= 0.0031, `jump at ${x}: ${prev} -> ${v}`);
        prev = v;
      }
      assert.equal(noise1(12.34, seed), noise1(12.34, seed));
    }
  });

  test('different seeds give different noise', () => {
    let same = 0;
    for (let x = 0.5; x < 100; x += 1) if (noise1(x, 1) === noise1(x, 2)) same += 1;
    assert.equal(same, 0);
  });
});

// Stored gate records, sprite sheets and reviews were made with integer seeds, so every integer seed from 0 to 2^31-1
// must keep the exact stream it had before fractional and very large seeds were told apart. LEGACY holds, for each
// seed of a fixed list, an FNV-1a checksum of what the earlier rng.ts gave: six draws, a draw after reset(), hash()
// with the seed in each argument, hash01 and noise1. The checksums were captured from that code before it changed.
describe('integer seeds keep their streams', () => {
  function legacySeeds(): number[] {
    const seeds: number[] = [];
    for (let s = 0; s < 100; s += 1) seeds.push(s);
    for (let k = 0; k < 20; k += 1) seeds.push(2 ** 31 - 1 - k);
    let x = 12345;
    for (let k = 0; k < 200; k += 1) {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0;
      seeds.push(x >>> 1);
    }
    return seeds;
  }

  function fnv(words: readonly number[]): number {
    let h = 0x811c9dc5;
    for (const w of words) {
      for (let k = 0; k < 4; k += 1) {
        h ^= (w >>> (8 * k)) & 255;
        h = Math.imul(h, 0x01000193);
      }
    }
    return h >>> 0;
  }

  function words(seed: number): number[] {
    const r = new Rng(seed);
    const out: number[] = [];
    for (let i = 0; i < 6; i += 1) out.push(Math.floor(r.next() * 4294967296));
    r.reset(seed);
    out.push(Math.floor(r.next() * 4294967296));
    out.push(hash(seed), hash(seed, 0xb11d), hash(seed, 0x91a7), hash(seed, 3, 5, 7), hash(seed, 2, 9, 0x51));
    out.push(hash(1, seed), hash(1, 2, seed), hash(1, 2, 3, seed));
    out.push(Math.floor(hash01(seed, 4, 7919) * 4294967296));
    out.push(Math.floor((noise1((seed % 1000) + 0.37, 11) + 1) * 1e9));
    return out;
  }

  const LEGACY: readonly string[] = [
  '9ce5c928', 'c892a63a', 'd7d0c144', 'b47e594b', 'e523c466', 'baaa3dbf', 'df7f7ec0', '486dd3a6', '9912d65c', 'e1ce6948',
  '64688448', '414a0016', 'ff6cdf48', '9867878f', '18f1c58e', '6855657f', '9b09b690', '86300a1d', 'dfbf3bd6', '8db10570',
  '54e2fbc5', '9be75c32', '7ae72bfa', '235d14cb', 'dc12494a', '4feba6f0', '265e7922', '7de6dd04', 'd714c874', '6c4960ec',
  '5548cde7', '8db5d05a', '3c604038', 'dd8f1b9f', 'b30ffda1', 'ea84746a', '74f99243', 'bc365e2d', 'ac0ed5e9', '0a647bac',
  '25ed2fdf', '4e62163c', '5d67bfbe', '72c70223', '954166eb', 'abd410d5', 'ff87857c', 'd884218e', '956548a6', '29dd0423',
  '3cdd2fd7', '8c89e9a7', '8af8d2a7', 'f75e05fe', 'a85c369f', '208a6867', '42b724e4', 'a122a062', '000a77d7', '57964439',
  '096253e5', '91468fab', '8e2747b0', '65fa7764', '6733e34b', 'ec49f42b', 'b4d7dd3a', '03fcd269', '5eeed5e6', '6e44d0f2',
  '8bdb7049', '98c9a691', 'ecdda8bd', '748a3254', '1c13d4a0', '845df33f', 'e92e9768', 'dcda5ab9', '0eee1f74', '6be913c8',
  '37463d28', '2050fcde', 'fcc901b5', '7a112a69', 'e9595aff', 'cc4c56c3', 'c381fb5c', '588e1721', 'e881d82f', 'abfe0ad5',
  '9fb02135', 'a947539d', '686ccb25', '4ebaa8d8', '0d9b9e39', 'fb3ceed8', 'b447e3b7', '4512dda7', '6afa0f95', '59194b4d',
  '31b1e3c1', '1c7756c5', '2baa6782', 'fadf24fe', '4fbc6f54', '06d5c909', 'b6949173', '4ee27ea2', 'e5187181', '6dfa579d',
  'c8c9164d', '8efc219e', 'c294ac3f', 'b880dc35', 'e7090607', 'c5b7dc83', '1fc46cfd', '367792d1', '130a13f7', '2472e5aa',
  '63ccf9f4', 'ee267e4a', '59c0b3a2', 'faff7a8f', 'd5a51260', '0e9ff98c', '7b62b8ef', 'e4aff514', '6ffee1de', 'c9c3aea5',
  '9f7740c7', '429d10d5', 'f8ebc2d0', '0ea31ce0', 'b5fca8b4', 'fec54f52', '0d419812', '36dac2ca', '4750dd25', 'ac672af7',
  'b67f2d7d', 'dce28501', '68733231', '240a60ac', '5fddad09', '2edb29b1', 'c000dd9c', 'd329a03f', 'ec56f6e8', '68bd306f',
  '058ba6c3', '4b1e57c4', '36172ace', '7f22a261', '4502d536', '29b9cffa', 'c68d77d8', 'fc61e557', 'dfeaf12f', '63b42cda',
  '77b2e939', '52dd6ffc', '98878125', '462750d3', '615e948c', 'ab2cd550', 'aba5951f', 'f24cf3b3', 'd27e9ca5', '73d11a14',
  'ebe189f5', 'a442bf9f', 'a7f931bb', 'eef4751c', '541f834b', '47d44c0b', 'fc3dd767', '5c5211af', '24c4b3ef', 'ade1607e',
  'bc9eeb3c', '99c900bf', '658a11bd', '787cc463', '214dc73c', '4c2afce1', '7e245e73', '6a1c28a4', '333d3f85', '8c020498',
  'a478fcc4', 'c0b53958', 'e8f1dcd5', 'a3f3f104', 'd85be49e', '32260671', 'de8a7a93', '4345faa6', '4f0cab8b', '8a5308b0',
  '6ba32ff0', '7e2673d9', 'af901790', 'eba3e26e', 'faa5c857', 'bf199d82', '13e9394a', 'a320be21', '885bb7bf', '1fff1ff5',
  '4d63fc53', 'f1a7f561', 'c74e212c', 'b1b3983d', '32313a26', 'a88b9873', '9c596777', '64323727', '574922a4', '7ebee59f',
  '4cdc458f', 'faa1a77c', '0c5dc7b6', '24be9ac5', '0a64ecac', '3ebaabcf', '613b2a39', 'c93552cf', '2e8adc88', '4d68952e',
  '32e6fd7e', 'c6309836', 'b573d77a', '38d21a9e', 'c07b05e5', 'c1e114ba', '8b518a42', '61cdca73', 'b194c7f4', '012eac3c',
  'bb96d24e', 'b984d2fc', 'a22a4fbf', '95f98465', '0b4aee68', '7224b3c3', '5f5c6845', 'fc1ade2b', '9ead3a58', 'd9ca9e07',
  '8cc92df9', '21e14347', 'a2ddb61a', 'bed35293', '6b96c9d6', 'a2dd432c', '1e220f96', 'df6fd81e', 'e7af09aa', '18e7414b',
  '313be72b', 'f09380d8', 'ce5c0d3c', '8054128f', '0c7e5811', '0de5f73e', '1abf8177', 'a9f6e719', '48486efa', 'a9c8b5d9',
  'eae8d3ff', '6b85c672', 'e0af3362', 'bac058cb', 'bc1c8f67', '569337a1', 'fcc2d18e', '38eb4d67', '70ead002', '36b99e7b',
  'e8605aff', '1c840e9b', 'e3cece64', '564edfaf', 'b829262f', '353b2f11', '8bc8e8fd', '1b02f573', 'a26dddd1', '8943b449',
  'b50855aa', '0377fc33', '9e2894f5', 'b465bff4', '9600e54f', 'b7f8a45e', '4e7efe2b', '12d8c93a', '280108d0', '7db1729c',
  '2b9b1dbd', '547937a3', '3b73f176', '5ddca471', '31782668', '897a65cb', '7c99a9ae', '9f075da8', '778f8c45', '3f5dfce2',
  '231b04b2', '96bc9ca0', 'ef4b08a8', 'f80ab236', '2ca5e38d', '048eff7c', '4e3c12e3', '8d309055', 'bcf01d93', '22e8ab5e',
  ];

  test('320 integer seeds from 0 to 2^31-1 give exactly the streams they gave before', () => {
    const seeds = legacySeeds();
    assert.equal(seeds.length, LEGACY.length);
    const changed = seeds.filter((seed, i) => fnv(words(seed)).toString(16).padStart(8, '0') !== LEGACY[i]);
    assert.deepEqual(changed, []);
    // Spelled out for one seed, so a reader can see what is pinned.
    assert.deepEqual(words(1).slice(0, 7), [2693262067, 11749833, 2265367787, 4213581821, 4159151403, 1207330352, 2693262067]);
  });
});

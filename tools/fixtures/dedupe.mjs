import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, fileOfEffect } from '../lib/effects.mjs';
import { linkHash } from '../lib/links.mjs';

// Controlled positives: copies of real builds with a different default, never edits to the originals.
export const examples = [
  ['ambient.air-light-waves', 'waves', 1.45, 2.1],
  ['ambient.anemone-touch', 'fillTime', 0.23, 0.35],
  ['ambient.animated-objects', 'hops', 3, 4],
];
export function example(dir, [keeper, param, from, to] = examples[0]) {
  mkdirSync(dir, { recursive: true });
  const root = mkdtempSync(join(dir, 'pair-'));
  const put = (path, data) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof data === 'string' ? data : JSON.stringify(data));
  };
  const member = `${keeper}-second`;
  const src = readFileSync(join(ROOT, fileOfEffect(keeper)), 'utf8');
  put(fileOfEffect(keeper), src);
  put(fileOfEffect(member), src.replace(`'${keeper}'`, `'${member}'`).replace(`${param}: { default: ${from},`, `${param}: { default: ${to},`));
  put('registry/pages.lock.json', { paths: [`/effects/${member.replace('.', '/')}/`], langs: [], addresses: 1 });
  put(`registry/tags/${member}.json`, { id: member, v: 1, learned: ['drifting shape'], search: { en: { c: ['glinting shape'] }, zh: { e: ['移动形状'] } } });
  for (const [file, e, o] of [['catalog/presets/shape.json', member, { scale: 0.8 }], ['keywords/links/head.json', [keeper, member], [{}, { speed: 1.1 }]]]) {
    put(file, { v: 1, links: [{ k: 'head:shape', e, o, g: 'y', j: 'user', h: linkHash(root, e, o) }] });
  }
  return { root, keeper, member };
}

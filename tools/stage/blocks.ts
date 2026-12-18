// Isolated definitions for the contact sheet, not entries in the catalogue.
import { defineEffect } from '../../core/define.ts';
import { fireBurst, embers } from '../../blocks/fire.ts';
import { smokeLobes, risingPlume, steamWisp } from '../../blocks/smoke.ts';
import { sparkStreaks, shockRing, dustRing, debrisChips, flashLight } from '../../blocks/impact.ts';
import { electricArc, waterCrown, healingRise } from '../../blocks/energy.ts';

export const samples = [
  [fireBurst, 0.31, 1.63, 0.3], [smokeLobes, 0.49, 1.64, 0.37], [risingPlume, 0.81, 1.5, 1.1],
  [sparkStreaks, 0.17, 2.15, 0.24], [embers, 0.38, 1.58, 0.52], [shockRing, 0.19, 1.04, 0],
  [dustRing, 0.32, 1.13, 0], [debrisChips, 0.19, 1.46, 0.43], [flashLight, 0.075, 0.91, 0],
  [electricArc, 0.135, 1.97, 1.62], [waterCrown, 0.25, 1.31, 0.61], [steamWisp, 0.56, 1.36, 1.05],
  [healingRise, 0.64, 1.59, 1.12],
] as const;

export const EFFECTS = samples.map(([block, , extent, center], i) => defineEffect({
  id: `impact.block-${i}`, category: 'impact', title: block.name, timing: 'once', duration: 2, extent,
  center: [0, center], elemental: true, params: {}, events: [], use: 'Preview a single block at its default settings.',
  find: { en: ['block', 'preview', 'sample'], zh: ['预览', '示例'] }, build(fx) { block(fx, 'sample'); },
}));

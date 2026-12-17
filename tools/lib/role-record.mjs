// Source records, not runtime files. A changed effect must not inherit its old part assignments.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PART_ROLES } from '../../core/context.ts';

export const rolesFile = (id) => `registry/roles/${id}.json`;
const map = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const provisional = (by) => Object.keys(by).filter((name) => by[name] === 'undecided');

/** Gate records can outlive a removed part. Only names the live builds actually called are evidence here. */
export const drawnParts = (ev) => Object.keys(ev.parts).filter((name) => ev.parts[name].kind.length);

/** `parts` is the live draw evidence, including reduced and variant builds. Omit it for a cheap read at bundle time. */
export function roleProblems(record, id, file, hash, parts) {
  if (!map(record)) return ['not a JSON record'];
  const errors = [];
  if (record.v !== 1 || record.id !== id) errors.push(`expected v 1 and id ${id}`);
  if (!hash || !map(record.src) || Object.keys(record.src).length !== 1 || record.src[file] !== hash) errors.push(`stale: ${file}`);
  if (!map(record.roles) || !map(record.by)) return [...errors, 'roles and by must be maps'];
  const names = parts && new Set(parts);
  for (const [name, role] of Object.entries(record.roles)) {
    if (names && !names.has(name)) errors.push(`${name} is not a part`);
    if (!PART_ROLES.includes(role)) errors.push(`${name}: invalid role ${role}`);
    if (typeof record.by[name] !== 'string' || !record.by[name].trim()) errors.push(`${name}: missing rule`);
  }
  for (const name of Object.keys(record.by)) if (!Object.hasOwn(record.roles, name)) errors.push(`${name}: rule without a role`);
  const pending = provisional(record.by);
  if (record.undecided !== undefined && (!Array.isArray(record.undecided) || record.undecided.length !== pending.length ||
      pending.some((name) => !record.undecided.includes(name)))) errors.push('undecided must list exactly the provisional parts');
  for (const name of pending) if (record.roles[name] !== 'physical') errors.push(`${name}: undecided must be provisional physical`);
  if (names) for (const name of names) if (!Object.hasOwn(record.roles, name)) errors.push(`${name}: missing role`);
  return errors;
}

/** Missing is allowed. Callers checking records distinguish it from unreadable or stale; neither is published. */
export function readRoles(root, file, { parts, hash } = {}) {
  const id = file.slice('effects/'.length, -3).replace('/', '.');
  const path = join(root, rolesFile(id));
  if (!existsSync(path)) return { problems: [], missing: true };
  let record;
  try { record = JSON.parse(readFileSync(path, 'utf8')); } catch { return { problems: ['cannot read JSON'] }; }
  hash ??= createHash('sha256').update(readFileSync(join(root, file))).digest('hex');
  const problems = roleProblems(record, id, file, hash, parts);
  return problems.length ? { problems } : { roles: record.roles, by: record.by, undecided: provisional(record.by), problems };
}

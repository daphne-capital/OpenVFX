#!/usr/bin/env node
import { main } from './vfx.mjs';

const args = process.argv.slice(2);
try {
  process.exitCode = await main(args);
} catch (error) {
  const known = error?.code === 1 || error?.code === 2;
  const message = known ? error.message : `Failed: ${error instanceof Error ? error.message : String(error)}`;
  console.error(args.includes('--json') ? JSON.stringify({ error: message }) : message);
  process.exitCode = known ? error.code : 1;
}

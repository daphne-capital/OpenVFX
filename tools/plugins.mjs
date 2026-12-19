#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const endpoint = 'https://openvfx.ai/mcp';
const skill = 'skills/openvfx-use/SKILL.md';
const command = process.argv[2];

function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}

function manifest(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')); }
  catch (error) { throw new Error(`${path}: ${error.message}`); }
}

function copy(source, target) {
  if (command === 'sync') {
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  } else {
    requireValue(existsSync(target) && readFileSync(source).equals(readFileSync(target)),
      `${target} differs from ${source}; run node tools/plugins.mjs sync`);
  }
}

function check() {
  for (const client of ['claude', 'codex']) {
    const root = `plugins/${client}`;
    copy(`.agents/${skill}`, `${root}/${skill}`);
    copy('.mcp.json', `${root}/.mcp.json`);
    if (command === 'sync') continue;
    const path = `${root}/.${client}-plugin/plugin.json`;
    const plugin = manifest(path);
    requireValue(plugin.mcpServers === './.mcp.json', `${path}: expected ./.mcp.json`);
    requireValue(client !== 'claude' || plugin.skills === './skills/', `${path}: expected ./skills/`);
    const server = manifest(`${root}/.mcp.json`).mcpServers?.openvfx;
    requireValue(server?.type === 'http' && server.url === endpoint, `${root}/.mcp.json: expected HTTP ${endpoint}`);
  }
  if (command === 'sync') return;
  manifest('.mcp.json');
  manifest('plugins/npm/package.json');
  manifest('.agents/plugins/marketplace.json');
  manifest('.claude-plugin/marketplace.json');
  manifest('plugins/marketplace.json');
  requireValue(readFileSync('plugins/marketplace.json').equals(readFileSync('.claude-plugin/marketplace.json')),
    'Claude marketplace manifests differ');
  const gemini = manifest('gemini-extension.json');
  requireValue(gemini.mcpServers?.openvfx?.url === endpoint, `gemini-extension.json: expected ${endpoint}`);
  requireValue(gemini.contextFileName === 'plugins/gemini/context.md' && existsSync(gemini.contextFileName),
    'gemini-extension.json: missing plugins/gemini/context.md');
  const server = manifest('server.json');
  requireValue(server.remotes?.length === 1 && server.remotes[0]?.type === 'streamable-http' &&
    server.remotes[0].url === endpoint, `server.json: expected Streamable HTTP ${endpoint}`);
  requireValue(typeof server.description === 'string' && [...server.description].length <= 100,
    'server.json: description must be a string of at most 100 characters');
}

try {
  if (command === 'sync' || command === 'check') {
    check();
    console.log(`plugins ${command}: OK`);
  } else {
    console.log('Usage: node tools/plugins.mjs sync | check');
    if (command !== '--help') process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

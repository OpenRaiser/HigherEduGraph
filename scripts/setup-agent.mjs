#!/usr/bin/env node
/**
 * Safe, idempotent MCP & Skills configuration helper for Claude Code / Codex / project .mcp.json.
 * Default mode prints exact configuration without modifying user files unless --write is passed.
 */
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const MCP_ENTRY = path.join(REPO, 'scripts', 'mcp.mjs');
const args = new Set(process.argv.slice(2));

const mcpJsonBlock = {
  mcpServers: {
    'higher-edugraph': {
      command: 'node',
      args: [MCP_ENTRY],
    },
  },
};

const codexTomlBlock = `[mcp_servers.higher_edugraph]
command = "node"
args = ["${MCP_ENTRY.replace(/\\/g, '\\\\')}"]
`;

if (args.size === 0 || args.has('--help') || args.has('-h') || args.has('--print-config')) {
  console.log('# HigherEduGraph MCP Configuration (Zero External Dependencies)\n');
  console.log('## 1. Claude Code / Project `.mcp.json` (JSON):');
  console.log(JSON.stringify(mcpJsonBlock, null, 2));
  console.log('\n## 2. Codex CLI `~/.codex/config.toml` (TOML):');
  console.log(codexTomlBlock);
  console.log('## 3. Apply explicitly (idempotent):');
  console.log('  npm run setup:agent -- --project --write   # write .mcp.json in current directory');
  console.log('  npm run setup:agent -- --claude --write    # install skills into ~/.claude/skills/');
  console.log('  npm run setup:agent -- --codex --write     # install skills into ~/.codex/skills/');
  process.exit(0);
}

const doWrite = args.has('--write');
if (!doWrite) {
  console.log('Dry-run mode (pass --write to actually modify target config/skills).');
}

async function copySkills(destRoot) {
  const srcSkills = path.join(REPO, 'skills');
  for (const name of ['higher-edugraph', 'higher-ed-boundary-audit', 'higher-ed-prereq-planner']) {
    const dst = path.join(destRoot, name);
    console.log(`${doWrite ? 'Installing' : 'Would install'} skill ${name} -> ${dst}`);
    if (doWrite) {
      await mkdir(dst, { recursive: true });
      await cp(path.join(srcSkills, name), dst, { recursive: true });
    }
  }
}

if (args.has('--project') || args.has('--all')) {
  const dst = path.join(process.cwd(), '.mcp.json');
  let existing = {};
  try { existing = JSON.parse(await readFile(dst, 'utf8')); } catch {}
  const merged = {
    ...existing,
    mcpServers: { ...(existing.mcpServers || {}), ...mcpJsonBlock.mcpServers },
  };
  console.log(`${doWrite ? 'Updating' : 'Would update'} ${dst}`);
  if (doWrite) await writeFile(dst, JSON.stringify(merged, null, 2) + '\n', 'utf8');
}

if (args.has('--claude') || args.has('--all')) {
  await copySkills(path.join(os.homedir(), '.claude', 'skills'));
}

if (args.has('--codex') || args.has('--all')) {
  await copySkills(path.join(os.homedir(), '.codex', 'skills'));
}

#!/usr/bin/env node
/**
 * 1-Command Project Workspace Scaffolder for the testing-with-ai QA Agent Kit.
 * Creates an isolated qa-workspace-<project>/ directory from workspace-template/
 * with 3 core files (PROJECT.md, KNOWLEDGE.md, LOG.md), TICKET-TEMPLATE.md,
 * docs/, tickets/, and a ready-to-paste starter prompt for Claude Code, Codex,
 * or Google Antigravity.
 *
 * Uses Node.js 22+ built-in modules only (zero external npm dependencies).
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const KIT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_DIR = path.join(KIT_ROOT, 'workspace-template');
const TEMPLATE_FILES = ['PROJECT.md', 'KNOWLEDGE.md', 'LOG.md', 'TICKET-TEMPLATE.md'];

const TOOL_HINTS = {
  claude: {
    label: 'Claude Code',
    entryFile: 'CLAUDE.md',
    installHint: 'cp -R <kit>/agents/*.md .claude/agents/ && cp -R <kit>/skills/* .claude/skills/',
  },
  codex: {
    label: 'OpenAI Codex',
    entryFile: 'AGENTS.md',
    installHint: 'cp -R <kit>/skills/* ~/.codex/skills/',
  },
  antigravity: {
    label: 'Google Antigravity',
    entryFile: 'GEMINI.md',
    installHint: 'cp -R <kit>/skills/* ~/.gemini/config/skills/',
  },
};

function sanitizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Scaffolds a clean, isolated QA Project Workspace outside the product repo.
 * @param {{ project: string, targetDir: string, tool?: string, ticket?: string, prefix?: string }} opts
 */
export function initWorkspace({ project, targetDir, tool = 'antigravity', ticket = '', prefix = '' }) {
  const errors = [];
  const slug = sanitizeSlug(project);
  if (!slug) {
    errors.push('Missing or invalid --project name (use letters, digits, hyphens).');
  }
  if (!targetDir || !String(targetDir).trim()) {
    errors.push('Missing --dir target directory path.');
  }
  const toolKey = String(tool || 'antigravity').toLowerCase();
  if (!TOOL_HINTS[toolKey]) {
    errors.push(`Unsupported --tool "${tool}". Allowed: claude, codex, antigravity.`);
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const resolvedTarget = path.resolve(targetDir);
  fs.mkdirSync(resolvedTarget, { recursive: true });
  fs.mkdirSync(path.join(resolvedTarget, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(resolvedTarget, 'tickets'), { recursive: true });

  const ticketPrefix = (prefix || slug.slice(0, 3)).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'QA';
  const createdFiles = [];

  for (const name of TEMPLATE_FILES) {
    const src = path.join(TEMPLATE_DIR, name);
    const dest = path.join(resolvedTarget, name);
    if (!fs.existsSync(src)) {
      errors.push(`Template file missing: ${src}`);
      continue;
    }
    let content = fs.readFileSync(src, 'utf8');
    if (name === 'PROJECT.md') {
      content = content
        .replace('- **Project ID:** `minishop` | **Ticket Prefix:** `MS-`', `- **Project ID:** \`${slug}\` | **Ticket Prefix:** \`${ticketPrefix}-\``)
        .replace(/MiniShop/g, project.trim());
    }
    fs.writeFileSync(dest, content, 'utf8');
    createdFiles.push(name);
  }

  let ticketDir = null;
  if (ticket && String(ticket).trim()) {
    const cleanTicket = String(ticket).trim().replace(/[^A-Za-z0-9-_]/g, '');
    ticketDir = path.join(resolvedTarget, 'tickets', cleanTicket);
    fs.mkdirSync(path.join(ticketDir, 'evidence'), { recursive: true });
    fs.mkdirSync(path.join(ticketDir, 'bugs'), { recursive: true });
    const runMd = `# Ticket Run Ledger: ${cleanTicket}\n- **Project:** ${slug}\n- **Mode:** fast-track\n- **Status:** IN_PROGRESS\n- **Current Stage:** 01-analyze-and-design\n- **Checklist:** [ ] Stage 01 (Gate 1) · [ ] Stage 02 · [ ] Stage 03 (\`audit-ticket\`) · [ ] Stage 04 (Optional)\n`;
    fs.writeFileSync(path.join(ticketDir, 'RUN.md'), runMd, 'utf8');
    createdFiles.push(`tickets/${cleanTicket}/RUN.md`);
  }

  const hint = TOOL_HINTS[toolKey];
  const starterPrompt = [
    'Act as qa-chief following RULES.md and config/agent-routing.json.',
    `Project workspace: ${resolvedTarget}`,
    `Ticket: ${ticket || `${ticketPrefix}-101`} (<short description>)`,
    'Step 0: Check PROJECT.md and KNOWLEDGE.md first. Ask me once if any Spec/Repo/Staging/.env reference is missing, then run Stage 01.',
  ].join('\n');

  return {
    ok: errors.length === 0,
    project: slug,
    targetDir: resolvedTarget,
    tool: hint.label,
    entryFile: hint.entryFile,
    installHint: hint.installHint,
    createdFiles,
    ticketDir,
    starterPrompt,
    errors,
  };
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const tok = args[i];
    if (tok.startsWith('--')) {
      const eq = tok.indexOf('=');
      if (eq !== -1) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      } else if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
        flags[tok.slice(2)] = args[++i];
      } else {
        flags[tok.slice(2)] = true;
      }
    }
  }
  return flags;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    console.log(
      'Usage: node scripts/init-workspace.mjs --project <name> --dir <targetDir> [--tool claude|codex|antigravity] [--prefix MS] [--ticket MS-204]',
    );
    process.exit(0);
  }
  const flags = parseFlags(argv);
  const res = initWorkspace({
    project: flags.project,
    targetDir: flags.dir,
    tool: flags.tool || 'antigravity',
    prefix: flags.prefix || '',
    ticket: flags.ticket || '',
  });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

#!/usr/bin/env node
/**
 * Automated repository validator for testing-with-ai.
 * Verifies:
 * 1. All relative Markdown links resolve to existing files/directories.
 * 2. All JSON files parse cleanly.
 * 3. All Agent definitions and SKILL.md files have valid YAML frontmatter (name + description).
 * 4. Mermaid blocks avoid unquoted special characters or raw HTML tags.
 * 5. No consecutive GitHub Alert blocks.
 * 6. Privacy & sanitization check (no real project names, local user paths, or secret patterns).
 * 7. Style check (no forbidden phrases).
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(import.meta.dirname, '..');
const IGNORE_DIRS = new Set(['.git', 'node_modules', '.DS_Store']);

const FORBIDDEN_PATTERNS = [
  { label: 'Forbidden style phrase', regex: /\bPure\s+(?:JS|JavaScript|Node\.js)\b/i },
  { label: 'Forbidden style phrase (VI)', regex: /thuần\s+Node\.js/i },
  { label: 'Local home path leak', regex: /\/Users\/annie\b/i },
  { label: 'Private project name leak (pvi)', regex: /\bPVI\s+AM\b/i },
  { label: 'Private project name leak (aimica)', regex: /\baimica\b/i },
  { label: 'Private project name leak (infina)', regex: /\binfina\b/i },
  { label: 'Private project name leak (new-kiro)', regex: /\bnew-kiro\b/i },
  { label: 'Private hostname leak', regex: /\bhuutri\b/i },
  { label: 'Private internal wiki leak', regex: /transform\.sg\.larksuite\.com/i },
  { label: 'Potential secret token', regex: /\b(?:sk-[A-Za-z0-9]{24,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z\-_]{35})\b/ },
];

function walkFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, results);
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

function rel(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join('/');
}

const errors = [];
const warnings = [];
let mdCount = 0;
let htmlCount = 0;
let svgCount = 0;
let linkCount = 0;
let mermaidCount = 0;
let jsonCount = 0;
let skillCount = 0;
let agentCount = 0;

for (const filePath of walkFiles(ROOT)) {
  const relativePath = rel(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const isSelf = relativePath === 'scripts/validate-repo.mjs';
  const content = fs.readFileSync(filePath, 'utf8');

  if (!isSelf && ['.md', '.html', '.mjs', '.js', '.json', '.yml', '.yaml', '.sh', '.txt', '.svg'].includes(ext)) {
    for (const rule of FORBIDDEN_PATTERNS) {
      const match = content.match(rule.regex);
      if (match) {
        errors.push(`[SANITIZE] ${relativePath}: matched ${rule.label} ("${match[0]}")`);
      }
    }
  }

  if (ext === '.svg') {
    svgCount++;
    const trimmed = content.trim();
    if (!trimmed.startsWith('<svg') || !trimmed.endsWith('</svg>')) {
      errors.push(`[SVG] ${relativePath}: SVG must start with <svg and end with </svg>`);
    }
    if (/<script\b/i.test(trimmed)) {
      errors.push(`[SVG] ${relativePath}: embedded <script> tag is forbidden`);
    }
  }

  if (ext === '.html') {
    htmlCount++;
  }

  if (ext === '.json') {
    jsonCount++;
    try {
      JSON.parse(content);
    } catch (err) {
      errors.push(`[JSON] ${relativePath}: invalid JSON (${err.message})`);
    }
  }

  if (ext === '.md') {
    mdCount++;
    const lines = content.split(/\r?\n/);

    const isSkill = /^skills\/[^/]+\/SKILL\.md$/.test(relativePath);
    const isAgent = /^agents\/[^/]+\.md$/.test(relativePath);
    if (isSkill || isAgent) {
      if (isSkill) skillCount++;
      if (isAgent) agentCount++;
      const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!fmMatch) {
        errors.push(`[FRONTMATTER] ${relativePath}: missing YAML frontmatter block`);
      } else {
        const fm = fmMatch[1];
        if (!/^name:\s*\S+/m.test(fm)) {
          errors.push(`[FRONTMATTER] ${relativePath}: missing 'name' field`);
        }
        if (!/^description:\s*\S+/m.test(fm)) {
          errors.push(`[FRONTMATTER] ${relativePath}: missing 'description' field`);
        }
      }
    }

    let inFence = false;
    let fenceLang = '';
    let fenceTickCount = 3;
    let prevAlertEndedLine = -99;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNo = i + 1;

      const fenceMatch = line.match(/^(\s*)(`{3,})(.*)$/);
      if (fenceMatch) {
        const ticks = fenceMatch[2].length;
        const lang = fenceMatch[3].trim().toLowerCase();
        if (!inFence) {
          inFence = true;
          fenceTickCount = ticks;
          fenceLang = lang;
          if (fenceLang === 'mermaid') mermaidCount++;
        } else if (ticks >= fenceTickCount && lang === '') {
          inFence = false;
          fenceLang = '';
        }
        continue;
      }

      if (inFence) {
        if (fenceLang === 'mermaid') {
          if (/<\/?(?:br|b|i|strong|em|div|span|p)\b[^>]*>/i.test(line)) {
            errors.push(`[MERMAID] ${relativePath}:${lineNo}: raw HTML tag in Mermaid diagram ("${line.trim()}")`);
          }
          const unquotedBracket = line.match(/\[[^"\]]*[()][^"\]]*\]/);
          if (unquotedBracket && !line.trim().startsWith('%%')) {
            errors.push(`[MERMAID] ${relativePath}:${lineNo}: unquoted parentheses in Mermaid node label (${unquotedBracket[0]})`);
          }
        }
        continue;
      }

      if (/^>\s*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(line)) {
        if (i - prevAlertEndedLine <= 1) {
          errors.push(`[ALERT] ${relativePath}:${lineNo}: consecutive GitHub Alert block`);
        }
      }
      if (line.startsWith('>')) {
        const nextLine = lines[i + 1] ?? '';
        if (!nextLine.startsWith('>')) {
          let j = i;
          while (j > 0 && lines[j - 1].startsWith('>')) j--;
          if (/^>\s*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(lines[j])) {
            prevAlertEndedLine = i;
          }
        }
      }

      const withoutInlineCode = line.replace(/`[^`]*`/g, '');
      const linkRegex = /!?\[[^\]]*\]\(([^)]+)\)/g;
      let m;
      while ((m = linkRegex.exec(withoutInlineCode)) !== null) {
        let target = m[1].trim();
        if (!target) continue;
        target = target.replace(/\s+"[^"]*"$/, '').replace(/\s+'[^']*'$/, '');
        if (
          target.startsWith('http://') ||
          target.startsWith('https://') ||
          target.startsWith('mailto:') ||
          target.startsWith('#') ||
          target.startsWith('data:')
        ) {
          continue;
        }
        linkCount++;
        const targetPathOnly = decodeURIComponent(target.split('#')[0].split('?')[0]);
        if (!targetPathOnly) continue;
        const resolved = path.resolve(path.dirname(filePath), targetPathOnly);
        if (!fs.existsSync(resolved)) {
          errors.push(`[LINK] ${relativePath}:${lineNo}: broken relative link "${target}"`);
        }
      }
    }

    if (inFence) {
      errors.push(`[MARKDOWN] ${relativePath}: unclosed fenced code block`);
    }
  }
}

console.log('=== testing-with-ai Repository Validation Summary ===');
console.log(`Markdown files checked : ${mdCount}`);
console.log(`HTML artifacts checked : ${htmlCount}`);
console.log(`SVG visual maps checked: ${svgCount}`);
console.log(`Relative links checked : ${linkCount}`);
console.log(`Mermaid diagrams found : ${mermaidCount}`);
console.log(`JSON files validated   : ${jsonCount}`);
console.log(`QA Agents validated    : ${agentCount}`);
console.log(`QA Skills validated    : ${skillCount}`);
console.log(`Warnings               : ${warnings.length}`);
console.log(`Errors                 : ${errors.length}`);

if (errors.length > 0) {
  console.error('\nErrors:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('\nALL VALIDATION CHECKS PASSED.');

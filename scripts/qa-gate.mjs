#!/usr/bin/env node
/**
 * Executable QA Gate CLI for the testing-with-ai QA Agent Kit.
 * Enforces routing integrity, producer/verifier separation of duties,
 * honest coverage invariants (D/N, A/N, V/N, VA/A), KNOWLEDGE.md expiry,
 * CSV export (RFC-4180 + formula-injection safe), and file-backed ticket auditing.
 *
 * Uses Node.js 22+ built-in modules only (zero external npm dependencies).
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const CANONICAL_STAGES = Object.freeze([
  '01-analyze-and-design',
  '02-execute-and-audit',
  '03-verify-and-report',
  '04-debrief',
]);

export const ALLOWED_VERDICTS = Object.freeze([
  'READY',
  'READY WITH RISKS',
  'NOT READY',
  'BLOCKED',
  'PASS',
  'PARTIAL',
  'FAIL',
]);

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Checks whether a string is a valid calendar ISO date (YYYY-MM-DD).
 * @param {string} value
 * @returns {boolean}
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates that Markdown content begins with YAML frontmatter containing
 * non-empty `name` and `description` fields.
 * @param {string} markdown
 * @returns {{ valid: boolean, reason?: string }}
 */
export function validateYamlFrontmatter(markdown) {
  if (typeof markdown !== 'string' || markdown.length === 0) {
    return { valid: false, reason: 'File is empty' };
  }
  const normalized = markdown.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { valid: false, reason: 'Missing opening YAML frontmatter delimiter (---)' };
  }
  const closingIndex = normalized.indexOf('\n---', 4);
  if (closingIndex === -1) {
    return { valid: false, reason: 'Missing closing YAML frontmatter delimiter (---)' };
  }
  const block = normalized.slice(4, closingIndex);
  const hasName = /^name:\s*\S+/m.test(block);
  const hasDescription = /^description:\s*\S+/m.test(block);
  if (!hasName) {
    return { valid: false, reason: 'YAML frontmatter is missing non-empty "name" field' };
  }
  if (!hasDescription) {
    return { valid: false, reason: 'YAML frontmatter is missing non-empty "description" field' };
  }
  return { valid: true };
}

/**
 * Gate 1: Validates config/agent-routing.json, agent charters, skills,
 * separation flags (canVerifyOwnWork === false), and canonical 4-stage pipeline.
 * @param {string} [kitRoot]
 */
export function checkRouting(kitRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  const resolvedRoot = path.resolve(kitRoot);
  const routingPath = path.join(resolvedRoot, 'config', 'agent-routing.json');
  const errors = [];
  const checkedSkills = new Set();

  if (!fs.existsSync(routingPath)) {
    return {
      ok: false,
      errors: [`Routing config not found: ${routingPath}`],
      summary: { kitRoot: resolvedRoot, agentCount: 0, stageCount: 0, skillCount: 0 },
    };
  }

  let config;
  try {
    config = JSON.parse(fs.readFileSync(routingPath, 'utf8'));
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid JSON in ${routingPath}: ${err.message}`],
      summary: { kitRoot: resolvedRoot, agentCount: 0, stageCount: 0, skillCount: 0 },
    };
  }

  const agents = config?.agents;
  if (!agents || typeof agents !== 'object' || Array.isArray(agents) || Object.keys(agents).length === 0) {
    errors.push('config.agents must be a non-empty object.');
  }

  const agentIds = agents && typeof agents === 'object' ? Object.keys(agents) : [];
  const agentSet = new Set(agentIds);

  const verifySkill = (skillName, contextLabel) => {
    if (typeof skillName !== 'string' || skillName.trim().length === 0) {
      errors.push(`${contextLabel}: skill name must be a non-empty string.`);
      return;
    }
    const skillFile = path.join(resolvedRoot, 'skills', skillName, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      errors.push(`${contextLabel}: referenced skill "${skillName}" is missing ${path.relative(resolvedRoot, skillFile)}.`);
      return;
    }
    if (!checkedSkills.has(skillName)) {
      const fm = validateYamlFrontmatter(fs.readFileSync(skillFile, 'utf8'));
      if (!fm.valid) {
        errors.push(`Skill "${skillName}" has invalid SKILL.md frontmatter: ${fm.reason}.`);
      }
      checkedSkills.add(skillName);
    }
  };

  for (const agentId of agentIds) {
    const agent = agents[agentId];
    if (!agent || typeof agent !== 'object') {
      errors.push(`Agent "${agentId}" must be an object.`);
      continue;
    }

    if (agent.canVerifyOwnWork !== false) {
      errors.push(`Agent "${agentId}" must set canVerifyOwnWork === false (found: ${JSON.stringify(agent.canVerifyOwnWork)}).`);
    }

    if (typeof agent.charter !== 'string' || agent.charter.trim().length === 0) {
      errors.push(`Agent "${agentId}" is missing a valid "charter" path.`);
    } else {
      const charterPath = path.resolve(resolvedRoot, agent.charter);
      if (!fs.existsSync(charterPath)) {
        errors.push(`Agent "${agentId}" charter file not found: ${agent.charter}.`);
      } else {
        const fm = validateYamlFrontmatter(fs.readFileSync(charterPath, 'utf8'));
        if (!fm.valid) {
          errors.push(`Agent "${agentId}" charter "${agent.charter}" has invalid YAML frontmatter: ${fm.reason}.`);
        }
      }
    }

    if (Array.isArray(agent.skills)) {
      for (const skill of agent.skills) {
        verifySkill(skill, `Agent "${agentId}"`);
      }
    } else {
      errors.push(`Agent "${agentId}" must declare a "skills" array.`);
    }
  }

  const stages = config?.stages;
  if (!stages || typeof stages !== 'object' || Array.isArray(stages)) {
    errors.push('config.stages must be an object.');
  } else {
    for (const requiredStage of CANONICAL_STAGES) {
      if (!(requiredStage in stages)) {
        errors.push(`Missing canonical stage "${requiredStage}" in config.stages.`);
      }
    }

    for (const [stageId, stage] of Object.entries(stages)) {
      if (!stage || typeof stage !== 'object') {
        errors.push(`Stage "${stageId}" must be an object.`);
        continue;
      }

      if (typeof stage.primary !== 'string' || !agentSet.has(stage.primary)) {
        errors.push(`Stage "${stageId}" has invalid primary agent "${stage.primary}".`);
      }

      if (typeof stage.writer === 'string' && stage.writer.trim().length > 0) {
        const writerAgents = stage.writer.includes('-then-')
          ? stage.writer.split('-then-').map((s) => s.trim()).filter(Boolean)
          : [stage.writer.trim()];
        if (writerAgents.length === 0) {
          errors.push(`Stage "${stageId}" has empty "writer" value.`);
        } else {
          for (const writerId of writerAgents) {
            if (!agentSet.has(writerId)) {
              errors.push(`Stage "${stageId}" has unknown writer agent "${writerId}".`);
            }
          }
        }
      } else if (Array.isArray(stage.writer) && stage.writer.length > 0) {
        for (const writerId of stage.writer) {
          if (typeof writerId !== 'string' || !agentSet.has(writerId)) {
            errors.push(`Stage "${stageId}" has unknown writer agent "${writerId}".`);
          }
        }
      } else {
        errors.push(`Stage "${stageId}" must declare a valid "writer" agent (string or non-empty array).`);
      }

      if (stage.owner !== undefined && (typeof stage.owner !== 'string' || !agentSet.has(stage.owner))) {
        errors.push(`Stage "${stageId}" has unknown owner agent "${stage.owner}".`);
      }

      if (!Array.isArray(stage.reviewers)) {
        errors.push(`Stage "${stageId}" must declare a "reviewers" array.`);
      } else {
        for (const reviewerId of stage.reviewers) {
          if (typeof reviewerId !== 'string' || !agentSet.has(reviewerId)) {
            errors.push(`Stage "${stageId}" has unknown reviewer agent "${reviewerId}".`);
          }
        }
      }

      if (Array.isArray(stage.conditional)) {
        for (const item of stage.conditional) {
          const condAgent = typeof item === 'string' ? item : item?.agent;
          if (typeof condAgent !== 'string' || !agentSet.has(condAgent)) {
            errors.push(`Stage "${stageId}" has unknown conditional agent "${condAgent}".`);
          }
        }
      }

      if (Array.isArray(stage.skills)) {
        for (const skill of stage.skills) {
          verifySkill(skill, `Stage "${stageId}"`);
        }
      }
    }
  }

  if (config?.skills && typeof config.skills === 'object' && !Array.isArray(config.skills)) {
    for (const [skillName, relPath] of Object.entries(config.skills)) {
      const skillPath = path.resolve(resolvedRoot, String(relPath));
      if (!fs.existsSync(skillPath)) {
        errors.push(`config.skills["${skillName}"] target not found: ${relPath}.`);
      } else {
        verifySkill(skillName, 'config.skills');
      }
    }
  }

  if (config?.modes && typeof config.modes === 'object' && !Array.isArray(config.modes) && stages) {
    for (const [modeName, modeCfg] of Object.entries(config.modes)) {
      if (Array.isArray(modeCfg?.stages)) {
        for (const stageId of modeCfg.stages) {
          if (!(stageId in stages)) {
            errors.push(`Mode "${modeName}" references unknown stage "${stageId}".`);
          }
        }
      }
      if (Array.isArray(modeCfg?.agents)) {
        for (const agentId of modeCfg.agents) {
          if (!agentSet.has(agentId)) {
            errors.push(`Mode "${modeName}" references unknown agent "${agentId}".`);
          }
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    summary: {
      kitRoot: resolvedRoot,
      agentCount: agentIds.length,
      stageCount: stages && typeof stages === 'object' ? Object.keys(stages).length : 0,
      skillCount: checkedSkills.size,
    },
  };
}

/**
 * Gate 2: Enforces strict separation between producer and independent verifier.
 * Rejects SELF_REVIEW when sessions match, agents match, or verifier !== "qa-verifier".
 * @param {{ producerSession: string, verifierSession: string, producerAgent: string, verifierAgent: string }} params
 */
export function checkSeparation({ producerSession, verifierSession, producerAgent, verifierAgent } = {}) {
  const errors = [];
  const pSession = typeof producerSession === 'string' ? producerSession.trim() : '';
  const vSession = typeof verifierSession === 'string' ? verifierSession.trim() : '';
  const pAgent = typeof producerAgent === 'string' ? producerAgent.trim() : '';
  const vAgent = typeof verifierAgent === 'string' ? verifierAgent.trim() : '';

  if (!pSession) errors.push('producerSession is required.');
  if (!vSession) errors.push('verifierSession is required.');
  if (!pAgent) errors.push('producerAgent is required.');
  if (!vAgent) errors.push('verifierAgent is required.');

  if (errors.length > 0) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      errors,
      details: { producerSession: pSession, verifierSession: vSession, producerAgent: pAgent, verifierAgent: vAgent },
    };
  }

  if (pSession === vSession) {
    errors.push(`SELF_REVIEW: producerSession ("${pSession}") and verifierSession ("${vSession}") must be distinct sessions.`);
  }
  if (pAgent === vAgent) {
    errors.push(`SELF_REVIEW: producerAgent ("${pAgent}") and verifierAgent ("${vAgent}") cannot be the same agent.`);
  }
  if (vAgent !== 'qa-verifier') {
    errors.push(`SELF_REVIEW: verifierAgent must be "qa-verifier" (got "${vAgent}").`);
  }

  return {
    ok: errors.length === 0,
    code: errors.length === 0 ? 'OK' : 'SELF_REVIEW',
    errors,
    details: { producerSession: pSession, verifierSession: vSession, producerAgent: pAgent, verifierAgent: vAgent },
  };
}

function formatPercentage(numerator, denominator) {
  if (denominator === 0) return 'N/A';
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

/**
 * Gate 3: Validates honest coverage metrics (D/N, A/N, V/N, VA/A) and blocks
 * READY/PASS verdicts when V < N, N === 0, or any failure exists, and blocks
 * PARTIAL/READY WITH RISKS when P0/P1 failures exist.
 * Never returns "100%" for zero denominators.
 * @param {{ n: number, d: number, a: number, v: number, va: number, failed?: number, p0Failed?: number, p1Failed?: number, verdict?: string }} params
 */
export function checkCoverage({ n, d, a, v, va, failed = 0, p0Failed = 0, p1Failed = 0, verdict } = {}) {
  const errors = [];
  const counts = { n, d, a, v, va };

  for (const [key, val] of Object.entries(counts)) {
    if (typeof val !== 'number' || !Number.isInteger(val)) {
      errors.push(`Metric "${key}" must be an integer (got ${JSON.stringify(val)}).`);
    }
  }

  const failureCounts = { failed, p0Failed, p1Failed };
  for (const [key, val] of Object.entries(failureCounts)) {
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 0) {
      errors.push(`Failure count "${key}" must be a non-negative integer (got ${JSON.stringify(val)}).`);
    }
  }

  if (errors.length === 0) {
    if (n < 0) errors.push(`Invariant violated: n (${n}) must be >= 0.`);
    if (d < 0 || d > n) errors.push(`Invariant violated: d (${d}) must satisfy 0 <= d <= n (${n}).`);
    if (a < 0 || a > n) errors.push(`Invariant violated: a (${a}) must satisfy 0 <= a <= n (${n}).`);
    if (a > d) errors.push(`Invariant violated: a (${a}) must satisfy a <= d (${d}).`);
    if (v < 0 || v > n) errors.push(`Invariant violated: v (${v}) must satisfy 0 <= v <= n (${n}).`);
    if (va < 0 || va > a) errors.push(`Invariant violated: va (${va}) must satisfy 0 <= va <= a (${a}).`);
    if (va > v) errors.push(`Invariant violated: va (${va}) must satisfy va <= v (${v}).`);
    if (failed > n) errors.push(`Invariant violated: failed (${failed}) must satisfy failed <= n (${n}).`);
    if (p0Failed + p1Failed > n) {
      errors.push(`Invariant violated: p0Failed + p1Failed (${p0Failed + p1Failed}) must satisfy <= n (${n}).`);
    }
  }

  const effectiveFailed = errors.length === 0 ? Math.max(failed, p0Failed + p1Failed) : 0;

  const metrics =
    errors.length === 0
      ? {
          n,
          d,
          a,
          v,
          va,
          failed: effectiveFailed,
          p0Failed,
          p1Failed,
          dOverN: formatPercentage(d, n),
          aOverN: formatPercentage(a, n),
          vOverN: formatPercentage(v, n),
          vaOverA: formatPercentage(va, a),
        }
      : null;

  let normalizedVerdict = null;
  if (verdict !== undefined && verdict !== null && String(verdict).trim() !== '') {
    normalizedVerdict = String(verdict).trim().toUpperCase();
    if (!ALLOWED_VERDICTS.includes(normalizedVerdict)) {
      errors.push(`Invalid verdict "${verdict}". Allowed: ${ALLOWED_VERDICTS.join(', ')}.`);
    } else if ((normalizedVerdict === 'READY' || normalizedVerdict === 'PASS') && metrics !== null) {
      if (n === 0) {
        errors.push(`READY_BLOCKED: Cannot issue ${normalizedVerdict} verdict when N === 0 (no scoped test cases verified).`);
      } else if (v < n) {
        errors.push(`READY_BLOCKED: Cannot issue ${normalizedVerdict} verdict when V (${v}) < N (${n}) (V/N = ${metrics.vOverN}).`);
      }
      if (effectiveFailed > 0) {
        errors.push(`READY_BLOCKED: Cannot issue ${normalizedVerdict} verdict when failed (${effectiveFailed}) > 0.`);
      }
    } else if ((normalizedVerdict === 'READY WITH RISKS' || normalizedVerdict === 'PARTIAL') && metrics !== null) {
      if (p0Failed > 0 || p1Failed > 0) {
        errors.push(
          `HIGH_PRIORITY_FAIL_BLOCKED: Cannot issue ${normalizedVerdict} when P0/P1 failures exist (p0Failed=${p0Failed}, p1Failed=${p1Failed}).`,
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    verdict: normalizedVerdict,
    metrics,
  };
}

function splitMarkdownRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1);

  const cells = [];
  let current = '';
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
      current += '|';
      i++;
    } else if (trimmed[i] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += trimmed[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorRow(cells) {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function cleanCellValue(cell) {
  return (cell ?? '').trim().replace(/^`+|`+$/g, '').replace(/^\*\*|\*\*$/g, '').trim();
}

/**
 * Gate 4: Parses Markdown tables with an "Expiry" column in KNOWLEDGE.md,
 * flagging expired rows (expiry < referenceDate) and missing/invalid ISO dates.
 * @param {string} markdownContent
 * @param {string} [referenceDateIso]
 */
export function checkKnowledgeExpiry(markdownContent, referenceDateIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  const valid = [];
  const expired = [];
  const missingOrInvalid = [];

  if (!isValidIsoDate(referenceDateIso)) {
    return {
      ok: false,
      referenceDate: referenceDateIso,
      checkedRows: 0,
      valid,
      expired,
      missingOrInvalid,
      errors: [`Invalid referenceDateIso "${referenceDateIso}". Expected valid YYYY-MM-DD.`],
    };
  }

  if (typeof markdownContent !== 'string' || markdownContent.trim().length === 0) {
    return {
      ok: false,
      referenceDate: referenceDateIso,
      checkedRows: 0,
      valid,
      expired,
      missingOrInvalid,
      errors: ['KNOWLEDGE.md content is empty.'],
    };
  }

  const lines = markdownContent.replace(/\r\n/g, '\n').split('\n');
  let foundExpiryTable = false;
  let checkedRows = 0;

  for (let i = 0; i < lines.length - 1; i++) {
    const headerLine = lines[i].trim();
    const sepLine = lines[i + 1].trim();
    if (!headerLine.includes('|') || !sepLine.includes('|')) continue;

    const headers = splitMarkdownRow(headerLine).map(cleanCellValue);
    const sepCells = splitMarkdownRow(sepLine);
    if (!isSeparatorRow(sepCells)) continue;

    const expiryCol = headers.findIndex((h) => /^expiry(\s+date)?$/i.test(h));
    if (expiryCol === -1) continue;

    foundExpiryTable = true;
    const idCol = headers.findIndex((h) => /^id$/i.test(h));
    const statusCol = headers.findIndex((h) => /^status$/i.test(h));

    let rowIdx = i + 2;
    while (rowIdx < lines.length) {
      const rawLine = lines[rowIdx].trim();
      if (!rawLine || !rawLine.includes('|')) break;

      const cells = splitMarkdownRow(rawLine);
      if (isSeparatorRow(cells)) {
        rowIdx++;
        continue;
      }

      checkedRows++;
      const id = cleanCellValue(cells[idCol >= 0 ? idCol : 0]) || `row-${rowIdx + 1}`;
      const status = statusCol >= 0 ? cleanCellValue(cells[statusCol]) : '';
      const expiryRaw = cleanCellValue(cells[expiryCol]);
      const entry = { id, line: rowIdx + 1, expiry: expiryRaw, status };

      if (!isValidIsoDate(expiryRaw)) {
        missingOrInvalid.push(entry);
        errors.push(`Row "${id}" (line ${rowIdx + 1}) is missing a valid ISO Expiry date (YYYY-MM-DD); found "${expiryRaw}".`);
      } else if (expiryRaw < referenceDateIso) {
        expired.push(entry);
        errors.push(`Row "${id}" (line ${rowIdx + 1}) EXPIRED on ${expiryRaw} (reference date: ${referenceDateIso}).`);
      } else {
        valid.push(entry);
      }

      rowIdx++;
    }

    i = rowIdx - 1;
  }

  if (!foundExpiryTable) {
    errors.push('No Markdown table with an "Expiry" column was found.');
  }

  return {
    ok: errors.length === 0,
    referenceDate: referenceDateIso,
    checkedRows,
    valid,
    expired,
    missingOrInvalid,
    errors,
  };
}

const FORMULA_TRIGGER_RE = /^[\t\r]*[=+\-@]/;

function sanitizeCsvCell(rawCell) {
  let text = String(rawCell ?? '').trim();
  // Strip inline Markdown code ticks and bold markers for clean Excel / Google Sheets viewing
  text = text.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
  if (FORMULA_TRIGGER_RE.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Gate 5 / Utility: Extracts the Markdown Test Cases table into an
 * Excel / Google Sheets-ready UTF-8 BOM CSV with RFC-4180 quoting and
 * CSV formula-injection neutralization (=, +, -, @ prefixed with ').
 * @param {string} markdownContent
 */
export function exportTestCasesToCsv(markdownContent) {
  if (typeof markdownContent !== 'string' || markdownContent.trim().length === 0) {
    return {
      ok: false,
      errors: ['Markdown content is empty.'],
      headers: [],
      rowCount: 0,
      csv: '',
    };
  }

  const lines = markdownContent.replace(/\r\n/g, '\n').split('\n');
  const tables = [];

  for (let i = 0; i < lines.length - 1; i++) {
    const headerLine = lines[i].trim();
    const sepLine = lines[i + 1].trim();
    if (!headerLine.includes('|') || !sepLine.includes('|')) continue;

    const rawHeaders = splitMarkdownRow(headerLine);
    const sepCells = splitMarkdownRow(sepLine);
    if (!isSeparatorRow(sepCells)) continue;

    const headers = rawHeaders.map((h) => cleanCellValue(h));
    const rows = [];
    let rowIdx = i + 2;
    while (rowIdx < lines.length) {
      const rawLine = lines[rowIdx].trim();
      if (!rawLine || !rawLine.includes('|')) break;
      const cells = splitMarkdownRow(rawLine);
      if (!isSeparatorRow(cells)) {
        const padded = headers.map((_, colIdx) => cells[colIdx] ?? '');
        rows.push(padded);
      }
      rowIdx++;
    }

    tables.push({ headers, rows });
    i = rowIdx - 1;
  }

  const isTcTable = (t) =>
    t.headers.some((h) => /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i.test(h));
  const isFallbackTcTable = (t) =>
    t.headers.some((h) => /^id$/i.test(h)) &&
    t.headers.some((h) => /(expected|scenario|priority|oracle|steps|title)/i.test(h));

  let matchedTables = tables.filter(isTcTable);
  if (matchedTables.length === 0) {
    matchedTables = tables.filter(isFallbackTcTable);
  }

  if (matchedTables.length === 0) {
    return {
      ok: false,
      errors: [
        'No Markdown Test Cases table found (expected a table with a "TC-ID", "Case ID", or "Test Case ID" column).',
      ],
      headers: [],
      rowCount: 0,
      csv: '',
    };
  }

  const primaryHeaders = matchedTables[0].headers;
  const allRows = [];
  for (const tbl of matchedTables) {
    if (tbl.headers.length === primaryHeaders.length) {
      allRows.push(...tbl.rows);
    }
  }

  const csvLines = [
    primaryHeaders.map(sanitizeCsvCell).join(','),
    ...allRows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];

  return {
    ok: true,
    errors: [],
    headers: primaryHeaders,
    rowCount: allRows.length,
    csv: `\uFEFF${csvLines.join('\r\n')}\r\n`,
  };
}

function parseFrontmatter(markdown) {
  const normalized = String(markdown ?? '').replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return {};
  const endIdx = normalized.indexOf('\n---', 4);
  if (endIdx === -1) return {};
  const block = normalized.slice(4, endIdx);
  const meta = {};
  for (const rawLine of block.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    let val = line.slice(colon + 1).trim();
    // Strip inline YAML comment preceded by whitespace
    val = val.replace(/\s+#.*$/, '').trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    meta[key] = val;
  }
  return meta;
}

function extractMarkdownTables(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  const tables = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const headerLine = lines[i].trim();
    const sepLine = lines[i + 1].trim();
    if (!headerLine.includes('|') || !sepLine.includes('|')) continue;
    const rawHeaders = splitMarkdownRow(headerLine);
    const sepCells = splitMarkdownRow(sepLine);
    if (!isSeparatorRow(sepCells)) continue;

    const headers = rawHeaders.map((h) => cleanCellValue(h));
    const rows = [];
    let rowIdx = i + 2;
    while (rowIdx < lines.length) {
      const rawLine = lines[rowIdx].trim();
      if (!rawLine || !rawLine.includes('|')) break;
      const cells = splitMarkdownRow(rawLine);
      if (!isSeparatorRow(cells)) {
        rows.push(headers.map((_, colIdx) => cleanCellValue(cells[colIdx] ?? '')));
      }
      rowIdx++;
    }
    tables.push({ headers, rows });
    i = rowIdx - 1;
  }
  return tables;
}

function findColumnIndex(headers, regex) {
  return headers.findIndex((h) => regex.test(h));
}

const EVIDENCE_FILE_HINT_RE = /^(?:evidence\/|bugs\/|\.\/)|\.(?:jsonl|json|png|jpe?g|zip|txt|log|html|md|csv)$/i;
const RAW_EVIDENCE_KEYS = [
  'responseStatus',
  'responseBody',
  'snippet',
  'htmlSnippet',
  'actual',
  'sqlResult',
  'trace',
  'assertionDiff',
  'output',
];

/**
 * Gate 6: File-backed ticket directory auditor.
 * Reads real 01-plan-and-cases.md, 02-execution-evidence.md, evidence/*.jsonl,
 * and optional 03-verdict-report.md from disk to verify Case ID parity,
 * cleanup_performed === false, real evidence file existence, JSONL schema,
 * producer/verifier session separation, and honest coverage invariants.
 * @param {string} ticketDir
 */
export function auditTicket(ticketDir) {
  const errors = [];
  const resolvedDir = path.resolve(ticketDir || '');
  const summary = {
    ticketDir: resolvedDir,
    plannedCases: 0,
    executedCases: 0,
    evidenceFilesVerified: 0,
    jsonlRecordsChecked: 0,
    verifiedCases: 0,
    failedCases: 0,
    verdict: null,
  };

  if (!ticketDir || !fs.existsSync(resolvedDir) || !fs.statSync(resolvedDir).isDirectory()) {
    return {
      ok: false,
      summary,
      errors: [`Ticket directory not found: ${resolvedDir}`],
    };
  }

  const planPath = path.join(resolvedDir, '01-plan-and-cases.md');
  const execPath = path.join(resolvedDir, '02-execution-evidence.md');
  const verdictPath = path.join(resolvedDir, '03-verdict-report.md');

  if (!fs.existsSync(planPath)) {
    errors.push('MISSING_ARTIFACT: 01-plan-and-cases.md not found in ticket directory.');
  }
  if (!fs.existsSync(execPath)) {
    errors.push('MISSING_ARTIFACT: 02-execution-evidence.md not found in ticket directory.');
  }
  if (errors.length > 0) {
    return { ok: false, summary, errors };
  }

  // 1. Parse Stage 01 planned cases
  const planContent = fs.readFileSync(planPath, 'utf8');
  const planTables = extractMarkdownTables(planContent);
  const planTable = planTables.find((t) => findColumnIndex(t.headers, /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i) !== -1);
  const plannedMap = new Map();

  if (!planTable || planTable.rows.length === 0) {
    errors.push('STAGE01_EMPTY: 01-plan-and-cases.md has no non-empty Case ID table.');
  } else {
    const idCol = findColumnIndex(planTable.headers, /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i);
    const prioCol = findColumnIndex(planTable.headers, /^priority$/i);
    const autoCol = findColumnIndex(planTable.headers, /automation/i);

    for (const row of planTable.rows) {
      const id = row[idCol];
      if (!id) continue;
      if (plannedMap.has(id)) {
        errors.push(`DUPLICATE_CASE_ID: "${id}" appears more than once in 01-plan-and-cases.md.`);
      }
      plannedMap.set(id, {
        priority: prioCol >= 0 ? row[prioCol].toUpperCase() : '',
        automation: autoCol >= 0 ? row[autoCol].toLowerCase() : '',
      });
    }
    summary.plannedCases = plannedMap.size;
  }

  // 2. Parse Stage 02 execution evidence & verify disk files + JSONL schema
  const execContent = fs.readFileSync(execPath, 'utf8');
  const execMeta = parseFrontmatter(execContent);
  if (String(execMeta.cleanup_performed ?? '').toLowerCase() !== 'false') {
    errors.push(
      `PREMATURE_CLEANUP: 02-execution-evidence.md must declare "cleanup_performed: false" before verification (found "${execMeta.cleanup_performed ?? 'missing'}").`,
    );
  }

  const execTables = extractMarkdownTables(execContent);
  const execTable = execTables.find((t) => findColumnIndex(t.headers, /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i) !== -1);
  const executedIds = new Set();
  const checkedJsonlFiles = new Set();
  const verifiedEvidenceFiles = new Set();

  if (!execTable || execTable.rows.length === 0) {
    errors.push('STAGE02_EMPTY: 02-execution-evidence.md has no non-empty Case ID execution table.');
  } else {
    const idCol = findColumnIndex(execTable.headers, /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i);
    const statusCol = findColumnIndex(execTable.headers, /(exec[\s_-]*status|raw[\s_-]*outcome|status)/i);
    const evdCol = findColumnIndex(execTable.headers, /(evidence[\s_-]*path|evidence)/i);

    for (const row of execTable.rows) {
      const id = row[idCol];
      if (!id) continue;
      executedIds.add(id);

      const execStatus = statusCol >= 0 ? row[statusCol].toUpperCase() : '';
      const evdRaw = evdCol >= 0 ? row[evdCol] : '';

      if (evdCol >= 0 && execStatus !== 'NOT RUN' && execStatus !== 'BLOCKED') {
        if (!evdRaw || evdRaw === '-' || evdRaw === '—' || evdRaw.toLowerCase() === 'none') {
          errors.push(`MISSING_EVIDENCE_PATH: Case "${id}" (${execStatus}) has no Evidence Path in 02-execution-evidence.md.`);
        } else if (EVIDENCE_FILE_HINT_RE.test(evdRaw)) {
          const candidatePath = path.resolve(resolvedDir, evdRaw);
          if (!candidatePath.startsWith(resolvedDir + path.sep)) {
            errors.push(`INVALID_EVIDENCE_PATH: Case "${id}" path "${evdRaw}" escapes ticket directory.`);
          } else if (!fs.existsSync(candidatePath)) {
            errors.push(`MISSING_EVIDENCE_FILE: Case "${id}" references "${evdRaw}", which does not exist on disk.`);
          } else {
            verifiedEvidenceFiles.add(candidatePath);
            if (candidatePath.endsWith('.jsonl') && !checkedJsonlFiles.has(candidatePath)) {
              checkedJsonlFiles.add(candidatePath);
              const lines = fs.readFileSync(candidatePath, 'utf8').split(/\r?\n/).filter((l) => l.trim().length > 0);
              if (lines.length === 0) {
                errors.push(`EMPTY_JSONL: Evidence file "${evdRaw}" is empty.`);
              }
              lines.forEach((line, idx) => {
                try {
                  const rec = JSON.parse(line);
                  summary.jsonlRecordsChecked++;
                  for (const reqKey of ['caseId', 'buildSha', 'status']) {
                    if (rec[reqKey] === undefined || rec[reqKey] === null || String(rec[reqKey]).trim() === '') {
                      errors.push(`INVALID_JSONL_SCHEMA: "${evdRaw}" line ${idx + 1} is missing required field "${reqKey}".`);
                    }
                  }
                  const hasRaw = RAW_EVIDENCE_KEYS.some(
                    (k) => rec[k] !== undefined && rec[k] !== null && String(rec[k]).trim() !== '',
                  );
                  if (!hasRaw) {
                    errors.push(
                      `PHANTOM_JSONL_RECORD: "${evdRaw}" line ${idx + 1} lacks any raw evidence payload (${RAW_EVIDENCE_KEYS.join('/')}).`,
                    );
                  }
                } catch (err) {
                  errors.push(`INVALID_JSONL: "${evdRaw}" line ${idx + 1} is not valid JSON (${err.message}).`);
                }
              });
            }
          }
        }
      }
    }

    summary.executedCases = executedIds.size;
    summary.evidenceFilesVerified = verifiedEvidenceFiles.size;

    for (const plannedId of plannedMap.keys()) {
      if (!executedIds.has(plannedId)) {
        errors.push(`CASE_ID_MISSING_IN_STAGE02: Planned case "${plannedId}" is missing from 02-execution-evidence.md.`);
      }
    }
  }

  // 3. Parse optional Stage 03 verdict report & enforce separation + honest coverage from real rows
  if (fs.existsSync(verdictPath)) {
    const verdictContent = fs.readFileSync(verdictPath, 'utf8');
    const vMeta = parseFrontmatter(verdictContent);
    const sep = checkSeparation({
      producerSession: vMeta.producer_session || execMeta.producer_session,
      verifierSession: vMeta.verifier_session,
      producerAgent: vMeta.producer_agent || 'qa-executor',
      verifierAgent: vMeta.verifier_agent || 'qa-verifier',
    });
    if (!sep.ok) {
      errors.push(...sep.errors);
    }

    const vTables = extractMarkdownTables(verdictContent);
    const vTable = vTables.find(
      (t) =>
        findColumnIndex(t.headers, /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i) !== -1 &&
        findColumnIndex(t.headers, /verify[\s_-]*status/i) !== -1,
    );

    if (!vTable || vTable.rows.length === 0) {
      errors.push('STAGE03_EMPTY: 03-verdict-report.md is missing a Case ID / Verify Status table.');
    } else {
      const idCol = findColumnIndex(vTable.headers, /^(tc[\s_-]*id|case[\s_-]*id|test[\s_-]*case[\s_-]*id)$/i);
      const vStatusCol = findColumnIndex(vTable.headers, /verify[\s_-]*status/i);
      const modeCol = findColumnIndex(vTable.headers, /^mode$/i);
      const prioCol = findColumnIndex(vTable.headers, /^priority$/i);

      let automatedCount = 0;
      let verifiedCount = 0;
      let verifiedAutoCount = 0;
      let failedCount = 0;
      let p0Failed = 0;
      let p1Failed = 0;

      for (const row of vTable.rows) {
        const id = row[idCol];
        if (!id) continue;
        const vStatus = row[vStatusCol].toUpperCase();
        const mode = modeCol >= 0 ? row[modeCol].toLowerCase() : '';
        const isAuto = mode.includes('auto');
        const prio = (prioCol >= 0 && row[prioCol] ? row[prioCol] : plannedMap.get(id)?.priority || '').toUpperCase();

        if (isAuto) automatedCount++;
        if (vStatus === 'VERIFIED-PASS') {
          verifiedCount++;
          if (isAuto) verifiedAutoCount++;
        } else if (vStatus === 'VERIFIED-FAIL') {
          verifiedCount++;
          failedCount++;
          if (prio === 'P0') p0Failed++;
          if (prio === 'P1') p1Failed++;
        } else if (vStatus === 'REJECTED-PHANTOM') {
          errors.push(`PHANTOM_TEST_DETECTED: Case "${id}" was marked REJECTED-PHANTOM by qa-verifier.`);
        }
      }

      summary.verifiedCases = verifiedCount;
      summary.failedCases = failedCount;
      summary.verdict = vMeta.verdict ? vMeta.verdict.toUpperCase() : null;

      const cov = checkCoverage({
        n: summary.plannedCases,
        d: summary.plannedCases,
        a: automatedCount,
        v: verifiedCount,
        va: verifiedAutoCount,
        failed: failedCount,
        p0Failed,
        p1Failed,
        verdict: summary.verdict || undefined,
      });
      if (!cov.ok) {
        errors.push(...cov.errors);
      }
    }
  }

  return {
    ok: errors.length === 0,
    summary,
    errors,
  };
}

function parseFlags(args) {
  const flags = {};
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
        flags[token.slice(2)] = args[++i];
      } else {
        flags[token.slice(2)] = true;
      }
    } else {
      positionals.push(token);
    }
  }
  return { flags, positionals };
}

function parseOptionalInt(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const num = Number(raw);
  return Number.isInteger(num) ? num : raw;
}

function printUsage() {
  console.log(`Usage: node scripts/qa-gate.mjs <subcommand> [options]

Subcommands:
  check-routing [kitRoot]
      Validate config/agent-routing.json, charters, skills, canVerifyOwnWork, and 4 stages.

  check-separation --producer-session <id> --verifier-session <id> --producer-agent <name> --verifier-agent <name>
      Enforce producer vs independent verifier (qa-verifier) separation of duties.

  check-coverage --n <int> --d <int> --a <int> --v <int> --va <int> [--failed <int>] [--p0-failed <int>] [--p1-failed <int>] [--verdict <PASS|PARTIAL|FAIL|READY|READY WITH RISKS|NOT READY|BLOCKED>]
      Validate honest coverage invariants (D/N, A/N, V/N, VA/A, A <= D), block READY/PASS when V < N, N === 0, or failed > 0, and block PARTIAL/READY WITH RISKS on P0/P1 failures.

  check-knowledge <filePath> [--date YYYY-MM-DD]
      Check KNOWLEDGE.md tables for expired or missing/invalid ISO Expiry dates.

  export-csv <input.md> [output.csv]
      Export the Markdown Test Cases table to an Excel/Google Sheets-ready UTF-8 BOM CSV
      with RFC-4180 quoting and CSV formula-injection neutralization.

  audit-ticket <ticketDir>
      File-backed ticket auditor: reads 01-plan-and-cases.md, 02-execution-evidence.md,
      evidence/*.jsonl, and optional 03-verdict-report.md to verify Case ID parity,
      cleanup_performed=false, real evidence files on disk, JSONL schema, session
      separation, and honest coverage invariants.`);
}

export function runCli(argv = process.argv.slice(2)) {
  const [subcommand, ...rest] = argv;
  if (!subcommand || subcommand === '--help' || subcommand === '-h') {
    printUsage();
    return 0;
  }

  const { flags, positionals } = parseFlags(rest);
  let result;

  switch (subcommand) {
    case 'check-routing': {
      const kitRoot = positionals[0] || flags['kit-root'];
      result = checkRouting(kitRoot);
      break;
    }
    case 'check-separation': {
      result = checkSeparation({
        producerSession: flags['producer-session'],
        verifierSession: flags['verifier-session'],
        producerAgent: flags['producer-agent'],
        verifierAgent: flags['verifier-agent'],
      });
      break;
    }
    case 'check-coverage': {
      result = checkCoverage({
        n: parseOptionalInt(flags.n),
        d: parseOptionalInt(flags.d),
        a: parseOptionalInt(flags.a),
        v: parseOptionalInt(flags.v),
        va: parseOptionalInt(flags.va),
        failed: parseOptionalInt(flags.failed) ?? 0,
        p0Failed: parseOptionalInt(flags['p0-failed']) ?? 0,
        p1Failed: parseOptionalInt(flags['p1-failed']) ?? 0,
        verdict: flags.verdict,
      });
      break;
    }
    case 'check-knowledge': {
      const targetFile = positionals[0] || flags.file;
      if (!targetFile) {
        console.error('Error: check-knowledge requires a <filePath> argument.');
        return 2;
      }
      const absPath = path.resolve(targetFile);
      if (!fs.existsSync(absPath)) {
        console.error(`Error: file not found: ${absPath}`);
        return 2;
      }
      const content = fs.readFileSync(absPath, 'utf8');
      result = checkKnowledgeExpiry(content, flags.date);
      break;
    }
    case 'export-csv': {
      const inputFile = positionals[0] || flags.input;
      const outputFile = positionals[1] || flags.output || flags.out;
      if (!inputFile) {
        console.error('Error: export-csv requires an <input.md> argument.');
        return 2;
      }
      const absInput = path.resolve(inputFile);
      if (!fs.existsSync(absInput)) {
        console.error(`Error: input file not found: ${absInput}`);
        return 2;
      }
      const mdContent = fs.readFileSync(absInput, 'utf8');
      const exported = exportTestCasesToCsv(mdContent);
      if (!exported.ok) {
        console.log(JSON.stringify(exported, null, 2));
        return 1;
      }
      if (outputFile) {
        const absOutput = path.resolve(outputFile);
        fs.mkdirSync(path.dirname(absOutput), { recursive: true });
        fs.writeFileSync(absOutput, exported.csv, 'utf8');
        console.log(
          JSON.stringify(
            {
              ok: true,
              input: absInput,
              output: absOutput,
              rowCount: exported.rowCount,
              headers: exported.headers,
              utf8Bom: true,
            },
            null,
            2,
          ),
        );
      } else {
        process.stdout.write(exported.csv);
      }
      return 0;
    }
    case 'audit-ticket': {
      const targetDir = positionals[0] || flags.dir;
      if (!targetDir) {
        console.error('Error: audit-ticket requires a <ticketDir> argument.');
        return 2;
      }
      result = auditTicket(targetDir);
      break;
    }
    default: {
      console.error(`Error: Unknown subcommand "${subcommand}".`);
      printUsage();
      return 2;
    }
  }

  console.log(JSON.stringify(result, null, 2));
  return result.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runCli(process.argv.slice(2));
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkRouting,
  checkSeparation,
  checkCoverage,
  checkKnowledgeExpiry,
  exportTestCasesToCsv,
  auditTicket,
  runCli,
} from './qa-gate.mjs';
import { initWorkspace } from './init-workspace.mjs';

const KIT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('QA Gate Enforcement Suite (GATE-01 .. GATE-21)', () => {
  it('GATE-01: checkSeparation passes for distinct producer and qa-verifier sessions', () => {
    const res = checkSeparation({
      producerSession: 'sess-exec-101',
      verifierSession: 'sess-verify-202',
      producerAgent: 'qa-executor',
      verifierAgent: 'qa-verifier',
    });

    assert.equal(res.ok, true);
    assert.equal(res.code, 'OK');
    assert.deepEqual(res.errors, []);
  });

  it('GATE-02: checkSeparation rejects SELF_REVIEW on same session, same agent, or non-verifier', () => {
    const sameSession = checkSeparation({
      producerSession: 'sess-shared-01',
      verifierSession: 'sess-shared-01',
      producerAgent: 'qa-executor',
      verifierAgent: 'qa-verifier',
    });
    assert.equal(sameSession.ok, false);
    assert.equal(sameSession.code, 'SELF_REVIEW');

    const sameAgent = checkSeparation({
      producerSession: 'sess-1',
      verifierSession: 'sess-2',
      producerAgent: 'qa-verifier',
      verifierAgent: 'qa-verifier',
    });
    assert.equal(sameAgent.ok, false);
    assert.equal(sameAgent.code, 'SELF_REVIEW');

    const wrongVerifier = checkSeparation({
      producerSession: 'sess-1',
      verifierSession: 'sess-2',
      producerAgent: 'qa-executor',
      verifierAgent: 'qa-chief',
    });
    assert.equal(wrongVerifier.ok, false);
    assert.equal(wrongVerifier.code, 'SELF_REVIEW');
  });

  it('GATE-03: checkCoverage computes exact ratios and allows READY when V === N > 0', () => {
    const res = checkCoverage({
      n: 20,
      d: 20,
      a: 14,
      v: 20,
      va: 14,
      verdict: 'READY',
    });

    assert.equal(res.ok, true);
    assert.equal(res.verdict, 'READY');
    assert.equal(res.metrics.dOverN, '100.0%');
    assert.equal(res.metrics.aOverN, '70.0%');
    assert.equal(res.metrics.vOverN, '100.0%');
    assert.equal(res.metrics.vaOverA, '100.0%');
  });

  it('GATE-04: checkCoverage blocks READY when V < N but allows BLOCKED / READY WITH RISKS', () => {
    const blockedReady = checkCoverage({
      n: 20,
      d: 20,
      a: 14,
      v: 16,
      va: 12,
      verdict: 'READY',
    });
    assert.equal(blockedReady.ok, false);
    assert.ok(blockedReady.errors.some((e) => e.includes('READY_BLOCKED')));

    const honestBlocked = checkCoverage({
      n: 20,
      d: 20,
      a: 14,
      v: 16,
      va: 12,
      verdict: 'BLOCKED',
    });
    assert.equal(honestBlocked.ok, true);
    assert.equal(honestBlocked.metrics.vOverN, '80.0%');
    assert.equal(honestBlocked.metrics.vaOverA, '85.7%');
  });

  it('GATE-05: checkCoverage returns N/A (never 100%) on zero denominators and blocks READY when N === 0', () => {
    const zeroScopeReady = checkCoverage({
      n: 0,
      d: 0,
      a: 0,
      v: 0,
      va: 0,
      verdict: 'READY',
    });
    assert.equal(zeroScopeReady.ok, false);
    assert.equal(zeroScopeReady.metrics.dOverN, 'N/A');
    assert.equal(zeroScopeReady.metrics.aOverN, 'N/A');
    assert.equal(zeroScopeReady.metrics.vOverN, 'N/A');
    assert.equal(zeroScopeReady.metrics.vaOverA, 'N/A');
    assert.ok(zeroScopeReady.errors.some((e) => e.includes('READY_BLOCKED')));

    const zeroAutoValid = checkCoverage({
      n: 5,
      d: 5,
      a: 0,
      v: 5,
      va: 0,
      verdict: 'READY',
    });
    assert.equal(zeroAutoValid.ok, true);
    assert.equal(zeroAutoValid.metrics.vaOverA, 'N/A');
  });

  it('GATE-06: checkCoverage rejects mathematical invariant cheating (VA > A, VA > V, D > N)', () => {
    const vaExceedsA = checkCoverage({ n: 10, d: 10, a: 4, v: 8, va: 5 });
    assert.equal(vaExceedsA.ok, false);
    assert.ok(vaExceedsA.errors.some((e) => e.includes('va (5)')));

    const vaExceedsV = checkCoverage({ n: 10, d: 10, a: 8, v: 4, va: 5 });
    assert.equal(vaExceedsV.ok, false);
    assert.ok(vaExceedsV.errors.some((e) => e.includes('va <= v')));

    const dExceedsN = checkCoverage({ n: 10, d: 12, a: 5, v: 5, va: 5 });
    assert.equal(dExceedsN.ok, false);
  });

  it('GATE-07: checkKnowledgeExpiry passes when all KNOWLEDGE.md rows have valid unexpired ISO dates', () => {
    const md = `# MiniShop Knowledge Base

| ID | Module | Statement | Source | Verified Date | Re-verify Method | Expiry | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`K-001\` | Checkout | Voucher stacks max 1 promo + 1 free-ship | Ticket MS-182 | \`2026-04-01\` | Run promo API suite | \`2026-07-01\` | \`ACTIVE\` |
| \`K-002\` | SupportBot | Vector index syncs every 6 hours | sync-kb.yaml | \`2026-05-01\` | Check cron config | \`2026-08-01\` | \`ACTIVE\` |
`;

    const res = checkKnowledgeExpiry(md, '2026-06-15');
    assert.equal(res.ok, true);
    assert.equal(res.checkedRows, 2);
    assert.equal(res.valid.length, 2);
    assert.equal(res.expired.length, 0);
    assert.equal(res.missingOrInvalid.length, 0);
  });

  it('GATE-08: checkKnowledgeExpiry catches expired rows and missing or invalid ISO dates', () => {
    const md = `# Wallet ABC Knowledge Base

| ID | Module | Statement | Source | Verified Date | Re-verify Method | Expiry | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`K-010\` | Webhook | Backoff retries 5s/30s/120s | webhook.ts | \`2026-01-10\` | Inspect constant | \`2026-04-10\` | \`EXPIRED\` |
| \`K-011\` | Gateway | Staging limit 60 req/min | gateway.yaml | \`2026-05-01\` | Check config | \`TBD\` | \`ACTIVE\` |
| \`K-012\` | Ledger | Rounding uses Math.floor | ledger.ts | \`2026-05-01\` | Run unit tests | \`2026-02-30\` | \`ACTIVE\` |
| \`K-013\` | SupportBot | Refund cap is 500k VND | policy.ts | \`2026-05-10\` | Run red-team check | \`2026-09-10\` | \`ACTIVE\` |
`;

    const res = checkKnowledgeExpiry(md, '2026-06-15');
    assert.equal(res.ok, false);
    assert.equal(res.checkedRows, 4);
    assert.equal(res.valid.length, 1);
    assert.equal(res.expired.length, 1);
    assert.equal(res.expired[0].id, 'K-010');
    assert.equal(res.missingOrInvalid.length, 2);
    assert.deepEqual(
      res.missingOrInvalid.map((r) => r.id),
      ['K-011', 'K-012'],
    );
  });

  it('GATE-09: checkRouting catches broken routing config (canVerifyOwnWork=true, missing stages/charter/skill)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-gate-fixture-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'config'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'config', 'agent-routing.json'),
        JSON.stringify({
          agents: {
            'qa-executor': {
              charter: './agents/missing.md',
              canVerifyOwnWork: true,
              skills: ['nonexistent-skill'],
            },
          },
          stages: {
            '01-analyze-and-design': {
              primary: 'qa-executor',
              writer: 'ghost-agent',
              reviewers: ['ghost-reviewer'],
            },
          },
        }),
      );

      const res = checkRouting(tmpDir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('canVerifyOwnWork === false')));
      assert.ok(res.errors.some((e) => e.includes('charter file not found')));
      assert.ok(res.errors.some((e) => e.includes('nonexistent-skill')));
      assert.ok(res.errors.some((e) => e.includes('Missing canonical stage "02-execute-and-audit"')));
      assert.ok(res.errors.some((e) => e.includes('unknown writer agent "ghost-agent"')));
      assert.ok(res.errors.some((e) => e.includes('unknown reviewer agent "ghost-reviewer"')));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('GATE-10: checkRouting validates the live testing-with-ai kit directory', () => {
    const res = checkRouting(KIT_ROOT);
    assert.equal(
      res.ok,
      true,
      `Live checkRouting failed:\n${res.errors.join('\n')}`,
    );
    assert.equal(res.summary.agentCount, 5);
    assert.equal(res.summary.stageCount, 4);
    assert.ok(res.summary.skillCount >= 12, `Expected >= 12 verified skills, got ${res.summary.skillCount}`);
  });

  it('GATE-11: exportTestCasesToCsv outputs UTF-8 BOM CSV with Vietnamese text and RFC-4180 quoting', () => {
    const md = `# Stage 01 Plan & Cases (MiniShop)

## Test Cases

| TC-ID | Trace | Priority | Scenario | Expected Result & Oracle |
| :--- | :--- | :--- | :--- | :--- |
| \`TC-001\` | \`A1\` | \`P1\` | Áp mã giảm giá 10%, đơn hàng 200,000 VND | API trả 200 OK, "discount_amount" = 20,000; DB khớp ledger |
| \`TC-002\` | \`A2\` | \`P1\` | Đơn 199,999 VND (dưới ngưỡng tối thiểu) | API trả 422; giỏ hàng không thay đổi |
`;

    const res = exportTestCasesToCsv(md);
    assert.equal(res.ok, true);
    assert.equal(res.rowCount, 2);
    assert.equal(res.csv.startsWith('\uFEFF'), true, 'CSV must start with UTF-8 BOM');

    const body = res.csv.slice(1);
    const lines = body.trimEnd().split('\r\n');
    assert.equal(lines.length, 3);
    assert.equal(lines[0], 'TC-ID,Trace,Priority,Scenario,Expected Result & Oracle');
    assert.equal(
      lines[1],
      'TC-001,A1,P1,"Áp mã giảm giá 10%, đơn hàng 200,000 VND","API trả 200 OK, ""discount_amount"" = 20,000; DB khớp ledger"',
    );
    assert.equal(
      lines[2],
      'TC-002,A2,P1,"Đơn 199,999 VND (dưới ngưỡng tối thiểu)",API trả 422; giỏ hàng không thay đổi',
    );
  });

  it('GATE-12: exportTestCasesToCsv neutralizes CSV formula injection (=, +, -, @) and rejects missing table', () => {
    const md = `| Case ID | Input Payload | Owner | Notes |
| :--- | :--- | :--- | :--- |
| \`TC-SEC-01\` | \`=SUM(A1:A2)\` | @qa-team | +84901234567 |
| \`TC-SEC-02\` | -500 | qa-executor | Normal value |
`;

    const res = exportTestCasesToCsv(md);
    assert.equal(res.ok, true);
    assert.equal(res.rowCount, 2);

    const lines = res.csv.slice(1).trimEnd().split('\r\n');
    assert.equal(lines[1], "TC-SEC-01,'=SUM(A1:A2),'@qa-team,'+84901234567");
    assert.equal(lines[2], "TC-SEC-02,'-500,qa-executor,Normal value");

    const noTable = exportTestCasesToCsv('# Plan without any test case table\n\nJust notes.');
    assert.equal(noTable.ok, false);
    assert.ok(noTable.errors.length > 0);
  });

  it('GATE-13: checkCoverage rejects A > D invariant violation', () => {
    const res = checkCoverage({ n: 10, d: 6, a: 8, v: 6, va: 6 });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('a <= d')));
  });

  it('GATE-14: checkCoverage blocks READY/PASS when failed > 0 (even if V === N) and blocks PARTIAL on P0/P1 failures', () => {
    const fakeReady = checkCoverage({ n: 8, d: 8, a: 8, v: 8, va: 8, failed: 1, p1Failed: 1, verdict: 'READY' });
    assert.equal(fakeReady.ok, false);
    assert.ok(fakeReady.errors.some((e) => e.includes('READY_BLOCKED')));

    const fakePartial = checkCoverage({ n: 8, d: 8, a: 8, v: 8, va: 8, failed: 1, p1Failed: 1, verdict: 'PARTIAL' });
    assert.equal(fakePartial.ok, false);
    assert.ok(fakePartial.errors.some((e) => e.includes('HIGH_PRIORITY_FAIL_BLOCKED')));

    const honestFail = checkCoverage({ n: 8, d: 8, a: 8, v: 7, va: 7, failed: 1, p1Failed: 1, verdict: 'FAIL' });
    assert.equal(honestFail.ok, true);
    assert.equal(honestFail.verdict, 'FAIL');
  });

  it('GATE-15: exportTestCasesToCsv strips inline Markdown backticks and bold markers cleanly', () => {
    const md = `| Case ID | Scenario | Expected |
| :--- | :--- | :--- |
| \`TC-01\` | Call \`POST /api/orders\` with **qty=1** | Returns \`201\` and **balanced=true** |
`;
    const res = exportTestCasesToCsv(md);
    assert.equal(res.ok, true);
    const lines = res.csv.slice(1).trimEnd().split('\r\n');
    assert.equal(lines[1], 'TC-01,Call POST /api/orders with qty=1,Returns 201 and balanced=true');
  });

  function createSampleTicket(overrides = {}) {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ticket-audit-'));
    fs.mkdirSync(path.join(tmpDir, 'evidence'), { recursive: true });

    const planMd =
      overrides.planMd ??
      `---
ticket_id: MS-300
stage: 01-analyze-and-design
---

| Case ID | Priority | Automation Decision | Title |
| :--- | :---: | :---: | :--- |
| \`TC-01\` | \`P0\` | \`Automate\` | Checkout voucher happy path |
| \`TC-02\` | \`P1\` | \`Automate\` | Cross-user order access returns 403 |
`;

    const execMd =
      overrides.execMd ??
      `---
ticket_id: MS-300
stage: 02-execute-and-audit
producer_session: sess-exec-300
cleanup_performed: ${overrides.cleanupPerformed ?? 'false'}
---

| Case ID | Mode | Exec Status | Evidence Path |
| :--- | :---: | :---: | :--- |
| \`TC-01\` | \`Auto\` | \`PASS\` | \`evidence/PAR-API-evd.jsonl\` |
| \`TC-02\` | \`Auto\` | \`PASS\` | \`evidence/PAR-API-evd.jsonl\` |
`;

    const jsonl =
      overrides.jsonl ??
      [
        JSON.stringify({ caseId: 'TC-01', buildSha: 'abc1234', status: 'PASS', responseStatus: 201, responseBody: '{"ok":true}' }),
        JSON.stringify({ caseId: 'TC-02', buildSha: 'abc1234', status: 'PASS', responseStatus: 403, responseBody: '{"error":"forbidden"}' }),
      ].join('\n') + '\n';

    const verdictMd =
      overrides.verdictMd ??
      `---
ticket_id: MS-300
stage: 03-verify-and-report
producer_agent: qa-executor
producer_session: ${overrides.producerSession ?? 'sess-exec-300'}
verifier_agent: qa-verifier
verifier_session: ${overrides.verifierSession ?? 'sess-verify-300'}
verdict: ${overrides.verdict ?? 'READY'}
---

| Case ID | Priority | Mode | Verify Status |
| :--- | :---: | :---: | :---: |
| \`TC-01\` | \`P0\` | \`Auto\` | \`${overrides.tc1Verify ?? 'VERIFIED-PASS'}\` |
| \`TC-02\` | \`P1\` | \`Auto\` | \`${overrides.tc2Verify ?? 'VERIFIED-PASS'}\` |
`;

    fs.writeFileSync(path.join(tmpDir, '01-plan-and-cases.md'), planMd, 'utf8');
    fs.writeFileSync(path.join(tmpDir, '02-execution-evidence.md'), execMd, 'utf8');
    if (overrides.skipEvidenceFile !== true) {
      fs.writeFileSync(path.join(tmpDir, 'evidence', 'PAR-API-evd.jsonl'), jsonl, 'utf8');
    }
    if (overrides.skipVerdict !== true) {
      fs.writeFileSync(path.join(tmpDir, '03-verdict-report.md'), verdictMd, 'utf8');
    }
    return tmpDir;
  }

  it('GATE-16: auditTicket passes on a valid complete ticket directory with real disk evidence', () => {
    const dir = createSampleTicket();
    try {
      const res = auditTicket(dir);
      assert.equal(res.ok, true, `Unexpected errors: ${res.errors.join('; ')}`);
      assert.equal(res.summary.plannedCases, 2);
      assert.equal(res.summary.executedCases, 2);
      assert.equal(res.summary.evidenceFilesVerified, 1);
      assert.equal(res.summary.jsonlRecordsChecked, 2);
      assert.equal(res.summary.verifiedCases, 2);
      assert.equal(res.summary.verdict, 'READY');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('GATE-17: auditTicket rejects premature cleanup (cleanup_performed=true) and missing Stage 02 Case ID', () => {
    const dirCleanup = createSampleTicket({ cleanupPerformed: 'true' });
    const dirDropped = createSampleTicket({
      execMd: `---
cleanup_performed: false
---
| Case ID | Mode | Exec Status | Evidence Path |
| :--- | :---: | :---: | :--- |
| \`TC-01\` | \`Auto\` | \`PASS\` | \`evidence/PAR-API-evd.jsonl\` |
`,
      skipVerdict: true,
    });
    try {
      const res1 = auditTicket(dirCleanup);
      assert.equal(res1.ok, false);
      assert.ok(res1.errors.some((e) => e.includes('PREMATURE_CLEANUP')));

      const res2 = auditTicket(dirDropped);
      assert.equal(res2.ok, false);
      assert.ok(res2.errors.some((e) => e.includes('CASE_ID_MISSING_IN_STAGE02')));
    } finally {
      fs.rmSync(dirCleanup, { recursive: true, force: true });
      fs.rmSync(dirDropped, { recursive: true, force: true });
    }
  });

  it('GATE-18: auditTicket rejects non-existent evidence file on disk and phantom JSONL records lacking raw payload', () => {
    const dirMissingFile = createSampleTicket({ skipEvidenceFile: true, skipVerdict: true });
    const dirPhantomJsonl = createSampleTicket({
      jsonl: JSON.stringify({ caseId: 'TC-01', buildSha: 'abc1234', status: 'PASS', noLeak: true }) + '\n',
      skipVerdict: true,
    });
    try {
      const res1 = auditTicket(dirMissingFile);
      assert.equal(res1.ok, false);
      assert.ok(res1.errors.some((e) => e.includes('MISSING_EVIDENCE_FILE')));

      const res2 = auditTicket(dirPhantomJsonl);
      assert.equal(res2.ok, false);
      assert.ok(res2.errors.some((e) => e.includes('PHANTOM_JSONL_RECORD')));
    } finally {
      fs.rmSync(dirMissingFile, { recursive: true, force: true });
      fs.rmSync(dirPhantomJsonl, { recursive: true, force: true });
    }
  });

  it('GATE-19: auditTicket rejects SELF_REVIEW sessions and dishonest READY verdict when a case is VERIFIED-FAIL or UNVERIFIED', () => {
    const dirSelfReview = createSampleTicket({
      producerSession: 'sess-same-999',
      verifierSession: 'sess-same-999',
    });
    const dirFakeReady = createSampleTicket({
      tc2Verify: 'VERIFIED-FAIL',
      verdict: 'READY',
    });
    try {
      const res1 = auditTicket(dirSelfReview);
      assert.equal(res1.ok, false);
      assert.ok(res1.errors.some((e) => e.includes('SELF_REVIEW')));

      const res2 = auditTicket(dirFakeReady);
      assert.equal(res2.ok, false);
      assert.ok(res2.errors.some((e) => e.includes('READY_BLOCKED')));
    } finally {
      fs.rmSync(dirSelfReview, { recursive: true, force: true });
      fs.rmSync(dirFakeReady, { recursive: true, force: true });
    }
  });

  it('GATE-20: initWorkspace scaffolds a clean 4-file workspace with ticket folder and valid KNOWLEDGE.md', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ws-init-'));
    try {
      const res = initWorkspace({
        project: 'ShopDemo',
        targetDir: tmpDir,
        tool: 'antigravity',
        prefix: 'SD',
        ticket: 'SD-101',
      });
      assert.equal(res.ok, true);
      assert.ok(fs.existsSync(path.join(tmpDir, 'PROJECT.md')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'KNOWLEDGE.md')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'LOG.md')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'TICKET-TEMPLATE.md')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'tickets', 'SD-101', 'RUN.md')));

      const projectMd = fs.readFileSync(path.join(tmpDir, 'PROJECT.md'), 'utf8');
      assert.ok(projectMd.includes('`shopdemo`'));
      assert.ok(projectMd.includes('`SD-`'));

      const kbRes = checkKnowledgeExpiry(fs.readFileSync(path.join(tmpDir, 'KNOWLEDGE.md'), 'utf8'), '2026-04-01');
      assert.equal(kbRes.ok, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('GATE-21: audit-ticket CLI returns exit code 0 for valid ticket dir and 1 for broken ticket dir', () => {
    const okDir = createSampleTicket();
    const badDir = createSampleTicket({ cleanupPerformed: 'true' });
    const origLog = console.log;
    console.log = () => {};
    try {
      assert.equal(runCli(['audit-ticket', okDir]), 0);
      assert.equal(runCli(['audit-ticket', badDir]), 1);
    } finally {
      console.log = origLog;
      fs.rmSync(okDir, { recursive: true, force: true });
      fs.rmSync(badDir, { recursive: true, force: true });
    }
  });
});

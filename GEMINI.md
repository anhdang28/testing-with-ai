# Google Antigravity Instructions — `testing-with-ai` QA Agent Kit

Read and enforce [RULES.md](./RULES.md) and [config/agent-routing.json](./config/agent-routing.json) before starting any QA task.

## Startup Protocol
1. Run Step 0 Pre-Flight Resource & `.env`/Repo Intake (`qa-chief`, heavy tier) before handing off to `qa-executor`.
2. Route project context strictly via the project's `INDEX.md` (load order: `CONTEXT.md → RULES.md → KNOWLEDGE.md → DATA.md → OPEN-QUESTIONS.md → HISTORY.md`).
3. Enforce strict Separation of Duties: `qa-verifier` MUST run in an isolated session (`scripts/qa-gate.mjs check-separation`).
4. On any `FAIL` in Stage 02, invoke `qa-reviewer-debugger` immediately to confirm `CONFIRMED Product Bug`, generate `bugs/BUG-XX.html`, and ask the Human before creating or commenting on Jira.
5. Never mutate Jira, open GitHub PRs, or write long-term memory (`KNOWLEDGE.md` / `RULES.md`) before explicit Human Gate approval.

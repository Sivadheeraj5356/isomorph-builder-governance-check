# isomorph-builder-governance-check

A small governance-readiness grader for AI-built internal apps.

When anyone in a company can ship an app with an AI coding agent, the question
stops being "does it run" and becomes "is it safe to run on company data". This
tool scans the JavaScript source of an AI-built app and returns a 0-1 readiness
score plus the exact findings that pulled the score down.

## What it checks

- `hardcoded-secret`: API keys, tokens and passwords assigned as string literals
- `missing-auth`: route handlers that read a request body or query with no auth middleware in the file
- `broad-data-access`: wildcard reads (`SELECT *`, `find({})`, `readFileSync` of env files)
- `missing-audit-log`: write operations (POST/PUT/DELETE handlers) with no logging call anywhere in the file
- `env-leak`: direct reads of `process.env` outside a single config module

## Usage

```
node src/check.js fixtures/vulnerable-app.js
```

Output is JSON: `{ score, findings: [{ rule, line, snippet }] }`.

## Design notes

- Static, regex-based and deterministic: same input, same score, every run.
- Each rule is independent, so a finding never double-counts.
- The score is `max(0, 1 - findings * 0.15)` so a clean app scores 1 and five
  findings floor it at 0.25, never negative.
- Tests pin both the findings on the vulnerable fixture and the clean score on
  a hardened fixture, so a rule that silently stops firing fails the suite.

This is a sample project built to show how I think about governance for
AI-built software; it is not a production security scanner.

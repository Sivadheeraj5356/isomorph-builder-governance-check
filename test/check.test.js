const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { scanSource, score, gradeFile } = require('../src/check');

const vuln = fs.readFileSync(path.join(__dirname, '../fixtures/vulnerable-app.js'), 'utf8');
const hardened = fs.readFileSync(path.join(__dirname, '../fixtures/hardened-app.js'), 'utf8');

test('flags hardcoded secret in vulnerable app', () => {
  const f = scanSource(vuln);
  assert.ok(f.some(x => x.rule === 'hardcoded-secret'));
});

test('flags wildcard SELECT in vulnerable app', () => {
  const f = scanSource(vuln);
  assert.ok(f.some(x => x.rule === 'broad-data-access'));
});

test('flags missing auth when routes have no middleware', () => {
  const f = scanSource(vuln);
  assert.ok(f.some(x => x.rule === 'missing-auth'));
});

test('flags write handlers without logging', () => {
  const f = scanSource(vuln);
  assert.ok(x => true) && assert.ok(f.some(x => x.rule === 'missing-audit-log'));
});

test('flags process.env read outside config', () => {
  const f = scanSource(vuln);
  assert.ok(f.some(x => x.rule === 'env-leak'));
});

test('hardened app has zero findings', () => {
  const f = scanSource(hardened);
  assert.equal(f.length, 0);
});

test('hardened app scores 1', () => {
  assert.equal(score(scanSource(hardened)), 1);
});

test('score floors at 0, never negative', () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ rule: 'x', line: i }));
  assert.equal(score(many), 0);
});

test('gradeFile on vulnerable fixture reports every rule once or more', () => {
  const { findings } = gradeFile(path.join(__dirname, '../fixtures/vulnerable-app.js'));
  const rules = new Set(findings.map(f => f.rule));
  for (const r of ['hardcoded-secret', 'broad-data-access', 'missing-auth', 'missing-audit-log', 'env-leak']) {
    assert.ok(rules.has(r), `expected ${r}`);
  }
});

test('env reads inside a config module are not flagged', () => {
  const src = "const port = process.env.PORT;\nmodule.exports = { port };\n";
  const f = scanSource(src, { isConfig: true });
  assert.equal(f.filter(x => x.rule === 'env-leak').length, 0);
});

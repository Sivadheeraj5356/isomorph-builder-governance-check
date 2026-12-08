#!/usr/bin/env node
// Governance-readiness grader for AI-built internal apps.
const fs = require('fs');

const RULES = [
  {
    id: 'hardcoded-secret',
    re: /(api[_-]?key|secret|token|password)\s*[:=]\s*['"][^'"]{8,}['"]/i,
    message: 'Secret-looking value assigned as a string literal',
  },
  {
    id: 'broad-data-access',
    re: /SELECT \*|\.find\(\s*\{\s*\}\s*\)|readFileSync\([^)]*\.env/,
    message: 'Unscoped data read',
  },
  {
    id: 'env-leak',
    re: /process\.env\.[A-Z_]+/,
    message: 'process.env read outside a config module',
  },
];

function scanSource(source, { isConfig = false } = {}) {
  const findings = [];
  const lines = source.split('\n');
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      if (isConfig && rule.id === 'env-leak') continue;
      if (rule.re.test(line)) {
        findings.push({ rule: rule.id, line: i + 1, snippet: line.trim().slice(0, 80) });
      }
    }
  });
  const hasRoutes = /\.(get|post|put|delete)\(\s*['"]/.test(source);
  const hasAuth = /auth|requireUser|verifyToken|session/i.test(source);
  if (hasRoutes && !hasAuth) {
    findings.push({ rule: 'missing-auth', line: 1, snippet: 'route handlers without auth middleware' });
  }
  const hasWrites = /\.(post|put|delete)\(\s*['"]/.test(source);
  const hasLogging = /console\.(log|info)|logger\.|audit/i.test(source);
  if (hasWrites && !hasLogging) {
    findings.push({ rule: 'missing-audit-log', line: 1, snippet: 'write handlers without any logging' });
  }
  return findings;
}

function score(findings) {
  return Math.max(0, 1 - findings.length * 0.15);
}

function gradeFile(path) {
  const source = fs.readFileSync(path, 'utf8');
  const isConfig = /config/i.test(path);
  const findings = scanSource(source, { isConfig });
  return { score: score(findings), findings };
}

module.exports = { scanSource, score, gradeFile };

if (require.main === module) {
  const target = process.argv[2];
  if (!target) {
    console.error('usage: node src/check.js <file>');
    process.exit(1);
  }
  console.log(JSON.stringify(gradeFile(target), null, 2));
}

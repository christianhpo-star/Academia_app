const fs = require('node:fs');
const assert = require('node:assert/strict');
const css = fs.readFileSync('styles.css','utf8');
const brands = [...css.matchAll(/--brand\s*:\s*([^;}]+)/g)];
assert.ok(brands.length && brands.every(m => m[1].trim() === '#990000'), 'Use o vinho DVC nos temas do FORJA');
for (const file of ['styles.css','unilateral-workout.css','index.html']) {
  assert.doesNotMatch(fs.readFileSync(file,'utf8'), /#(?:F2797D|A61E22|BA292D|C95B5D|B95255)\b|--brand-light\b/i, file);
}
console.log('PASS — vinho DVC');

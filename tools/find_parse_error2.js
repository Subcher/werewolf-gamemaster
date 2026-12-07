const fs = require('fs');
const vm = require('vm');
const path = require('path');
const file = path.resolve(__dirname, '..', 'app.js');
const s = fs.readFileSync(file, 'utf8');
const lines = s.split('\n');
let lo = 1, hi = lines.length, bad = null;
while (lo <= hi) {
  const mid = Math.floor((lo + hi) / 2);
  const chunk = lines.slice(0, mid).join('\n');
  try {
    new vm.Script(chunk, { filename: 'prefix.js' });
    // compiles
    lo = mid + 1;
  } catch (e) {
    bad = mid;
    hi = mid - 1;
  }
}
if (!bad) {
  console.log('No parse error detected in prefixes');
} else {
  console.log('First failing prefix ends at line', bad);
  const start = Math.max(1, bad - 10);
  const end = Math.min(lines.length, bad + 10);
  for (let i = start; i <= end; i++) {
    const mark = (i === bad) ? '>>' : '  ';
    console.log(mark, i.toString().padStart(4), lines[i - 1]);
  }
}

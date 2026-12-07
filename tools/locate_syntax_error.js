const fs = require('fs');
const path = require('path');
const file = path.resolve(__dirname, '..', 'app.js');
const s = fs.readFileSync(file,'utf8');
const lines = s.split('\n');
for(let i=1;i<=lines.length;i++){
  const chunk = lines.slice(0,i).join('\n');
  try {
    new Function(chunk);
  } catch(e) {
    console.log('Error compiling prefix ending at line', i, '->', e && e.message);
    // print context
    const start = Math.max(1, i-5);
    const end = Math.min(lines.length, i+2);
    for(let j=start;j<=end;j++){
      const mark = (j===i)?'>>':'  ';
      console.log(mark, j.toString().padStart(4), lines[j-1]);
    }
    process.exit(0);
  }
}
console.log('No syntax error detected by new Function (surprising)');

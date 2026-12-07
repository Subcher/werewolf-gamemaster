const fs = require('fs');
const path = require('path');
const file = path.resolve(__dirname, '..', 'app.js');
const s = fs.readFileSync(file, 'utf8');
let inS=false,inD=false,inB=false; // single, double, backtick
let lastOpenS=null,lastOpenD=null,lastOpenB=null;
const lines = s.split('\n');
for(let i=0;i<lines.length;i++){
  const line = lines[i];
  for(let j=0;j<line.length;j++){
    const ch = line[j];
    if(ch === '\\') { j++; continue; }
    if(ch === "'" && !inD && !inB){ inS = !inS; if(inS) lastOpenS = {line: i+1, col: j+1}; else lastOpenS = null; continue; }
    if(ch === '"' && !inS && !inB){ inD = !inD; if(inD) lastOpenD={line:i+1,col:j+1}; else lastOpenD=null; continue; }
    if(ch === '`' && !inS && !inD){ inB = !inB; if(inB) lastOpenB={line:i+1,col:j+1}; else lastOpenB=null; continue; }
  }
}
console.log('single open?', inS, lastOpenS);
console.log('double open?', inD, lastOpenD);
console.log('backtick open?', inB, lastOpenB);

// Now check parens/brackets ignoring strings
let stack=[];
let inS2=false,inD2=false,inB2=false;
for(let i=0;i<lines.length;i++){
  const line = lines[i];
  for(let j=0;j<line.length;j++){
    const ch=line[j];
    if(ch==='\\'){ j++; continue; }
    if(ch==="'" && !inD2 && !inB2){ inS2=!inS2; continue; }
    if(ch==='"' && !inS2 && !inB2){ inD2=!inD2; continue; }
    if(ch==='`' && !inS2 && !inD2){ inB2=!inB2; continue; }
    if(inS2||inD2||inB2) continue;
    if(ch==='('||ch==='['||ch==='{') stack.push({ch, line:i+1, col:j+1});
    if(ch===')'||ch===']'||ch==='}'){
      if(!stack.length){ console.log('Unmatched closing', ch, 'at', i+1, j+1); process.exit(0); }
      const top=stack[stack.length-1];
      const match=(top.ch==='('&&ch===')')||(top.ch==='['&&ch===']')||(top.ch==='{'&&ch==='}');
      if(match) stack.pop(); else { console.log('Mismatched', top, 'with', ch, 'at', i+1, j+1); process.exit(0);}    }
  }
}
if(stack.length) console.log('Unclosed tokens first:', stack[0]); else console.log('All balanced');

const fs = require('fs');
const path = require('path');
const file = path.resolve(__dirname, '..', 'app.js');
const s = fs.readFileSync(file, 'utf8');
console.log('length', s.length);
const lines = s.split('\n');
console.log('lines', lines.length);
function inspectRange(startLine, endLine) {
  for(let i=startLine-1;i<endLine && i<lines.length;i++){
    console.log((i+1).toString().padStart(4, ' ')+': '+lines[i]);
  }
}
inspectRange(1300, 1400);

// Simple balance check ignoring escaped quotes inside strings
const stack=[];
let inS=false,inD=false,inB=false;
for(let i=0;i<s.length;i++){
  const ch = s[i];
  if(ch==='\\') { i++; continue; }
  if(!inD && !inB && ch==="'") { inS = !inS; continue; }
  if(!inS && !inB && ch==='"') { inD = !inD; continue; }
  if(!inS && !inD && ch==='`') { inB = !inB; continue; }
  if(inS||inD||inB) continue;
  if(ch==='('||ch==='['||ch==='{') stack.push({ch,line: s.slice(0,i).split('\n').length, col: i});
  if(ch===')'||ch===']'||ch==='}'){
    if(!stack.length){ console.log('Unmatched closing', ch, 'at index', i); break; }
    const top = stack[stack.length-1];
    const match = (top.ch==='('&&ch===')')||(top.ch==='['&&ch===']')||(top.ch==='{'&&ch==='}');
    if(match) stack.pop(); else { console.log('Mismatched', top, 'with', ch, 'at', i); break; }
  }
}
if(stack.length) console.log('Unclosed tokens count', stack.length, 'first', stack[0]); else console.log('All balanced ignoring strings');

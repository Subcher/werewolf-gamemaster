const fs = require('fs');
const path = require('path');
const file = path.resolve(__dirname, '..', 'app.js');
const s = fs.readFileSync(file, 'utf8');
let stack = [];
let inS=false,inD=false,inB=false; // single,dbl,backtick
let line=1,col=0;
for(let i=0;i<s.length;i++){
  const ch = s[i];
  col++;
  if(ch==='\n'){ line++; col=0; continue; }
  if(ch==='\\'){ i++; col++; continue; }
  // handle string toggles
  if(ch==="'" && !inD && !inB){ inS=!inS; if(inS) stack.push({t:"'",line,col}); else { // pop last matching
      let idx = stack.map(x=>x.t).lastIndexOf("'"); if(idx!==-1) stack.splice(idx,1);
    } continue; }
  if(ch==='"' && !inS && !inB){ inD=!inD; if(inD) stack.push({t:'"',line,col}); else { let idx=stack.map(x=>x.t).lastIndexOf('"'); if(idx!==-1) stack.splice(idx,1);} continue; }
  if(ch==='`' && !inS && !inD){ inB=!inB; if(inB) stack.push({t:'`',line,col}); else { let idx=stack.map(x=>x.t).lastIndexOf('`'); if(idx!==-1) stack.splice(idx,1);} continue; }
  if(inS||inD||inB) continue;
  if(ch==='('||ch==='['||ch==='{') stack.push({t:ch,line,col});
  else if(ch===')'||ch===']'||ch==='}'){
    if(!stack.length){ console.log('Unmatched closing',ch,'at',line,col); process.exit(0); }
    const top = stack[stack.length-1];
    const match = (top.t==='('&&ch===')')||(top.t==='['&&ch===']')||(top.t==='{'&&ch==='}');
    if(match) stack.pop(); else { console.log('Mismatched',top.t,'with',ch,'at',line,col,'opening at',top.line,top.col); process.exit(0); }
  }
}
if(stack.length){ console.log('Unclosed tokens count',stack.length,'first:',stack[0]); } else console.log('All balanced');

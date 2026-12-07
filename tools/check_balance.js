const fs = require('fs');
const path = require('path');
const file = path.resolve(__dirname, '..', 'app.js');
const s = fs.readFileSync(file, 'utf8');
const stack = [];
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (let j = 0; j < line.length; j++) {
        const ch = line[j];
        if (ch === '\\') { j++; continue; }
        if (ch === '"' || ch === "'" || ch === '`') {
            if (stack.length && stack[stack.length - 1].ch === ch) {
                stack.pop();
            } else {
                stack.push({ ch: ch, line: i + 1, col: j + 1 });
            }
        } else if (ch === '(' || ch === '[' || ch === '{') {
            stack.push({ ch: ch, line: i + 1, col: j + 1 });
        } else if (ch === ')' || ch === ']' || ch === '}') {
            if (!stack.length) {
                console.log('Unmatched closing', ch, 'at', i + 1, j + 1);
                process.exit(0);
            }
            const top = stack[stack.length - 1];
            const match = (top.ch === '(' && ch === ')') || (top.ch === '[' && ch === ']') || (top.ch === '{' && ch === '}');
            if (match) stack.pop(); else {
                console.log('Mismatched', top.ch, 'with', ch, 'at', i + 1, j + 1, 'opening at', top.line, top.col);
                process.exit(0);
            }
        }
    }
}
if (stack.length) {
    console.log('Unclosed tokens total:', stack.length);
    stack.slice(0, 20).forEach((t, idx) => console.log(idx, t));
} else {
    console.log('All tokens balanced');
}

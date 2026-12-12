import fs from 'node:fs'; import path from 'node:path';
const base='plugins/openai/mare-liberum'; const p=JSON.parse(fs.readFileSync(base+'/plugin.json','utf8'));
let refs=[]; const walk=x=>{if(typeof x==='string'&&x.startsWith('./'))refs.push(x);else if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object')Object.values(x).forEach(walk)}; walk(p);
let fail=0; for(const r of refs){const ok=fs.existsSync(path.join(base,r)); console.log(r,ok?'OK':'MISSING'); if(!ok)fail++}
const skill=fs.readFileSync(base+'/skills/mare-first/SKILL.md','utf8');
if(!skill.includes('version: 5.0.0')){console.log('skill version MISSING');fail++}
console.log(fail?`FAIL ${fail}`:'PASS'); process.exit(fail?1:0);

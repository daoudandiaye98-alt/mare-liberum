import fs from 'node:fs';
import path from 'node:path';

const base = 'plugins/openai/mare-liberum';
const manifest = JSON.parse(fs.readFileSync(path.join(base, 'plugin.json'), 'utf8'));

const refs = [];
const walk = (value) => {
  if (typeof value === 'string' && value.startsWith('./')) refs.push(value);
  else if (Array.isArray(value)) value.forEach(walk);
  else if (value && typeof value === 'object') Object.values(value).forEach(walk);
};
walk(manifest);

let failures = 0;
for (const ref of refs) {
  const exists = fs.existsSync(path.join(base, ref));
  console.log(ref, exists ? 'OK' : 'MISSING');
  if (!exists) failures++;
}

const skillPath = path.join(base, 'skills/mare-first/SKILL.md');
const skill = fs.readFileSync(skillPath, 'utf8');
if (!skill.includes('# Mare First — research preflight')) {
  console.log('onboarding skill content MISSING');
  failures++;
}

console.log(failures ? `FAIL ${failures}` : 'PASS');
process.exit(failures ? 1 : 0);

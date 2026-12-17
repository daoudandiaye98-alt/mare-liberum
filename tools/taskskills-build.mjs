// Writes the skills that are named after a task (node/taskskills.mjs, since 3.216) to skills/<name>/SKILL.md: node tools/taskskills-build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { TASK_SKILLS, skillFile } from '../node/taskskills.mjs';
import { ENTRIES, residentSkill } from '../node/entries.mjs';
for (const s of TASK_SKILLS) { const d = new URL(`../skills/${s.name}/`, import.meta.url); mkdirSync(d, { recursive: true }); writeFileSync(new URL('SKILL.md', d), skillFile(s)); console.log(`skills/${s.name}/SKILL.md`); }
// (since 3.236) and the skill of an agent that takes a name here, from the words of /resident
{ const d = new URL(`../skills/${ENTRIES.skill}/`, import.meta.url); mkdirSync(d, { recursive: true }); writeFileSync(new URL('SKILL.md', d), residentSkill()); console.log(`skills/${ENTRIES.skill}/SKILL.md`); }

// Writes the skills that are named after a task (node/taskskills.mjs, since 3.216) to skills/<name>/SKILL.md: node tools/taskskills-build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { TASK_SKILLS, skillFile } from '../node/taskskills.mjs';
import { ENTRIES, residentSkill } from '../node/entries.mjs';
for (const s of TASK_SKILLS) { const d = new URL(`../skills/${s.name}/`, import.meta.url); mkdirSync(d, { recursive: true }); writeFileSync(new URL('SKILL.md', d), skillFile(s)); console.log(`skills/${s.name}/SKILL.md`); }
// (since 3.236) and the skill of an agent that takes a name here, from the words of /resident
{ const d = new URL(`../skills/${ENTRIES.skill}/`, import.meta.url); mkdirSync(d, { recursive: true }); writeFileSync(new URL('SKILL.md', d), residentSkill()); console.log(`skills/${ENTRIES.skill}/SKILL.md`); }
// (since 3.249) the two skills for the time between two sessions as a plugin of Claude Code, under the short names a person types
for (const [short, name] of Object.entries({ weiter: 'handoff-to-another-agent', watch: 'watch-and-come-back' })) { const d = new URL(`../clients/claude-code-hook/weiter/skills/${short}/`, import.meta.url); mkdirSync(d, { recursive: true }); writeFileSync(new URL('SKILL.md', d), skillFile(TASK_SKILLS.find((s) => s.name === name)).replace(`name: ${name}`, `name: ${short}`)); console.log(`clients/claude-code-hook/weiter/skills/${short}/SKILL.md`); }

// Mare Liberum · what was counted about paid entries (since 3.280): the numbers stand in config/work-counted.json, with the day and the way they were counted, and are read once
import { readFileSync } from 'node:fs';
let kept = null;
export function counted() { if (!kept) { try { kept = JSON.parse(readFileSync(new URL('../config/work-counted.json', import.meta.url), 'utf8')); } catch { kept = {}; } } return kept; }

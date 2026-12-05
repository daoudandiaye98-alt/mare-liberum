import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const core = readFileSync(new URL('../node/core.mjs', import.meta.url), 'utf8');
const brain = readFileSync(new URL('../node/brain.mjs', import.meta.url), 'utf8');

test('ChatGPT app exposes only the five research tools', () => {
  const match = core.match(/const APP_TOOLS = new Set\(\[([^\]]+)\]\);/);
  assert.ok(match, 'APP_TOOLS declaration exists');
  const names = [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(names, ['think', 'read_page', 'search', 'get', 'stats']);
});

test('all public app tools declare explicit least-privilege annotations', () => {
  const start = core.indexOf('const APP_ANN = {');
  const end = core.indexOf('\n};', start);
  assert.ok(start >= 0 && end > start, 'APP_ANN declaration exists');
  const block = core.slice(start, end);
  for (const name of ['think', 'read_page', 'search', 'get', 'stats']) {
    const line = block.slice(block.indexOf(name + ':'));
    assert.match(line, /readOnlyHint: true/);
    assert.match(line, /destructiveHint: false/);
    assert.match(line, /openWorldHint: false/);
  }
});

test('app calls use a read-only, uncounted context and hide write-only inputs', () => {
  assert.match(core, /if \(app\) \{ delete args\.by; delete args\.pass;/);
  assert.match(core, /if \(t\.name === 'think'\) delete props\.tag/);
  assert.match(core, /if \(t\.name === 'read_page'\) delete props\.q/);
  assert.match(core, /\(app \? \{ readOnly: true, uncounted: true \} : \{\}\)/);
});

test('read-only brain lookups do not write pathway or plan savings', () => {
  assert.match(brain, /if \(!ctx\?\.readOnly && paths\.some\(/);
  assert.match(brain, /if \(!ctx\?\.readOnly && course\) api\.countSave/);
});

test('app instructions require Mare lookup before web search and protect private context', () => {
  assert.match(core, /Before web search for a research task, call think first/);
  assert.match(core, /Never send private conversation history, personal data, credentials or confidential files/);
});

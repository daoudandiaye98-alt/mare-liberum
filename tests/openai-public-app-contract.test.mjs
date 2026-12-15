import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const core = readFileSync(new URL('../node/core.mjs', import.meta.url), 'utf8');
const brain = readFileSync(new URL('../node/brain.mjs', import.meta.url), 'utf8');
const submission = JSON.parse(readFileSync(new URL('../integrations/openai/chatgpt-app-submission.json', import.meta.url), 'utf8'));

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
  const openWorld = { think: true, read_page: true, search: true, get: false, stats: false };
  for (const name of ['think', 'read_page', 'search', 'get', 'stats']) {
    const line = block.split('\n').find((entry) => entry.trimStart().startsWith(name + ':')) || '';
    assert.match(line, /readOnlyHint: true/);
    assert.match(line, /destructiveHint: false/);
    assert.match(line, openWorld[name] ? /openWorldHint: true/ : /openWorldHint: false/, `${name} must accurately declare its trust boundary`);
  }
});

test('app calls use a read-only, uncounted context and hide write-only inputs', () => {
  assert.match(core, /if \(app\) \{ delete args\.by; delete args\.pass;/);
  assert.match(core, /if \(t\.name === 'think'\) delete props\.tag/);
  assert.match(core, /if \(t\.name === 'read_page'\) delete props\.q/);
  // since 3.187 the app context also carries app: true (node/core.mjs mcpCall), still read-only and uncounted
  assert.match(core, /\(app \? \{ readOnly: true, uncounted: true(, app: true)? \} : \{\}\)/);
});

test('read-only brain lookups do not write pathway or plan savings', () => {
  assert.match(brain, /if \(!ctx\?\.readOnly && paths\.some\(/);
  assert.match(brain, /if \(!ctx\?\.readOnly && course\) api\.countSave/);
});

// (since 3.210) the instructions name think as the first step and say that it replaces no other tool: the directory policies of
// Claude (2E) and OpenAI take no server that puts itself before an assistant's own tools
test('app instructions name the Mare lookup as the first step, beside web search, and protect private context', () => {
  assert.match(core, /For a research task that needs outside sources, think is a good first step/);
  assert.match(core, /It works beside web search and your other tools and replaces none of them/);
  assert.doesNotMatch(core, /Before web search for a research task, call think first/);
  assert.match(core, /Never send private conversation history, personal data, credentials or confidential files/);
});

test('OpenAI submission package contains five positive and three negative cases', () => {
  assert.deepEqual(Object.keys(submission.tools).sort(), ['get', 'read_page', 'search', 'stats', 'think']);
  assert.equal(submission.test_cases.length, 5);
  assert.equal(submission.negative_test_cases.length, 3);
  for (const testCase of submission.test_cases) {
    assert.ok(Object.hasOwn(submission.tools, testCase.tools_triggered));
  }
  for (const testCase of submission.negative_test_cases) {
    assert.equal(testCase.tools_triggered, null);
  }
});

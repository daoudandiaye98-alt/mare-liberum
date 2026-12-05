import OpenAI from "openai";
import { createMareFirstResponse } from "./mare-preflight.mjs";

const input = process.argv.slice(2).join(" ").trim();
const taskFingerprint = process.env.MARE_TASK_FINGERPRINT?.trim();
const model = process.env.OPENAI_MODEL;
const webSearchEnabled = process.env.WEB_SEARCH_ENABLED !== "false";

if (!input || !model) {
  console.error('Usage: OPENAI_MODEL="..." MARE_TASK_FINGERPRINT="generalized task" node mare-research.mjs "your task"');
  process.exit(2);
}
if (webSearchEnabled && !taskFingerprint) {
  console.error("Set MARE_TASK_FINGERPRINT to a short, generalized task description. Do not pass a private prompt or transcript to Mare.");
  process.exit(2);
}

const client = new OpenAI();
const { preflight, response } = await createMareFirstResponse(client, {
  model,
  input,
  taskFingerprint,
  webSearchEnabled,
});

console.log(JSON.stringify({
  mare_preflight: preflight.status,
  mare_paths: preflight.pathCount,
  mare_doors: preflight.doorCount,
  answer: response.output_text,
}, null, 2));

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, "..", "src", "app.js");

function replaceOnce(source, before, after) {
  const start = source.indexOf(before);
  assert.ok(start >= 0 && start === source.lastIndexOf(before), "Contrato do Core mudou: " + before.slice(0, 70));
  return source.replace(before, () => after);
}

function editSection(source, first, next, edit) {
  const start = source.indexOf(first);
  const end = source.indexOf(next, start + first.length);
  assert.ok(start >= 0 && end > start, "Trecho do Core oficial indisponível.");
  return source.slice(0, start) + edit(source.slice(start, end)) + source.slice(end);
}

export function prepareCoreForVisitor(corePath = entry) {
  const reference = JSON.parse(readFileSync(join(here, "BASE_VERIFICADA.json"), "utf8")).coreOficial;
  const original = readFileSync(corePath);
  assert.equal(createHash("sha256").update(original).digest("hex"), reference.sha256,
    "A fonte oficial do Core diverge da referência conferida.");
  let source = original.toString("utf8").replace(/\r\n/g, "\n");

  source = editSection(source, "async function reviewEloHumorResponse_", "function getEloProactiveReasoningPolicy_", part => {
    part = replaceOnce(part, "metrics = null, history = [])", "metrics = null, history = [], transport = {})");
    part = replaceOnce(part, 'await fetch("https://api.openai.com/v1/responses", {',
      'await (transport.fetchImpl || fetch)("https://api.openai.com/v1/responses", {\n' +
      '      ...(transport.signal ? { signal: transport.signal } : {}),');
    return part;
  });
  source = editSection(source, "async function callOpenAiElo_", "export function buildEloSystemPrompt_", part => {
    part = replaceOnce(part, "metrics = null)", "metrics = null, transport = {})");
    part = replaceOnce(part, 'content: [systemPrompt, personalityPrompt].join("\\n\\n")',
      'content: [systemPrompt, personalityPrompt].join("\\n\\n") + (transport.visitorPolicy ? "\\n\\n" + transport.visitorPolicy : "")');
    part = replaceOnce(part, 'await fetch("https://api.openai.com/v1/responses", {',
      'await (transport.fetchImpl || fetch)("https://api.openai.com/v1/responses", {\n' +
      '    ...(transport.signal ? { signal: transport.signal } : {}),');
    part = replaceOnce(part, "answer, env, metrics, payload.history);", "answer, env, metrics, payload.history, transport);");
    return part;
  });
  return source + [
    "",
    "export async function answerEloVisitor_({ message, history }, env, transport) {",
    "  const validated = validateEloChatRequest_({ message, history, context: {",
    '    eloContext: "geral", memoryScope: "CONVERSATION_ONLY"',
    "  } });",
    '  if (!validated.ok) throw new Error("Entrada inválida para a conversa pública.");',
    "  return callOpenAiElo_(validated.payload, env, null, transport);",
    "}",
    ""
  ].join("\n");
}

export async function loadVisitorCore() {
  const source = prepareCoreForVisitor();
  const url = pathToFileURL(entry).href;
  const hook = registerHooks({
    load(moduleUrl, context, next) {
      if (moduleUrl === url) return { format: "module", source, shortCircuit: true };
      return next(moduleUrl, context);
    }
  });
  try {
    const core = await import(url);
    assert.equal(typeof core.answerEloVisitor_, "function");
    return {
      answer: core.answerEloVisitor_,
      sha256CoreVisitante: createHash("sha256").update(source).digest("hex")
    };
  } finally {
    hook.deregister();
  }
}

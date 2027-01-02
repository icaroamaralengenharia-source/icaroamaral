import { site, whatsappUrl } from "./config.mjs?v=20261226-10";
import {
  PUBLIC_CHAT_PATH, VISITOR_ANSWER_LIMIT, VISITOR_HISTORY_LIMIT, VISITOR_MESSAGE_LIMIT, isVisitorHistory
} from "./elo-conversa-contrato.mjs?v=cp176-core-hospedado-1";
import { resolveLisaStore } from "./elo-lisa-loja.mjs?v=a91-lisa-100k-1";

const widget = document.getElementById("eloWidget");
const launcher = document.getElementById("eloLauncher");
const panel = document.getElementById("eloPanel");
const title = document.getElementById("eloTitle");
const closeButton = document.getElementById("eloClose");
const log = document.getElementById("eloMessages");
const form = document.getElementById("eloForm");
const input = document.getElementById("eloInput");
const submit = form.querySelector('button[type="submit"]');
const officeLink = document.getElementById("eloWhatsApp");
const fullscreenLayout = window.matchMedia("(max-width: 899px), (max-height: 599px) and (hover: none) and (pointer: coarse)");
const background = [...document.querySelectorAll(".mar-site-content, .contact-shortcuts")];
let backgroundInert = null;
const panelHistoryKey = "a91EloPanel";
let panelHistoryActive = false;
let pendingHistoryClose = false;
let reopenAfterHistory = false;
const storageKey = "a91-elo-conversa-publica-v1";
const topics = [
  ["Fiscalização e gestão", /fiscal|gestao|acompanh/],
  ["Recuperação estrutural", /estrutur|recupera|reforc|trinca|rachadur/],
  ["Execução de obras", /execuc|executa|construcao|construir/],
  ["Perícias e laudos", /pericia|laudo|judicia|qualidade|conflito|vistoria/],
  ["Projetos e complementares", /arquitet|eletric|hidrossanit|incendio|complementar|habite|regulariza|retrofit|projet|reform/],
  ["Proposta de serviços", /valor|preco|orcamento|custo|quanto|cobram/]
];
let sending = false;
let failedAttempt = null;
let history = loadHistory();
let warmup = null;
let lastWarmup = -Infinity;

function loadHistory() {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
    return isVisitorHistory(value) ? value : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(history));
  } catch {
    // The conversation remains available while this page is open.
  }
}

function updateOfficeLink(unsentMessage = "") {
  const visitorMessages = history.filter(turn => turn.role === "user").map(turn => turn.content);
  if (unsentMessage) visitorMessages.push(unsentMessage);
  const normalized = visitorMessages.join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const requested = topics.filter(([, match]) => match.test(normalized)).map(([name]) => name);
  const summary = ["Olá! Conversei com o ELO no site da " + site.shortName + " e gostaria de falar com o escritório."];
  if (requested.length) summary.push("", "Interesse: " + requested.join(", "));
  if (visitorMessages.length) summary.push("", "Minha solicitação:", ...visitorMessages.slice(-3).map(message => "- " + message));
  officeLink.href = whatsappUrl(summary.join("\n"));
}

function appendMessage(role, text) {
  const message = document.createElement("div");
  message.className = "elo-message";
  message.dataset.speaker = role === "user" ? "visitor" : "elo";
  const name = document.createElement("span");
  name.className = "elo-speaker";
  name.textContent = role === "user" ? "Você" : "ELO";
  const copy = document.createElement("p");
  copy.textContent = text;
  message.append(name, copy);
  log.append(message);
  while (log.querySelectorAll(".elo-message").length > 40) log.querySelector(".elo-message").remove();
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  return message;
}

function renderConversation() {
  log.replaceChildren();
  appendMessage("assistant", "Olá! Sou o ELO da " + site.shortName + ". Como posso ajudar?");
  history.forEach(turn => appendMessage(turn.role, turn.content));
  updateOfficeLink();
}

function warmConversationHost() {
  if (navigator.onLine === false) return;
  if (warmup || performance.now() - lastWarmup < 300000) return;
  lastWarmup = performance.now();
  const health = new URL("/api/health", PUBLIC_CHAT_PATH);
  // Uma tentativa ao abrir, em segundo plano. Nunca bloqueia o envio da pergunta.
  warmup = fetch(health, {
    credentials: "omit", cache: "no-store", redirect: "error",
    headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000)
  }).catch(() => {}).finally(() => { warmup = null; });
}

async function sendMessage() {
  if (sending) return;
  const message = input.value.trim().slice(0, VISITOR_MESSAGE_LIMIT).toWellFormed();
  if (!message) return;
  if (form.contains(document.activeElement)) {
    const readingOnMobile = window.matchMedia("(max-width: 899px), (hover: none), (pointer: coarse)").matches;
    (readingOnMobile ? log : input).focus({ preventScroll: true });
  }
  sending = true;
  form.setAttribute("aria-busy", "true");
  submit.disabled = true;
  input.readOnly = true;
  input.value = "";
  // A retry keeps the original bubble; failures never become AI conversation history.
  const previousFailure = failedAttempt;
  failedAttempt = null;
  const retrying = previousFailure?.message === message;
  if (retrying) previousFailure.failure.remove();
  const visitor = retrying ? previousFailure.visitor : appendMessage("user", message);
  let pending = null;
  let statusTimer = null;
  try {
    let answer = resolveLisaStore(message, history, window.location.pathname);
    if (!answer) {
      if (navigator.onLine === false) throw new Error("offline");
      pending = appendMessage("assistant", "Respondendo…");
      const status = pending.querySelector("p");
      status.setAttribute("role", "status");
      statusTimer = setTimeout(() => {
        status.textContent = "Estou consultando as informações para responder. Aguarde um instante…";
      }, 8000);
      const response = await fetch(PUBLIC_CHAT_PATH, {
        method: "POST", credentials: "omit", cache: "no-store", redirect: "error",
        signal: AbortSignal.timeout(45000),
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ message, history })
      });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("Resposta indisponível.");
      const result = await response.json();
      if (result.ok !== true) throw new Error("Resposta inválida.");
      answer = result.answer;
    }
    if (typeof answer !== "string" || !answer.trim() || answer.length > VISITOR_ANSWER_LIMIT) throw new Error("Resposta inválida.");
    if (pending) {
      pending.querySelector("p").textContent = answer;
      pending.querySelector("p").removeAttribute("role");
    } else appendMessage("assistant", answer);
    history = [...history, { role: "user", content: message }, { role: "assistant", content: answer }]
      .slice(-VISITOR_HISTORY_LIMIT);
    saveHistory();
    updateOfficeLink();
  } catch (error) {
    const failure = pending || appendMessage("assistant", "");
    failure.querySelector("p").textContent = error?.message === "offline"
      ? "Esta pergunta precisa de conexão. Mantive o texto para você tentar novamente ou falar com o escritório pelo WhatsApp."
      : "Não consegui responder agora. Mantive sua pergunta para você tentar novamente ou falar com o escritório pelo WhatsApp.";
    failure.querySelector("p").removeAttribute("role");
    input.value = message;
    failedAttempt = { message, visitor, failure };
    updateOfficeLink(message);
  } finally {
    clearTimeout(statusTimer);
    sending = false;
    form.removeAttribute("aria-busy");
    submit.disabled = false;
    input.readOnly = false;
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  }
}

function syncPanelMode() {
  const fullscreen = !panel.hidden && fullscreenLayout.matches;
  document.documentElement.classList.toggle("elo-fullscreen-open", fullscreen);
  document.body.classList.toggle("elo-fullscreen-open", fullscreen);
  if (fullscreen) {
    panel.setAttribute("aria-modal", "true");
    if (!backgroundInert) backgroundInert = background.map(element => [element, element.inert]);
    background.forEach(element => { element.inert = true; });
  } else {
    panel.removeAttribute("aria-modal");
    backgroundInert?.forEach(([element, wasInert]) => { element.inert = wasInert; });
    backgroundInert = null;
  }
}

function isPanelHistory(state = window.history.state) {
  return state?.[panelHistoryKey]?.version === 1 && state[panelHistoryKey].url === window.location.href;
}

function enterPanelHistory() {
  if (isPanelHistory()) {
    panelHistoryActive = true;
    return;
  }
  if (!fullscreenLayout.matches || pendingHistoryClose) return;
  const state = window.history.state;
  const previous = state && typeof state === "object" && !Array.isArray(state) ? state : {};
  try {
    window.history.pushState({ ...previous, [panelHistoryKey]: { version: 1, url: window.location.href } }, "", window.location.href);
    panelHistoryActive = true;
  } catch {
    // The conversation still works if the browser cannot add a history entry.
  }
}

function syncPanelHistory(state) {
  const reopen = reopenAfterHistory;
  const wasActive = panelHistoryActive;
  pendingHistoryClose = false;
  reopenAfterHistory = false;
  panelHistoryActive = isPanelHistory(state);
  if (panelHistoryActive) openPanel(false);
  else if (wasActive) closePanel(true, false);
  if (reopen) openPanel();
}

function openPanel(updateHistory = true) {
  if (document.querySelector("dialog[open]")) return;
  if (pendingHistoryClose) {
    reopenAfterHistory = true;
    return;
  }
  if (!panel.hidden) {
    if (updateHistory) enterPanelHistory();
    return;
  }
  panel.hidden = false;
  widget.classList.add("is-open");
  launcher.setAttribute("aria-expanded", "true");
  syncPanelMode();
  if (updateHistory) enterPanelHistory();
  title.focus({ preventScroll: true });
  warmConversationHost();
}

function closePanel(restoreFocus = true, updateHistory = true) {
  if (panel.hidden) return;
  panel.hidden = true;
  widget.classList.remove("is-open");
  launcher.setAttribute("aria-expanded", "false");
  syncPanelMode();
  if (restoreFocus) launcher.focus({ preventScroll: true });
  if (updateHistory) {
    reopenAfterHistory = false;
    if (isPanelHistory() && !pendingHistoryClose) {
      pendingHistoryClose = true;
      window.history.back();
    } else panelHistoryActive = false;
  }
}

launcher.addEventListener("click", () => panel.hidden ? openPanel() : closePanel());
closeButton.addEventListener("click", () => closePanel());
fullscreenLayout.addEventListener("change", () => {
  syncPanelMode();
  if (!panel.hidden) enterPanelHistory();
});
window.addEventListener("popstate", event => syncPanelHistory(event.state));
panel.addEventListener("keydown", event => {
  if (event.key !== "Tab" || !fullscreenLayout.matches || panel.hidden) return;
  const focusable = [...panel.querySelectorAll('button, a[href], input, [tabindex="0"]')]
    .filter(element => !element.disabled && element.getClientRects().length);
  const first = focusable[0];
  const last = focusable.at(-1);
  if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) {
    event.preventDefault();
    last?.focus({ preventScroll: true });
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus({ preventScroll: true });
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !panel.hidden && !document.querySelector("dialog[open]")) {
    event.preventDefault();
    closePanel();
  }
});
for (const dialog of document.querySelectorAll(".mar-dialog")) {
  new MutationObserver(() => { if (dialog.open) closePanel(false); }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
}
form.addEventListener("submit", event => {
  event.preventDefault();
  void sendMessage();
});
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  syncPanelHistory(window.history.state);
  if (sending) return;
  history = loadHistory();
  renderConversation();
});

renderConversation();
widget.hidden = false;
syncPanelHistory(window.history.state);

import { normalizeServiceInterest } from './lead-request.mjs';

export const COMMERCIAL_EVENT = 'a91:commercial-event';
const eventNames = new Set(['form_open', 'service_select', 'whatsapp_open']);
const commercialPages = new Set([
  '/', '/empresa/', '/projetos-prontos/',
  '/empresa/fiscalizacao-de-obras/', '/empresa/laudos-tecnicos-e-pericias/',
  '/empresa/recuperacao-de-estruturas/', '/empresa/projetos-arquitetonicos/',
  '/empresa/projetos-estruturais/', '/empresa/execucao-de-obras-e-construcao/',
  '/empresa/reformas-e-retrofit/',
  '/empresa/apresentacao/', '/empresa/artigos/',
  '/empresa/artigos/fissura-trinca-ou-rachadura-quando-chamar-um-engenheiro/',
  '/empresa/artigos/laudo-tecnico-de-entrega-de-apartamento/',
  '/empresa/artigos/diferenca-entre-perito-judicial-e-assistente-tecnico/',
]);

export function pageContext(pathname = '/') {
  if (typeof pathname !== 'string') return 'outra';
  const path = pathname.split(/[?#]/, 1)[0].replace(/index\.html$/, '').replace(/\/?$/, '/');
  if (commercialPages.has(path)) return path;
  if (/^\/projetos-prontos\/[a-z0-9-]+\/$/.test(path)) return '/projetos-prontos/modelo/';
  return 'outra';
}

// A construção explícita impede que campos livres ou dados pessoais entrem no evento.
export function createCommercialEvent(event, context = {}) {
  if (!eventNames.has(event)) return null;
  return Object.freeze({
    event,
    service: normalizeServiceInterest(context.service) || 'geral',
    page: pageContext(context.page),
  });
}

// Sem analytics, rede ou armazenamento: uma integração aprovada pode escutar este evento.
export function emitCommercialEvent(event, context = {}, target = globalThis.document) {
  const detail = createCommercialEvent(event, context);
  const EventClass = target?.defaultView?.CustomEvent || globalThis.CustomEvent;
  if (!detail || !target?.dispatchEvent || !EventClass) return false;
  target.dispatchEvent(new EventClass(COMMERCIAL_EVENT, { detail }));
  return true;
}

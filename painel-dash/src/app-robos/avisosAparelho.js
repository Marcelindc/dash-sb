// Avisos no celular: liga, confere e desliga a inscrição deste aparelho no serviço de avisos do navegador.
// O servidor manda o aviso quando um robô fica sem sinal; o service worker (/robos/sw.js) mostra a notificação.
import { cancelarAvisos, chaveDosAvisos, ErroApi, inscreverAvisos, testarAvisos } from './api';

const DISPENSADO = 'robosSbAvisosDispensado';
const PRAZO_MS = 15000;

function ehIphone() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function instalado() {
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true);
}

/** 'ok' | 'iphone_instalar' (iPhone só recebe com o app na Tela de Início) | 'sem_suporte' */
export function suporteDosAvisos() {
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'ok';
  if (ehIphone() && !instalado()) return 'iphone_instalar';
  return 'sem_suporte';
}

function comPrazo(promessa) {
  return Promise.race([
    promessa,
    new Promise((_, recusar) => setTimeout(() => recusar(new ErroApi('O navegador não respondeu. Feche e abra o app de novo.', 0)), PRAZO_MS)),
  ]);
}

/** O service worker do app (escopo /robos/, nunca o do DASH). */
async function registro() {
  const atual = await navigator.serviceWorker.getRegistration('/robos/');
  if (!atual || !atual.scope.endsWith('/robos/')) {
    await navigator.serviceWorker.register('/robos/sw.js', { scope: '/robos/' });
  }
  return comPrazo(navigator.serviceWorker.ready);
}

function paraBytes(base64url) {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const bruto = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

function mesmaChave(inscricao, chave) {
  const atual = inscricao.options?.applicationServerKey;
  if (!atual) return true;
  const a = new Uint8Array(atual);
  const b = paraBytes(chave);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function dadosDaInscricao(inscricao) {
  const j = inscricao.toJSON();
  return { endpoint: j.endpoint, p256dh: j.keys?.p256dh || '', auth: j.keys?.auth || '' };
}

async function inscrever(reg, chave) {
  try {
    return await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: paraBytes(chave) });
  } catch (e) {
    throw new ErroApi(`Este navegador não conseguiu ligar os avisos${e?.message ? ` (${e.message})` : ''}. No Android, use o Chrome; no iPhone, o app instalado na Tela de Início.`, 0);
  }
}

/** Como estão os avisos neste aparelho: 'ligado' | 'desligado' | 'bloqueado' | 'iphone_instalar' | 'sem_suporte'. */
export async function situacaoDosAvisos() {
  const suporte = suporteDosAvisos();
  if (suporte !== 'ok') return suporte;
  if (Notification.permission === 'denied') return 'bloqueado';
  if (Notification.permission !== 'granted') return 'desligado';
  const reg = await registro();
  return (await reg.pushManager.getSubscription()) ? 'ligado' : 'desligado';
}

/** No toque do botão: pede a permissão, inscreve no navegador e avisa o servidor. */
export async function ligarAvisos(acesso) {
  // A permissão precisa ser o primeiro passo depois do toque (o iPhone exige).
  const permissao = await Notification.requestPermission();
  if (permissao === 'denied') throw new ErroApi('As notificações do app estão bloqueadas neste aparelho. Libere nas configurações e tente de novo.', 0);
  if (permissao !== 'granted') throw new ErroApi('Para receber os avisos, toque em Permitir.', 0);
  const [{ chave }, reg] = await Promise.all([chaveDosAvisos(acesso), registro()]);
  let inscricao = await reg.pushManager.getSubscription();
  if (inscricao && !mesmaChave(inscricao, chave)) {
    await inscricao.unsubscribe();
    inscricao = null;
  }
  if (!inscricao) inscricao = await inscrever(reg, chave);
  await inscreverAvisos(acesso, dadosDaInscricao(inscricao));
  localStorage.removeItem(DISPENSADO);
  return 'ligado';
}

/** Ao abrir o app: se este aparelho já está inscrito, confirma no servidor (o acesso pode ter mudado). */
export async function confirmarAvisos(acesso) {
  if (suporteDosAvisos() !== 'ok' || Notification.permission !== 'granted') return situacaoDosAvisos();
  const reg = await registro();
  let inscricao = await reg.pushManager.getSubscription();
  if (!inscricao) return 'desligado';
  const { chave } = await chaveDosAvisos(acesso);
  if (!mesmaChave(inscricao, chave)) {
    await inscricao.unsubscribe();
    inscricao = await inscrever(reg, chave);
  }
  await inscreverAvisos(acesso, dadosDaInscricao(inscricao));
  return 'ligado';
}

export async function desligarAvisos(acesso) {
  const reg = await registro();
  const inscricao = await reg.pushManager.getSubscription();
  if (!inscricao) return 'desligado';
  try {
    await cancelarAvisos(acesso, inscricao.endpoint);
  } catch {
    // Sem rede: o servidor apaga sozinho no próximo aviso (o navegador responde que este aparelho saiu).
  }
  await inscricao.unsubscribe();
  return 'desligado';
}

export async function mandarTeste(acesso) {
  const reg = await registro();
  const inscricao = await reg.pushManager.getSubscription();
  if (!inscricao) throw new ErroApi('Os avisos não estão ligados neste aparelho.', 0);
  return testarAvisos(acesso, inscricao.endpoint);
}

/** Ao sair deste aparelho: o servidor já apagou a inscrição; aqui só tira do navegador. */
export async function esquecerAvisos() {
  try {
    if (suporteDosAvisos() !== 'ok') return;
    const reg = await navigator.serviceWorker.getRegistration('/robos/');
    const inscricao = reg?.scope.endsWith('/robos/') ? await reg.pushManager.getSubscription() : null;
    if (inscricao) await inscricao.unsubscribe();
  } catch {
    // nada a fazer
  }
}

export const avisosDispensados = () => localStorage.getItem(DISPENSADO) === '1';
export const dispensarAvisos = () => localStorage.setItem(DISPENSADO, '1');

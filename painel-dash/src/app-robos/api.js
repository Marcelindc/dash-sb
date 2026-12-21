// Conversa com o servidor do DASH. O app guarda só o acesso "celular" (30 dias, abre apenas o painel dos robôs):
// a senha e o login completo do DASH nunca ficam salvos no aparelho.
export const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8001' : 'https://xc3lin-dash-sb-api.hf.space')).replace(/\/$/, '');
const CHAVE_ACESSO = 'robosSbAcesso';
const RENOVAR_FALTANDO_S = 7 * 24 * 3600;

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

export function lerAcesso() {
  try {
    const acesso = JSON.parse(localStorage.getItem(CHAVE_ACESSO) || 'null');
    if (!acesso?.token || !acesso?.expira_em) return null;
    if (acesso.expira_em * 1000 <= Date.now()) {
      localStorage.removeItem(CHAVE_ACESSO);
      return null;
    }
    return acesso;
  } catch {
    return null;
  }
}

export function salvarAcesso(acesso) {
  localStorage.setItem(CHAVE_ACESSO, JSON.stringify(acesso));
}

export function apagarAcesso() {
  localStorage.removeItem(CHAVE_ACESSO);
}

async function pedir(caminho, { metodo = 'GET', corpo, token } = {}) {
  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      cache: 'no-store',
      headers: {
        ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi('Sem conexão com o servidor do DASH.', 0);
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const detalhe = dados?.detail;
    const mensagem = typeof detalhe === 'string' && detalhe
      ? detalhe
      : resposta.status >= 500 ? 'O servidor do DASH não respondeu agora. Tente de novo em instantes.' : `Erro ${resposta.status}.`;
    throw new ErroApi(mensagem, resposta.status);
  }
  return dados;
}

/** Login completo do DASH, usado só na hora (entrar no app ou criar uma chave). */
async function loginAdmin(email, senha) {
  const login = await pedir('/auth/login', { metodo: 'POST', corpo: { email: email.trim(), senha } });
  if (String(login?.usuario?.perfil || '') !== 'admin') throw new ErroApi('Só o administrador usa o app dos robôs.', 403);
  return login;
}

export async function entrar(email, senha, aparelho) {
  const login = await loginAdmin(email, senha);
  const celular = await pedir('/robos/celular', { metodo: 'POST', corpo: { nome: aparelho }, token: login.access_token });
  const acesso = { token: celular.token, expira_em: celular.expira_em, id: celular.id, usuario: celular.usuario, aparelho };
  salvarAcesso(acesso);
  return acesso;
}

/** A chave do robô aparece uma vez só: o servidor guarda apenas o resumo dela. */
export async function criarChaveRobo(email, senha, nome) {
  const login = await loginAdmin(email, senha);
  return pedir('/robos/chaves', { metodo: 'POST', corpo: { nome }, token: login.access_token });
}

export function painel(acesso) {
  return pedir('/robos/painel', { token: acesso.token });
}

export function pedirComando(acesso, robo, comando, alvo = '') {
  return pedir(`/robos/${robo}/comandos`, { metodo: 'POST', corpo: { comando, alvo }, token: acesso.token });
}

export function cancelarChave(acesso, id) {
  return pedir(`/robos/chaves/${id}`, { metodo: 'DELETE', token: acesso.token });
}

// Avisos no celular (robô sem sinal): a inscrição deste aparelho fica ligada ao acesso dele.
export function chaveDosAvisos(acesso) {
  return pedir('/robos/avisos/chave', { token: acesso.token });
}

export function inscreverAvisos(acesso, inscricao) {
  return pedir('/robos/avisos/inscrever', { metodo: 'POST', corpo: inscricao, token: acesso.token });
}

export function cancelarAvisos(acesso, endpoint) {
  return pedir('/robos/avisos/cancelar', { metodo: 'POST', corpo: { endpoint }, token: acesso.token });
}

export function testarAvisos(acesso, endpoint) {
  return pedir('/robos/avisos/testar', { metodo: 'POST', corpo: { endpoint }, token: acesso.token });
}

/** Faltando menos de 7 dias, troca o acesso deste celular por um novo de 30 dias. */
export async function renovarSePreciso(acesso) {
  if (acesso.expira_em - Date.now() / 1000 > RENOVAR_FALTANDO_S) return acesso;
  const novo = await pedir('/robos/celular/renovar', { metodo: 'POST', token: acesso.token });
  const renovado = { ...acesso, token: novo.token, expira_em: novo.expira_em, usuario: novo.usuario || acesso.usuario };
  salvarAcesso(renovado);
  return renovado;
}

export function nomeDoAparelho() {
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Celular Android';
  return 'Computador';
}

import { hora, haQuanto, horarioDeRobo } from './tempo';

// O que cada robô sabe atualizar (os mesmos nomes das janelas das extensões). O servidor confere de novo.
export const RELATORIOS = {
  VD: [
    { alvo: 'pedidos', nome: 'Pedidos (vendas)' },
    { alvo: 'make', nome: 'MAKE' },
    { alvo: 'cabelo', nome: 'CABELO' },
    { alvo: 'eudora', nome: 'EUDORA' },
    { alvo: 'kits', nome: 'Kits de Natal', soSe: (e) => Boolean(e.kits) },
    { alvo: 'rotas', nome: 'Rotas / Logística' },
  ],
  LOJA: [
    { alvo: 'diaria', nome: 'Venda diária', grupo: 'vendas' },
    { alvo: 'acumulado', nome: 'Venda total do ciclo', grupo: 'vendas' },
    { alvo: 'skin', nome: 'Skin / Botik', grupo: 'skin' },
    { alvo: 'servicos', nome: 'Serviços em loja', grupo: 'servicos' },
  ],
  // Robô SUPRI (DASH do Suprimentos), na ordem da rodada completa.
  SUPRI: [
    { alvo: 'draft', nome: 'DRAFT Produtos' },
    { alvo: 'consulta', nome: 'Consulta de Estoque' },
    { alvo: 'saldo', nome: 'Saldo de Estoque (LOJAS)' },
    { alvo: 'giro', nome: 'Posição Retaguarda (giro)' },
    { alvo: 'posicao', nome: 'Posição de Estoque VD/HUB' },
    { alvo: 'vendas', nome: 'Vendas VD/HUB' },
    { alvo: 'abc', nome: 'ABC Venda LOJA' },
    { alvo: 'notas', nome: 'Notas Fiscais de Compra' },
  ],
};

// Robôs com o botão "todas as bases" (uma por vez, na ordem da rodada completa).
export const TODAS_AS_BASES = { SUPRI: { alvo: 'tudo', nome: 'Todas as bases' } };

export function nomeDoAlvo(robo, alvo) {
  if (TODAS_AS_BASES[robo]?.alvo === alvo) return 'todas as bases';
  return RELATORIOS[robo]?.find((r) => r.alvo === alvo)?.nome || alvo;
}

export function textoDoComando(robo, c) {
  if (c.comando === 'ligar') return 'Ligar';
  if (c.comando === 'parar') return 'Parar';
  return `Atualizar ${nomeDoAlvo(robo, c.alvo)}`;
}

/** Sem sinal: o robô manda um a cada 1 min (no horário) ou 5 min (fora dele). Folga de 2,5 vezes. */
function limiteSemSinal(estado) {
  const cada = Number(estado?.remoto?.sinalCadaMin) || 1;
  return Math.max(3, cada * 2.5) * 60;
}

function rodandoAgora(robo, e) {
  if (robo === 'VD') {
    const partes = [];
    if (e.execSgi) partes.push(`${e.execSgi.rotulo}${e.execSgi.tentativa > 1 ? ` (tentativa ${e.execSgi.tentativa})` : ''}: ${e.execSgi.etapa || 'rodando'}`);
    if (e.rotas?.exec) partes.push(`Rotas / Logística: ${e.rotas.exec.etapa || 'rodando'}`);
    return partes.join(' · ');
  }
  if (e.exec) return `${e.exec.rotulo}${e.exec.tentativa > 1 ? ` (tentativa ${e.exec.tentativa})` : ''}: ${e.exec.etapa || 'rodando'}`;
  return '';
}

/** O que vem a seguir, com a programação ligada. */
function aSeguir(robo, e) {
  const linhas = [];
  if (robo === 'VD') {
    linhas.push(e.proximaPedidosEm ? `Próximo Pedidos às ${hora(e.proximaPedidosEm)}` : 'Hoje não há mais Pedidos de horário');
    if (e.slotTarde && !e.tardeFeita) linhas.push(`MAKE, CABELO e EUDORA depois do Pedidos das ${hora(e.slotTarde)}`);
    const fila = (e.fila || []).filter((j) => !j.voltaEm).map((j) => j.rotulo);
    if (fila.length) linhas.push(`Na fila do SGI: ${fila.join(' → ')}`);
    const adiadas = (e.fila || []).filter((j) => j.voltaEm);
    if (adiadas.length) linhas.push(adiadas.map((j) => `${j.rotulo} volta às ${hora(j.voltaEm)}`).join(' · '));
  } else if (robo === 'SUPRI') {
    const fila = (e.fila || []).filter((j) => j.tipo !== e.exec?.tipo).map((j) => nomeDoAlvo(robo, j.tipo));
    if (fila.length) linhas.push(`Na fila: ${fila.join(' → ')}`);
    if (e.proximaEstoqueEm) linhas.push(`Estoque de hora em hora: próximo às ${hora(e.proximaEstoqueEm)}`);
    linhas.push('Desliga às 19:00');
  } else {
    if (e.proximaRodadaEm) linhas.push(`Próxima rodada às ${hora(e.proximaRodadaEm)}`);
    const fila = (e.fila || []).map((j) => j.rotulo);
    if (fila.length) linhas.push(`Na fila: ${fila.join(' → ')}`);
  }
  return linhas;
}

/** Robô SUPRI: logins que faltam (só os das bases marcadas) e o acesso ao DASH SUPRI. */
function avisosSupri(e) {
  const r = e.remoto || {};
  const lista = [];
  const marcada = (...tipos) => tipos.some((t) => e.ativos?.[t] !== false);
  if (e.senhas && !e.senhas.dash && !e.acessoDash?.valido) {
    lista.push('Falta o e-mail e a senha do DASH SUPRI nas Configurações do robô: sem eles, as bases esperam alguém abrir o dash.');
  } else if (r.loginSupriErro) {
    lista.push(`Login no DASH SUPRI: ${r.loginSupriErro}`);
  }
  // Só quando nenhum aviso acima já explica por que a fila espera.
  if (e.aguardandoAcesso && !lista.length) lista.push('A fila está esperando o acesso ao DASH SUPRI.');
  if (e.senhas && !e.senhas.retaguarda && marcada('saldo', 'giro', 'abc', 'notas')) lista.push('Falta o usuário e a senha da Retaguarda nas Configurações do robô.');
  if (e.senhas && !e.senhas.extranet && marcada('draft', 'consulta')) lista.push('Falta o usuário e a senha da Extranet (Abastecimento GB) nas Configurações do robô.');
  return lista;
}

/** Avisos que pedem atenção (chave, senha, acesso ao DASH). */
function avisos(robo, e) {
  const r = e.remoto || {};
  const lista = [];
  if (r.erroChave) lista.push(`Chave do robô: ${r.erroChave}`);
  if (r.falhaAuto) lista.push(`Não ligou sozinho: ${r.falhaAuto}`);
  if (r.temChave && r.automatico === false) lista.push('“Ligar sozinho às 08:00” está desmarcado no robô.');
  if (robo === 'SUPRI') return [...lista, ...avisosSupri(e)];
  if (!e.acessoDash) lista.push('O robô está sem acesso ao DASH para enviar as bases.');
  if (robo === 'VD' && e.robosAtivos?.rotas !== false && e.rotasCredenciais === false) lista.push('Falta o usuário e a senha da Rotas nas Configurações do robô.');
  if (robo === 'LOJA') {
    if (e.ativos?.vendas !== false && e.senhaRetaguarda === false) lista.push('Falta a senha da Retaguarda nas Configurações do robô.');
    if (e.ativos?.skin !== false && e.senhaExtranet === false) lista.push('Falta a senha da Extranet nas Configurações do robô.');
  }
  return lista;
}

/**
 * Resumo do robô para o cartão: { tipo, titulo, sinal, agora, seguir[], avisos[] }.
 * tipo: rodando | ligado | parado | descansando | sem_sinal | nunca
 * fimDeCiclo: o próximo último dia de ciclo do DASH (AAAA-MM-DD), que também é dia de robô.
 */
export function situacaoDoRobo(robo, r, fimDeCiclo = '') {
  const e = r.estado || {};
  const segundos = r.segundos_sem_sinal;
  if (!r.sinal_em) {
    return { tipo: 'nunca', titulo: 'Ainda sem sinal', sinal: '', agora: 'O robô ainda não se conectou. Salve a chave nas Configurações dele (Sempre ligado).', seguir: [], avisos: [] };
  }
  const sinal = `sinal ${haQuanto(segundos)}`;
  if (segundos > limiteSemSinal(e)) {
    const noHorario = horarioDeRobo(new Date(), fimDeCiclo);
    return {
      tipo: 'sem_sinal',
      grave: noHorario || e.ativa,
      titulo: `Sem sinal ${haQuanto(segundos)}`,
      sinal: '',
      agora: noHorario
        ? 'O computador pode estar desligado, sem internet, dormindo ou com o Chrome fechado.'
        : 'Fora do horário dos robôs. Se o computador estiver desligado ou dormindo, os robôs não ligam às 08:00.',
      seguir: e.ultimaMensagem ? [`Última notícia: ${e.ultimaMensagem}`] : [],
      avisos: [],
    };
  }
  const remoto = e.remoto || {};
  const rodando = rodandoAgora(robo, e);
  if (e.ativa) {
    return {
      tipo: rodando ? 'rodando' : 'ligado',
      titulo: rodando ? 'Rodando' : 'Ligado',
      sinal,
      agora: rodando || e.ultimaMensagem || 'Programação ligada.',
      seguir: aSeguir(robo, e),
      avisos: avisos(robo, e),
    };
  }
  const volta = remoto.proximoInicioTexto ? `Liga sozinho ${remoto.proximoInicioTexto}.` : '';
  if (rodando) {
    // Terminando o que sobrou depois das 19:00.
    return { tipo: 'rodando', titulo: 'Terminando', sinal, agora: rodando, seguir: volta ? [volta] : [], avisos: avisos(robo, e) };
  }
  if (!horarioDeRobo(new Date(), fimDeCiclo)) {
    const horario = remoto.expediente || 'segunda a sábado e último dia do ciclo, 08:00 às 19:00';
    return { tipo: 'descansando', titulo: 'Descansando', sinal, agora: volta || `Fora do horário (${horario}).`, seguir: [], avisos: avisos(robo, e) };
  }
  if (remoto.paradoHoje) {
    return { tipo: 'parado', titulo: 'Parado', sinal, agora: `Parado hoje. ${volta || 'Toque em Ligar para voltar.'}`, seguir: [], avisos: avisos(robo, e) };
  }
  return { tipo: 'parado', titulo: 'Desligado', sinal, agora: e.ultimaMensagem || 'A programação de hoje não está ligada.', seguir: volta ? [volta] : [], avisos: avisos(robo, e) };
}

/** "Todas as bases" do Robô SUPRI: o que está rodando e quantas esperam. */
export function situacaoDeTodas(e) {
  const fila = (e.fila || []).filter((j) => j.tipo !== e.exec?.tipo).length;
  if (e.exec) return { texto: `Rodando ${e.exec.rotulo}${fila ? ` · mais ${fila} na fila` : ''}`, classe: 'rodando' };
  if (fila) return { texto: `${fila} ${fila === 1 ? 'base' : 'bases'} na fila`, classe: 'esperando' };
  return { texto: 'As bases marcadas no robô, uma por vez', classe: '' };
}

/** Como está cada relatório: { texto, classe, ocupado, desligado } */
export function situacaoDoRelatorio(robo, e, rel) {
  if (robo === 'SUPRI') {
    // Base desmarcada no robô só fica fora da rodada completa: dá para atualizar sozinha.
    const st = situacaoDoRelatorio('LOJA', { ...e, ativos: {} }, { ...rel, grupo: rel.alvo });
    if (e.ativos?.[rel.alvo] === false && !st.ocupado) return { ...st, texto: `${st.texto} · fora da rodada das 08:00` };
    return st;
  }
  const desligado = robo === 'VD' ? e.robosAtivos?.[rel.alvo] === false : e.ativos?.[rel.grupo] === false;
  if (desligado) return { texto: 'Desligado nas Configurações do robô', classe: 'apagado', desligado: true };
  let agora;
  let naFila;
  let adiada = null;
  if (robo === 'VD') {
    agora = rel.alvo === 'rotas' ? Boolean(e.rotas?.exec) : e.execSgi?.robo === rel.alvo;
    adiada = (e.fila || []).find((j) => j.robo === rel.alvo && j.voltaEm) || null;
    naFila = !agora && !adiada && (e.fila || []).some((j) => j.robo === rel.alvo);
  } else {
    agora = e.exec?.tipo === rel.alvo;
    naFila = !agora && (e.fila || []).some((j) => j.tipo === rel.alvo);
  }
  if (agora) {
    const etapa = robo === 'VD' ? (rel.alvo === 'rotas' ? e.rotas.exec.etapa : e.execSgi.etapa) : e.exec.etapa;
    return { texto: `Rodando agora${etapa ? `: ${etapa}` : ''}`, classe: 'rodando', ocupado: true };
  }
  if (adiada) return { texto: `Esperando a fila de Downloads do SGI; volta às ${hora(adiada.voltaEm)}`, classe: 'esperando', ocupado: true };
  const u = e.ultimos?.[rel.alvo];
  if (naFila) return { texto: 'Na fila', classe: 'esperando', ocupado: true, ultimo: u };
  if (!u) return { texto: 'Ainda não rodou hoje', classe: '' };
  return { texto: u.mensagem || (u.ok ? 'Enviado' : 'Falhou'), classe: u.ok ? 'ok' : 'falha', ultimo: u };
}

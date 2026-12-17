// Formatos e ganchos usados pela página da campanha de kits.
import { useEffect, useRef, useState } from 'react';

export const FUSO = 'America/Sao_Paulo';

// ---------- formatos ----------
export const inteiro = (v) => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
export const decimal = (v, casas = 1) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
// Dinheiro chega em centavos (número inteiro); a divisão só acontece na hora de escrever.
export const reais = (centavos) => (Math.round(Number(centavos || 0)) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const kitsTexto = (n) => `${inteiro(n)} ${Number(n) === 1 ? 'kit' : 'kits'}`;
export const plural = (n, palavra) => (Number(n) === 1 ? palavra : `${palavra}s`);
export const ordinal = (n) => (n ? `${n}º` : '–');

// Data "AAAA-MM-DD" é um dia do calendário, não um instante: montada ao meio-dia para o fuso não mudar o dia.
const comoData = (iso) => { const [a, m, d] = String(iso || '').slice(0, 10).split('-').map(Number); return new Date(a, (m || 1) - 1, d || 1, 12); };
export const diaMes = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().slice(0, 2).join('/') : '–');
export const dataCompleta = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '–');
export const diaSemanaCurto = (iso) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][comoData(iso).getDay()];
export const somarDias = (iso, dias) => {
  const d = comoData(iso);
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const momento = (iso) => {
  const data = iso ? new Date(iso) : null;
  if (!data || Number.isNaN(data.getTime())) return '';
  return data.toLocaleString('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
};

const CAIXA_BAIXA = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);
export const nomeProprio = (nome) => String(nome || '').toLocaleLowerCase('pt-BR').split(/\s+/).filter(Boolean)
  .map((p, i) => (i && CAIXA_BAIXA.has(p) ? p : p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1))).join(' ');
// Nome e último sobrenome: cabe na linha do ranking.
export const nomeCurto = (nome) => { const p = nomeProprio(nome).split(' '); return p.length > 2 ? `${p[0]} ${p[p.length - 1]}` : p.join(' '); };
export const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const mensagemErro = (erro, padrao) => {
  const detalhe = erro?.response?.data?.detail;
  if (typeof detalhe === 'string' && detalhe) return detalhe;
  if (!erro?.response) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  return padrao;
};

// ---------- ranking ----------
// Verde a partir de 90% da meta, laranja a partir de 70% e vermelho abaixo disso.
export const CORES_META = { bom: '#3ddc84', medio: '#ff9d3f', baixo: '#ff6b63', vazio: '#9fb8b0' };
export const tomMeta = (percentual) => (percentual >= 90 ? 'bom' : percentual >= 70 ? 'medio' : percentual > 0 ? 'baixo' : 'vazio');

// Coluna "Posição": quantas posições mudou desde o dia anterior.
export function mudanca(linha) {
  const passos = Math.abs(linha?.variacao || 0);
  switch (linha?.situacao) {
    case 'subiu': return { texto: `+${passos}`, tom: 'bom', leitura: `subiu ${passos}` };
    case 'desceu': return { texto: `-${passos}`, tom: 'baixo', leitura: `caiu ${passos}` };
    case 'manteve': return { texto: '=', tom: 'neutro', leitura: 'manteve a posição' };
    case 'novo': return { texto: 'novo', tom: 'neutro', leitura: 'entrou agora no ranking' };
    default: return { texto: '–', tom: 'vazio', leitura: 'sem venda' };
  }
}

// ---------- contagem regressiva ----------
// Quanto falta até uma data, pela hora do servidor (o relógio do aparelho pode estar errado).
export function useContagemRegressiva(ateIso, agoraServidor, recebidoEm) {
  const [relogio, setRelogio] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setRelogio(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const diferenca = agoraServidor && recebidoEm ? Date.parse(agoraServidor) - recebidoEm : 0;
  const falta = Math.max(Date.parse(ateIso || '') - (relogio + diferenca), 0) || 0;
  const minutos = Math.floor(falta / 60000);
  return { acabou: falta <= 0, dias: Math.floor(minutos / 1440), horas: Math.floor(minutos / 60) % 24, minutos: minutos % 60 };
}

// ---------- janelas ----------
// Comportamento comum das janelas: Esc fecha, a página não rola por trás e o foco volta para onde estava.
export function useJanela(ref, aoFechar) {
  const fecharRef = useRef(aoFechar);
  useEffect(() => { fecharRef.current = aoFechar; });
  useEffect(() => {
    const anterior = document.activeElement;
    const aoTeclar = (e) => {
      if (e.key === 'Escape') { fecharRef.current?.(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const focaveis = [...ref.current.querySelectorAll('button:not(:disabled), input, select, a[href]')];
      if (!focaveis.length) return;
      const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
      if (e.shiftKey && [primeiro, ref.current].includes(document.activeElement)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener('keydown', aoTeclar);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = rolagem;
      anterior?.focus?.();
    };
  }, [ref]);
}

// "O ER Vitória", "A Equipe Gisele".
export const oOuA = (nome) => `${nome.startsWith('ER ') ? 'O' : 'A'} ${nome}`;
// "do ER Vitória", "da Equipe Gisele".
export const doOuDa = (nome) => `${nome.startsWith('ER ') ? 'do' : 'da'} ${nome}`;

export function baixarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

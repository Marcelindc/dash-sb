// Tela "em ajuste" da Campanha Incentivo 2026 (01/12/2026): o dono fechou a campanha para ajustar a meta
// e ela reabre sozinha no horário que o servidor manda (reabre_em). Contador pendurado na corrente,
// plaquinha "NOVIDADE" balançando na barreira e os mascotes ao lado. O relógio segue a hora do servidor
// (o relógio do computador pode estar errado). Ao zerar, pede o acesso de novo até a campanha abrir.
import { useEffect, useMemo, useRef, useState } from 'react';

const BASE = '/campanha-incentivo-2026/em-breve';
const FONTE_ID = 'fonte-campanha-em-breve';
const FONTE_URL = 'https://fonts.googleapis.com/css2?family=Anton&display=swap';
const FONTE_TITULO = '"Anton", Impact, "Arial Narrow Bold", "Arial Black", sans-serif';

// Cantos da plaquinha branca dentro de barreira.webp (1100×746), em %: ela é recortada da própria
// imagem e balança por cima dela, um pouco maior para nunca deixar a original aparecer.
const PLACA = 'polygon(40.4% 43.1%, 76.6% 29.7%, 78.4% 62%, 40.6% 69.5%)';

const CSS = `
.ceb-palco { position: relative; width: min(100%, 760px); aspect-ratio: 760 / 600; margin: 0 auto; container-type: inline-size; }
.ceb-palco img { position: absolute; display: block; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.ceb-chao { position: absolute; left: 6%; right: 4%; bottom: 3%; height: 13%; border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(15,23,42,.20) 0%, rgba(15,23,42,.10) 42%, rgba(15,23,42,0) 70%); }
.ceb-pendulo { position: absolute; left: 50%; top: 0; width: 40%; margin-left: -20%; transform-origin: 50% 0; animation: ceb-pendulo 4.6s ease-in-out infinite; }
.ceb-corrente { display: block; width: 7%; margin: 0 auto; }
.ceb-relogio { margin-top: -1.2cqw; border-radius: 3cqw; padding: 2.2cqw 2.6cqw; color: #fff; text-align: center;
  background: linear-gradient(120deg, #0b4b4f 0%, #06696e 45%, #048187 100%);
  box-shadow: 0 2.4cqw 4cqw -1.6cqw rgba(4,60,64,.55), inset 0 1px 0 rgba(255,255,255,.16); }
.ceb-digitos { font-family: ${FONTE_TITULO}; font-size: 7.2cqw; line-height: 1; letter-spacing: .02em; white-space: nowrap;
  display: flex; align-items: center; justify-content: center; text-shadow: 0 .3cqw 0 rgba(0,0,0,.18); }
.ceb-digitos span.n { display: inline-block; width: 1.12em; text-align: center; }
.ceb-digitos span.s { display: inline-block; padding: 0 .12em; opacity: .9; transform: translateY(-.04em); }
.ceb-barreira { position: absolute; left: 22.5%; top: 45.5%; width: 58%; aspect-ratio: 1100 / 746; container-type: inline-size; }
.ceb-barreira > img { inset: 0; width: 100%; height: 100%; }
.ceb-placa { position: absolute; inset: 0; transform-origin: 58% 22%; animation: ceb-placa 3.2s ease-in-out infinite;
  filter: drop-shadow(0 1.2cqw 1.2cqw rgba(15,23,42,.22)); }
.ceb-placa img { inset: 0; width: 100%; height: 100%; clip-path: ${PLACA}; transform-origin: 59% 50.5%; transform: scale(1.06); }
.ceb-novidade { position: absolute; left: 59.2%; top: 50.3%; transform: translate(-50%, -50%) rotate(-10.5deg) skewX(-3deg);
  font-family: ${FONTE_TITULO}; font-size: 8.4cqw; line-height: 1; letter-spacing: .01em; color: #0a6d72; white-space: nowrap;
  text-shadow: 0 .25cqw 0 rgba(255,255,255,.9), 0 .5cqw .9cqw rgba(4,80,84,.25); }
.ceb-luz { position: absolute; width: 13%; aspect-ratio: 1; border-radius: 50%; transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(255,236,140,.95) 0%, rgba(255,205,40,.55) 38%, rgba(255,190,0,0) 70%);
  mix-blend-mode: screen; opacity: 0; animation: ceb-luz 1.6s ease-in-out infinite; }
.ceb-luz.b { animation-delay: .8s; }
.ceb-ele { left: 5%; top: 33%; height: 60%; animation: ceb-boiar 3.8s ease-in-out infinite; }
.ceb-ela { left: 73%; top: 35.5%; height: 57%; animation: ceb-boiar 3.8s ease-in-out -1.9s infinite; }
@keyframes ceb-pendulo { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } }
@keyframes ceb-placa { 0%, 100% { transform: rotate(-2.2deg); } 50% { transform: rotate(2.2deg); } }
@keyframes ceb-luz { 0%, 100% { opacity: 0; } 45%, 60% { opacity: .9; } }
@keyframes ceb-boiar { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-.8%); } }
@media (max-width: 640px) {
  .ceb-palco { aspect-ratio: 760 / 820; }
  .ceb-pendulo { width: 64%; margin-left: -32%; }
  .ceb-corrente { width: 5%; }
  .ceb-relogio { border-radius: 4cqw; padding: 3cqw 3.2cqw; }
  .ceb-digitos { font-size: 11.5cqw; }
  .ceb-barreira { left: 13%; top: 41%; width: 74%; }
  .ceb-ele { left: -2%; top: 31%; height: 54%; }
  .ceb-ela { left: 75%; top: 34.5%; height: 49%; }
  .ceb-chao { bottom: 4%; height: 11%; left: 0; right: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ceb-pendulo, .ceb-placa, .ceb-luz, .ceb-ele, .ceb-ela { animation: none; }
  .ceb-luz { opacity: .6; }
}
`;

function Corrente() {
  // Elos alternados (de frente e de lado), no verde-azulado do DASH.
  const elos = [];
  for (let i = 0; i < 10; i += 1) {
    const y = 6 + i * 26;
    elos.push(i % 2 === 0
      ? <rect key={i} x="9" y={y} width="22" height="34" rx="11" fill="none" stroke="#0b7378" strokeWidth="6" />
      : <rect key={i} x="17" y={y} width="6" height="34" rx="3" fill="#0b7378" />);
  }
  return (
    <svg className="ceb-corrente" viewBox="0 0 40 280" aria-hidden="true">
      {elos}
    </svg>
  );
}

const doisDigitos = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

function horarioReabertura(iso) {
  const alvo = new Date(iso);
  if (Number.isNaN(alvo.getTime())) return '';
  const opcoes = { timeZone: 'America/Sao_Paulo' };
  const hora = alvo.toLocaleTimeString('pt-BR', { ...opcoes, hour: '2-digit', minute: '2-digit' });
  const dia = alvo.toLocaleDateString('pt-BR', { ...opcoes, day: '2-digit', month: '2-digit' });
  const hoje = new Date().toLocaleDateString('pt-BR', { ...opcoes, day: '2-digit', month: '2-digit' });
  return dia === hoje ? `hoje às ${hora}` : `em ${dia} às ${hora}`;
}

export default function CampanhaEmBreve({ reabreEm, agoraServidor, recebidoEm, aoTerminar }) {
  // Diferença entre o relógio do servidor e o deste aparelho, medida quando o acesso chegou.
  const desvio = useMemo(() => {
    const servidor = Date.parse(agoraServidor || '');
    const local = Number(recebidoEm) || 0;
    return Number.isFinite(servidor) && local ? servidor - local : 0;
  }, [agoraServidor, recebidoEm]);
  const alvo = useMemo(() => Date.parse(reabreEm || ''), [reabreEm]);
  const calcular = () => (Number.isFinite(alvo) ? Math.max(0, alvo - (Date.now() + desvio)) : 0);
  const [restante, setRestante] = useState(calcular);
  const tentativas = useRef(0);
  // A função do App muda a cada redesenho: guardada numa ref, ela não reinicia as tentativas.
  const aoTerminarRef = useRef(aoTerminar);
  useEffect(() => { aoTerminarRef.current = aoTerminar; }, [aoTerminar]);

  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById(FONTE_ID)) return;
    const link = document.createElement('link');
    link.id = FONTE_ID;
    link.rel = 'stylesheet';
    link.href = FONTE_URL;
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setRestante(calcular()), 250);
    return () => window.clearInterval(id);
    // calcular só depende de alvo e desvio
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo, desvio]);

  const zerou = restante <= 0;
  useEffect(() => {
    if (!zerou) return undefined;
    const chamar = () => { if (typeof aoTerminarRef.current === 'function') aoTerminarRef.current(); };
    // Pede o acesso logo ao zerar e de novo a cada 4 s (o servidor pode estar alguns segundos atrás),
    // no máximo 30 vezes (2 min); depois disso, o Atualizar do topo pede de novo.
    tentativas.current = 0;
    chamar();
    const id = window.setInterval(() => {
      tentativas.current += 1;
      if (tentativas.current > 30) { window.clearInterval(id); return; }
      chamar();
    }, 4000);
    return () => window.clearInterval(id);
  }, [zerou]);

  const totalSeg = Math.ceil(restante / 1000);
  const horas = Math.floor(totalSeg / 3600);
  const minutos = Math.floor((totalSeg % 3600) / 60);
  const segundos = totalSeg % 60;
  const quando = horarioReabertura(reabreEm);

  return (
    <section className="pt-1 pb-10 sm:pt-4 sm:pb-8" aria-label="Campanha Incentivo 2026 em ajuste">
      <style>{CSS}</style>
      <div className="ceb-palco">
        <div className="ceb-chao" />
        <img className="ceb-ele" src={`${BASE}/ele-pensando.webp`} alt="" />
        <div className="ceb-barreira">
          <img src={`${BASE}/barreira.webp`} alt="" />
          <span className="ceb-luz" style={{ left: '36.6%', top: '16.6%' }} />
          <span className="ceb-luz b" style={{ left: '71.8%', top: '7.4%' }} />
          <div className="ceb-placa">
            <img src={`${BASE}/barreira.webp`} alt="" />
            <span className="ceb-novidade">NOVIDADE</span>
          </div>
        </div>
        <img className="ceb-ela" src={`${BASE}/ela-apresentando.webp`} alt="" />
        <div className="ceb-pendulo">
          <Corrente />
          <div className="ceb-relogio" role="timer" aria-live="off" aria-label={`Faltam ${horas} horas, ${minutos} minutos e ${segundos} segundos`}>
            <div className="ceb-digitos">
              <span className="n">{doisDigitos(horas)}</span><span className="s">:</span>
              <span className="n">{doisDigitos(minutos)}</span><span className="s">:</span>
              <span className="n">{doisDigitos(segundos)}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 sm:mt-3 text-center px-4">
        <p className="text-base sm:text-lg font-semibold text-[#0a6d72]">Estamos ajustando a Campanha Incentivo 2026</p>
        <p className="mt-1 text-sm text-slate-500">
          {zerou ? 'Liberando a campanha…' : `Ela volta ${quando}. A tela abre sozinha quando o contador zerar.`}
        </p>
      </div>
    </section>
  );
}

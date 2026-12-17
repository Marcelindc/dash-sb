// Janela, carregamento e barra usados nas telas da campanha de kits.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useJanela } from './comum';

export function Janela({ titulo, apoio, aoFechar, children, largura = 'sm:max-w-xl', rodape = null }) {
  const ref = useRef(null);
  useJanela(ref, aoFechar);
  return createPortal(
    <div className="ck fixed inset-0 z-[10040] flex items-end justify-center bg-[#04211d]/70 sm:items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} className={`ck-entrar flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-white shadow-2xl outline-none sm:rounded-[26px] ${largura}`}>
        <header className="flex items-center justify-between gap-3 bg-[#0b3a27] px-6 py-4 text-white">
          <div className="min-w-0">
            <h2 className="ck-titulo text-[22px] leading-tight">{titulo}</h2>
            {apoio && <p className="mt-0.5 text-sm text-[#d3e6dd]">{apoio}</p>}
          </div>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15"><X size={20} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6">{children}</div>
        {rodape && <footer className="border-t border-[#e8eff0] px-6 py-4">{rodape}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function Barra({ fracao, rotulo }) {
  const pct = Math.max(0, Math.min(Number(fracao) || 0, 1)) * 100;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e1edee]" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <span className="block h-full rounded-full bg-[#1f8f4e]" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Esqueleto({ linhas = 3, altura = 88 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => <div key={i} className="ck-esqueleto" style={{ height: altura }} />)}
    </div>
  );
}

export function Falha({ mensagem, aoTentar }) {
  return <div className="ck-aviso ck-aviso-claro" role="alert"><p>{mensagem}</p><button type="button" onClick={aoTentar}>Tentar de novo</button></div>;
}

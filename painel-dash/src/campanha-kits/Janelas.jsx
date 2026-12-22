// Janelas da página: regras, imagem do ranking e a comemoração dos 50 kits.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share2, X } from 'lucide-react';
import Confete from '../celebracao/Confete';
import { baixarArquivo, diaMes, momento, nomeProprio, reais, useJanela } from './comum';
import { desenharCartaz } from './cartaz';
import { Janela } from './Partes';

// Quantos kits valem (vem do servidor: eram 5 e o 94669 entrou em 22/12/2026).
const POR_EXTENSO = { 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito', 9: 'nove', 10: 'dez' };

export function Regras({ campanha, aoFechar }) {
  const [primeira, segunda] = campanha.faixas_premio;
  const quantos = campanha.kits.length;
  return (
    <Janela titulo="Como funciona?" aoFechar={aoFechar} largura="sm:max-w-lg">
      <ol className="ck-regras">
        <li><b className="ck-titulo">1</b><p><strong>Venda os {quantos} kits da missão.</strong> {campanha.kits.map((k) => k.nome).join(', ').replace(/, ([^,]*)$/, ' e $1')}.</p></li>
        <li><b className="ck-titulo">2</b><p><strong>Junte {campanha.meta_equipe} kits com a sua equipe.</strong> Vale a soma dos {POR_EXTENSO[quantos] || quantos}. Com {campanha.meta_equipe}, o prêmio de todos é liberado, inclusive o das vendas já feitas.</p></li>
        <li><b className="ck-titulo">3</b><p><strong>Receba por kit vendido.</strong> Não há limite: quanto mais kits, maior o prêmio.</p></li>
      </ol>
      <div className="ck-valores">
        {[primeira, segunda].filter(Boolean).map((f) => (
          <p key={f.inicio}><b className="ck-titulo">{reais(f.centavos)}</b>por kit, de {diaMes(f.inicio)} a {diaMes(f.fim)}</p>
        ))}
      </div>
      <p className="ck-miudo">{campanha.credito === 'finalizador' ? 'O kit conta para quem finalizou a venda e para a equipe dessa pessoa, mesmo quando a revendedora é de outra equipe.' : 'O kit conta para a equipe da revendedora que comprou.'} Pedidos feitos pelo aplicativo não entram, e pedidos cancelados saem da conta.</p>
    </Janela>
  );
}

export function ImagemDoRanking({ pedido, visual, usuario, atualizadoEm, aoFechar }) {
  const [estado, setEstado] = useState({ url: '', blob: null, erro: '' });
  const [tentativa, setTentativa] = useState(0);
  const nomeArquivo = `${pedido.arquivo}.png`;
  useEffect(() => {
    let ativo = true;
    let url = '';
    const rodape = `${atualizadoEm ? `Atualizado em ${momento(atualizadoEm)}` : 'Sem vendas ainda'}${usuario ? `  |  Gerado por ${nomeProprio(usuario)}` : ''}`;
    desenharCartaz({ ...pedido, visual, rodape })
      .then((blob) => {
        if (!ativo) return;
        url = URL.createObjectURL(blob);
        setEstado({ url, blob, erro: '' });
      })
      .catch(() => { if (ativo) setEstado({ url: '', blob: null, erro: 'Não foi possível gerar a imagem.' }); });
    return () => { ativo = false; if (url) URL.revokeObjectURL(url); };
  }, [pedido, visual, usuario, atualizadoEm, tentativa]);

  const arquivo = estado.blob ? new File([estado.blob], nomeArquivo, { type: 'image/png' }) : null;
  const podeEnviar = Boolean(arquivo && navigator.canShare?.({ files: [arquivo] }));
  const enviar = () => navigator.share({ files: [arquivo], title: pedido.titulo }).catch(() => undefined);
  return (
    <Janela
      titulo={pedido.titulo}
      aoFechar={aoFechar}
      largura="sm:max-w-2xl"
      rodape={(
        <div className="flex flex-wrap justify-end gap-2.5">
          {podeEnviar && <button type="button" onClick={enviar} className="ck-botao ck-botao-leve"><Share2 size={17} aria-hidden="true" /> Compartilhar</button>}
          <button type="button" disabled={!estado.blob} onClick={() => baixarArquivo(estado.blob, nomeArquivo)} className="ck-botao"><Download size={17} aria-hidden="true" /> Baixar imagem</button>
        </div>
      )}
    >
      {estado.erro ? (
        <div className="ck-aviso ck-aviso-claro" role="alert"><p>{estado.erro}</p><button type="button" onClick={() => { setEstado({ url: '', blob: null, erro: '' }); setTentativa((t) => t + 1); }}>Tentar de novo</button></div>
      ) : estado.url ? <img src={estado.url} alt={`Imagem: ${pedido.titulo}`} className="mx-auto max-h-[62dvh] w-auto max-w-full rounded-2xl" /> : <div className="ck-esqueleto mx-auto aspect-[1.28] w-full" aria-busy="true" aria-label="Gerando a imagem" />}
    </Janela>
  );
}

// O card do dono para quando a equipe bate os 50 kits. Cada pessoa vê sozinho uma vez; depois, só se pedir.
export function MissaoCumprida({ visual, missao, aoFechar }) {
  const ref = useRef(null);
  useJanela(ref, aoFechar);
  return createPortal(
    <div className="ck ck-festa" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <Confete disparo={1} cores={visual.confete} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="ck-festa-titulo" tabIndex={-1} className="ck-cumprida">
        <div className="ck-cumprida-fundo">
          <img src={visual.enfeitesEsquerda} alt="" width="640" height="988" />
          <img src={visual.enfeitesDireita} alt="" width="640" height="986" />
        </div>
        <img className="ck-cumprida-kits" src={visual.kitsJuntos} alt="" width="1800" height="626" />
        <img className="ck-cumprida-mascotes" src={visual.mascotesEmPe} alt="Mascotes do Grupo SB comemorando" />
        <div className="ck-cumprida-texto">
          <p>{missao.nome}</p>
          <h2 id="ck-festa-titulo" className="ck-titulo">Missão cumprida!</h2>
          <p>Sua equipe desbloqueou a <strong>premiação de Natal!</strong> Corram! Quanto mais kits vocês venderem, mais dinheiro no bolso!</p>
        </div>
        <button type="button" onClick={aoFechar} aria-label="Fechar"><X aria-hidden="true" /></button>
      </div>
    </div>,
    document.body,
  );
}

// Banner de Natal (pedido de 18/12/2026, arte do usuário): a vila de fundo, os mascotes com os kits e os 6 kits
// da Missão de Natal passando em cartões de vidro, com a neve da página da campanha. Aparece na Visão Geral VD,
// em Metas Estruturas e no Acompanhamento VD (a tela dos gestores de unidade), até BANNER_NATAL.ate.
// Fica sozinho, sem número nenhum: pode aparecer para qualquer perfil que veja essas abas.
import { useEffect, useRef, useState } from 'react';
import Neve from './Neve';
import { BANNER_NATAL } from './configCampanhas';
import './banner-natal.css';

const TROCA_MS = 3000;
const total = BANNER_NATAL.kits.length;

// Quantos cartões cabem (vem do CSS, que muda com a largura do banner) e qual bolinha fica acesa: a do cartão do
// meio com 3 na tela, a do primeiro com 1 ou 2.
const lerPorTela = (el) => Number(getComputedStyle(el).getPropertyValue('--por-tela')) || 0;
const meio = (porTela) => Math.max(0, Math.floor((porTela - 1) / 2));

export default function BannerNatal() {
  const bannerRef = useRef(null);
  const faixaRef = useRef(null);
  const ultimaRef = useRef(0); // última troca ou último toque: conta o tempo a partir daí
  const alvoRef = useRef(null); // para onde a faixa está indo: cliques seguidos somam em vez de se perder
  const [semMovimento] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [parada, setParada] = useState(false); // com o teclado nas bolinhas, a faixa espera
  const [primeiro, setPrimeiro] = useState(0);
  const [porTela, setPorTela] = useState(3);
  const [naTela, setNaTela] = useState(false);
  const [noAr, setNoAr] = useState(() => Date.now() < BANNER_NATAL.ate);

  // Quem deixar o DASH aberto na virada de 31/12 vê o banner sumir à meia-noite.
  useEffect(() => {
    const falta = BANNER_NATAL.ate - Date.now();
    if (falta <= 0 || falta > 2 ** 31 - 1) return undefined;
    const t = setTimeout(() => setNoAr(false), falta);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const banner = bannerRef.current;
    if (!banner) return undefined;
    const medir = () => { if (faixaRef.current) setPorTela(lerPorTela(faixaRef.current)); };
    medir();
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(banner);
    const presenca = new IntersectionObserver(([e]) => setNaTela(e.isIntersecting));
    presenca.observe(banner);
    return () => { tamanho.disconnect(); presenca.disconnect(); };
  }, [noAr]);

  const medirPasso = () => {
    const filhos = faixaRef.current.children;
    return (filhos[total].getBoundingClientRect().left - filhos[0].getBoundingClientRect().left) / total;
  };
  // destino: recebe o kit que está em primeiro e devolve o que deve ficar em primeiro.
  const rolar = (destino) => {
    const faixa = faixaRef.current;
    if (!faixa || !porTela) return;
    const passo = medirPasso();
    const onde = alvoRef.current ?? Math.round(faixa.scrollLeft / passo);
    const partida = onde % total;
    if (partida !== onde) faixa.scrollTo({ left: faixa.scrollLeft + (partida - onde) * passo, behavior: 'instant' });
    alvoRef.current = destino(partida);
    faixa.scrollTo({ left: alvoRef.current * passo, behavior: semMovimento ? 'instant' : 'smooth' });
    ultimaRef.current = performance.now();
  };
  const rolarRef = useRef(rolar);
  useEffect(() => { rolarRef.current = rolar; });

  useEffect(() => {
    if (!noAr || !porTela || semMovimento || parada || !naTela) return undefined;
    let espera = 0;
    ultimaRef.current = performance.now();
    const conferir = () => {
      const falta = TROCA_MS - (performance.now() - ultimaRef.current);
      if (falta <= 0 && !document.hidden) rolarRef.current((kit) => kit + 1);
      espera = setTimeout(conferir, falta > 0 ? falta : TROCA_MS);
    };
    espera = setTimeout(conferir, TROCA_MS);
    return () => clearTimeout(espera);
  }, [noAr, porTela, semMovimento, parada, naTela]);

  if (!noAr) return null;

  // O dedo, a roda ou o fim do movimento valem mais que o destino guardado.
  const esquecerDestino = () => { alvoRef.current = null; };
  const marcarToque = () => { esquecerDestino(); ultimaRef.current = performance.now(); };
  const aoRolar = () => { if (porTela) setPrimeiro(Math.round(faixaRef.current.scrollLeft / medirPasso()) % total); };
  const acesa = (primeiro + meio(porTela)) % total;
  const { pasta, kits } = BANNER_NATAL;

  return (
    <section ref={bannerRef} className="bn-banner" aria-label="Natal SB: os kits da Missão de Natal">
      <img
        className="bn-fundo"
        src={`${pasta}/banner/fundo-1600.webp`}
        srcSet={`${pasta}/banner/fundo-1600.webp 1600w, ${pasta}/banner/fundo-3200.webp 3200w`}
        sizes="100vw"
        alt=""
        width="1600"
        height="218"
      />
      <Neve chao={0.86} />
      <img className="bn-mascotes" src={`${pasta}/mascotes-kits.webp`} alt="Os mascotes da SB com os kits de Natal Eudora" width="2200" height="731" />
      <div className="bn-vitrine">
        <ul className="bn-faixa" ref={faixaRef} onPointerDown={marcarToque} onTouchMove={marcarToque} onWheel={marcarToque} onScroll={aoRolar} onScrollEnd={esquecerDestino}>
          {[...kits, ...kits].map((k, i) => (
            <li key={i < total ? k.codigo : `${k.codigo}-volta`} className="bn-cartao" aria-hidden={i >= total || undefined}>
              <h3 data-sem-neve>
                <span>{k.nome}</span>
                <span>{k.codigo}</span>
              </h3>
              <img src={`${pasta}/banner/kits/${k.codigo}.webp`} alt="" width="428" height="320" />
            </li>
          ))}
        </ul>
        <div className="bn-bolinhas" role="group" aria-label="Kits da Missão de Natal" onFocus={(e) => setParada(e.target.matches(':focus-visible'))} onKeyDown={() => setParada(true)} onBlur={() => setParada(false)}>
          {kits.map((k, i) => (
            <button key={k.codigo} type="button" aria-label={`Mostrar o ${k.nome}`} aria-current={i === acesa || undefined} onClick={() => rolar(() => (i - meio(porTela) + total) % total)} />
          ))}
        </div>
      </div>
    </section>
  );
}

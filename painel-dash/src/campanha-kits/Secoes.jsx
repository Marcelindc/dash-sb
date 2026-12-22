// As seções abaixo do quadro principal: os kits que valem prêmio (6 desde 22/12), o dia a dia da equipe e o giro de todos
// (com os três gráficos de barras embaixo).
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { decimal, diaMes, diaSemanaCurto, doOuDa, inteiro, kitsTexto, mensagemErro, reais } from './comum';
import { Escolha } from './Ranking';
import GraficosKits from './Graficos';

export function KitsDaMissao({ painel, visual }) {
  const { campanha, kits, missao, parcial } = painel;
  const [escopo, setEscopo] = useState('equipe');
  const todas = escopo === 'todas' && kits.todas_equipes;
  const itens = todas ? kits.todas_equipes : kits.itens;
  const nomes = Object.fromEntries(campanha.kits.map((k) => [k.codigo, k.nome]));
  return (
    <section className="ck-neve" style={{ '--cenario': `url(${visual.cenario})` }}>
      <header className="ck-secao-topo">
        <div>
          <h2 className="ck-titulo">Os kits que valem prêmio</h2>
          <p>{todas ? 'Vendas de todas as equipes' : `Vendas ${doOuDa(missao.nome)}`}</p>
        </div>
        {kits.todas_equipes && <Escolha rotulo="Vendas de quem" valor={escopo} aoMudar={setEscopo} opcoes={[{ id: 'equipe', nome: 'Equipe' }, { id: 'todas', nome: 'Todas' }]} />}
      </header>
      <ul className="ck-kits" style={{ '--colunas': itens.length }}>
        {itens.map((k) => (
          <li key={k.codigo}>
            <img src={visual.recorteKit(k.codigo)} alt="" width="530" height="400" loading="lazy" />
            <h3>{nomes[k.codigo] || k.codigo}</h3>
            <p><b className="ck-titulo">{inteiro(k.kits_total)}</b><span>{k.kits_dia ? `+${inteiro(k.kits_dia)} ${parcial ? 'hoje' : 'no dia'}` : (parcial ? 'nenhum hoje' : 'nenhum no dia')}</span></p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// O que a equipe precisa saber, numa frase.
function frase({ missao, evolucao, campanha, estado }) {
  const premio = missao.coletivo?.acumulado_centavos || 0;
  if (estado === 'antes') return `A missão começa em ${diaMes(campanha.inicio)}.`;
  if (estado === 'encerrada') return missao.liberada ? 'A equipe cumpriu a missão.' : `A equipe terminou com ${kitsTexto(missao.kits_equipe)}.`;
  if (missao.liberada) return 'O prêmio já está liberado. Cada novo kit aumenta o valor.';
  if (!missao.kits_equipe) return `O primeiro kit começa a trilha. São necessários ${campanha.meta_equipe} para habilitar o prêmio.`;
  const porDia = evolucao.necessario_por_dia;
  return `Com ${kitsTexto(porDia)} por dia, a equipe chega aos ${campanha.meta_equipe} até ${diaMes(campanha.fim)}${premio ? ` e libera os ${reais(premio)} que já tem` : ''}.`;
}

export function DiaADia({ painel, visual }) {
  const { evolucao, missao, campanha } = painel;
  const { dias } = evolucao;
  const maior = Math.max(...dias.map((d) => d.kits || 0), 1);
  const faixaRef = useRef(null);
  const premio = missao.coletivo?.acumulado_centavos || 0;
  // No celular a faixa rola de lado: abre no dia de hoje.
  useEffect(() => {
    const faixa = faixaRef.current;
    const hoje = faixa?.querySelector('[data-hoje]');
    if (hoje && faixa.scrollWidth > faixa.clientWidth) faixa.scrollLeft = hoje.offsetLeft - faixa.clientWidth * 0.7;
  }, [painel.equipe]);
  return (
    <section className="ck-verde ck-dias" style={{ '--textura': `url(${visual.textura})` }}>
      <img className="ck-enfeite" src={visual.enfeitesDireita} alt="" width="640" height="986" loading="lazy" />
      <div className="ck-dias-texto">
        <h2 className="ck-titulo">Dia a dia</h2>
        <p className="ck-dias-equipe">{missao.nome}</p>
        <p>{frase(painel)}</p>
        <dl>
          <div><dt>Hoje</dt><dd className="ck-titulo">{inteiro(evolucao.no_dia)}</dd></div>
          <div><dt>Média por dia</dt><dd className="ck-titulo">{decimal(evolucao.media_diaria)}</dd></div>
          <div><dt>{missao.liberada ? 'Prêmio liberado' : 'Prêmio a liberar'}</dt><dd className="ck-titulo">{reais(premio)}</dd></div>
        </dl>
      </div>
      <div className="ck-faixa" ref={faixaRef} tabIndex={0} role="group" aria-label="Kits vendidos em cada dia">
        <ol>
          {dias.map((d) => (
            <li key={d.data} data-hoje={d.hoje || undefined} className={d.futuro ? 'ck-futuro' : d.hoje ? 'ck-hoje' : ''} title={d.futuro ? diaMes(d.data) : `${diaMes(d.data)}: ${kitsTexto(d.kits)}`}>
              <span className="ck-coluna">
                {!d.futuro && <b>{inteiro(d.kits)}</b>}
                <i style={{ height: d.futuro ? 0 : `${Math.max((d.kits / maior) * 100, d.kits ? 4 : 0)}%` }} />
              </span>
              <span className="ck-data"><b>{diaMes(d.data).slice(0, 2)}</b>{diaSemanaCurto(d.data)}</span>
            </li>
          ))}
        </ol>
        <div className="ck-faixas-valor">
          {campanha.faixas_premio.map((f) => {
            const quantos = dias.filter((d) => f.inicio <= d.data && d.data <= f.fim).length;
            return <span key={f.inicio} style={{ flexGrow: quantos }}>{reais(f.centavos)} por kit</span>;
          })}
        </div>
      </div>
    </section>
  );
}

const TROCA_MS = 2000;
const BOLINHAS = 7; // cada uma leva a um pedaço da lista

// Os kits numa linha só, que anda um kit a cada 2 segundos. A lista é desenhada duas vezes: ao chegar na segunda
// metade volta para o mesmo ponto da primeira, sem a pessoa perceber, e assim a volta nunca termina.
function EsteiraKits({ kits, campo, visual }) {
  const faixaRef = useRef(null);
  const ultimaRef = useRef(0); // última troca ou último toque: conta 2 s a partir daí
  const alvoRef = useRef(null); // para onde a linha está indo: cliques seguidos somam em vez de se perder
  const [semMovimento] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [parada, setParada] = useState(false); // com o teclado nas bolinhas, a linha espera
  const [primeiroNaTela, setPrimeiroNaTela] = useState(0);
  const [naTela, setNaTela] = useState(false);
  const total = kits.length;
  const gira = total > BOLINHAS; // com poucos kits a linha fica parada e só rola com o dedo

  const medirPasso = () => {
    const [primeiro, repetido] = [0, total].map((i) => faixaRef.current.children[i].getBoundingClientRect().left);
    return (repetido - primeiro) / total;
  };
  // destino: recebe o kit que está em primeiro e devolve o que deve ficar em primeiro.
  const rolar = (destino) => {
    const faixa = faixaRef.current;
    if (!faixa) return;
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
    const presenca = new IntersectionObserver(([e]) => setNaTela(e.isIntersecting), { rootMargin: '200px 0px' });
    presenca.observe(faixaRef.current);
    return () => presenca.disconnect();
  }, []);

  useEffect(() => { alvoRef.current = null; faixaRef.current?.scrollTo({ left: 0, behavior: 'instant' }); ultimaRef.current = performance.now(); }, [campo]);

  useEffect(() => {
    if (!gira || semMovimento || parada || !naTela) return undefined;
    let espera = 0;
    ultimaRef.current = performance.now();
    const conferir = () => {
      const falta = TROCA_MS - (performance.now() - ultimaRef.current);
      if (falta <= 0 && !document.hidden) rolarRef.current((kit) => kit + 1);
      espera = setTimeout(conferir, falta > 0 ? falta : TROCA_MS);
    };
    espera = setTimeout(conferir, TROCA_MS);
    return () => clearTimeout(espera);
  }, [gira, semMovimento, parada, naTela]);

  // O dedo, a roda ou o fim do movimento valem mais que o destino guardado.
  const esquecerDestino = () => { alvoRef.current = null; };
  const marcarToque = () => { esquecerDestino(); ultimaRef.current = performance.now(); };
  const aoRolar = () => { if (gira) setPrimeiroNaTela(Math.round(faixaRef.current.scrollLeft / medirPasso()) % total); };
  const inicioDa = (bolinha) => Math.ceil((bolinha * total) / BOLINHAS);
  const acesa = Math.floor((primeiroNaTela * BOLINHAS) / total);
  return (
    <>
      <ul className="ck-esteira" ref={faixaRef} onPointerDown={marcarToque} onTouchMove={marcarToque} onWheel={marcarToque} onScroll={aoRolar} onScrollEnd={esquecerDestino}>
        {(gira ? [...kits, ...kits] : kits).map((k, i) => (
          <li key={i < total ? k.codigo : `${k.codigo}-volta`} aria-hidden={i >= total || undefined}>
            <h3><span>{k.codigo}</span><span>Kit {k.nome.replace(/\s*\(\d+\)$/, '')}</span></h3>
            <img src={visual.imagemKit(k.codigo)} alt="" width="640" height="640" loading={naTela ? 'eager' : 'lazy'} />
            <p>{inteiro(k[campo])} {k[campo] === 1 ? 'vendido' : 'vendidos'}</p>
          </li>
        ))}
      </ul>
      {gira && (
        <div className="ck-bolinhas" role="group" aria-label="Partes da lista de kits" onFocus={(e) => setParada(e.target.matches(':focus-visible'))} onKeyDown={() => setParada(true)} onBlur={() => setParada(false)}>
          {Array.from({ length: BOLINHAS }, (_, i) => (
            <button key={i} type="button" aria-label={`Ir para a parte ${i + 1} de ${BOLINHAS}`} aria-current={i === acesa || undefined} onClick={() => rolar(() => inicioDa(i))} />
          ))}
        </div>
      )}
    </>
  );
}

export function TodosOsKits({ painel, apiUrl, slug, visual, refreshToken, aoGerarImagem }) {
  const [modo, setModo] = useState('geral');
  const [estado, setEstado] = useState({ dados: null, erro: '' });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    axios.get(`${apiUrl}/campanha-kits/${slug}/todos-kits`, { signal: controle.signal })
      .then((r) => setEstado({ dados: r.data, erro: '' }))
      .catch((erro) => { if (!axios.isCancel(erro)) setEstado((a) => ({ ...a, erro: mensagemErro(erro, 'Não foi possível carregar os kits.') })); });
    return () => controle.abort();
  }, [apiUrl, slug, refreshToken, tentativa]);
  const { dados } = estado;
  const campo = modo === 'diario' ? 'kits_dia' : 'kits_total';
  const ordenados = [...(dados?.kits || [])].sort((a, b) => b[campo] - a[campo] || b.kits_total - a.kits_total);
  const soma = ordenados.reduce((s, k) => s + k[campo], 0);
  // O gestor vê os kits das próprias equipes; quem vê tudo, a rede inteira.
  const equipes = dados?.escopo.equipes || [];
  const de = equipes.length === 1 ? ` ${doOuDa(equipes[0].nome)}` : equipes.length > 1 ? ' das suas equipes' : '';
  const quando = modo === 'diario' ? (dados?.parcial ? 'hoje' : 'no dia') : 'desde o início';
  const minhas = new Set(painel.acesso.nivel === 'total' ? [] : painel.acesso.equipes.map((e) => e.chave));
  return (
    <>
      <section className="ck-giro">
        <header className="ck-secao-topo">
          <div>
            <h2 className="ck-titulo">Todos os kits de Natal</h2>
            <p>{dados ? `${kitsTexto(soma)}${de} ${quando}, com os pedidos do aplicativo` : 'Giro do dia e acumulado'}</p>
          </div>
          <Escolha rotulo="Período do giro" valor={modo} aoMudar={setModo} opcoes={[{ id: 'geral', nome: 'Total' }, { id: 'diario', nome: 'Dia' }]} />
        </header>
        {estado.erro && !dados ? (
          <div className="ck-aviso ck-aviso-claro" role="alert"><p>{estado.erro}</p><button type="button" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button></div>
        ) : ordenados.length > 0 && <EsteiraKits kits={ordenados} campo={campo} visual={visual} />}
      </section>
      {dados ? <GraficosKits dados={dados} minhas={minhas} aoGerarImagem={aoGerarImagem} /> : !estado.erro && (
        <div className="ck-graficos" aria-busy="true" aria-label="Carregando os gráficos">{[0, 1, 2].map((i) => <div key={i} className="ck-esqueleto ck-cartao-esqueleto" />)}</div>
      )}
    </>
  );
}

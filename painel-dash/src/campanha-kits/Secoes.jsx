// As seções abaixo do quadro principal: os 5 kits que valem prêmio, o dia a dia da equipe e o giro dos 41 kits.
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { decimal, diaMes, diaSemanaCurto, doOuDa, inteiro, kitsTexto, mensagemErro, reais } from './comum';
import { Escolha } from './Ranking';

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
      <ul className="ck-kits">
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
  if (!missao.kits_equipe) return `O primeiro kit começa a trilha. São ${campanha.meta_equipe} para habilitar.`;
  const porDia = evolucao.necessario_por_dia;
  return `Com ${kitsTexto(porDia)} por dia a equipe chega aos ${campanha.meta_equipe} até ${diaMes(campanha.fim)}${premio ? ` e libera os ${reais(premio)} que já tem` : ''}.`;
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
          <div><dt>{missao.liberada ? 'Prêmio liberado' : 'Prêmio à espera'}</dt><dd className="ck-titulo">{reais(premio)}</dd></div>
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

const PRIMEIROS = 8;

export function TodosOsKits({ apiUrl, slug, visual, refreshToken }) {
  const [modo, setModo] = useState('geral');
  const [tudo, setTudo] = useState(false);
  const [estado, setEstado] = useState({ kits: null, erro: '' });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    axios.get(`${apiUrl}/campanha-kits/${slug}/todos-kits`, { signal: controle.signal })
      .then((r) => setEstado({ kits: r.data.kits, erro: '' }))
      .catch((erro) => { if (!axios.isCancel(erro)) setEstado((a) => ({ ...a, erro: mensagemErro(erro, 'Não foi possível carregar os kits.') })); });
    return () => controle.abort();
  }, [apiUrl, slug, refreshToken, tentativa]);
  const campo = modo === 'diario' ? 'kits_dia' : 'kits_total';
  const ordenados = [...(estado.kits || [])].sort((a, b) => b[campo] - a[campo] || b.kits_total - a.kits_total);
  const visiveis = tudo ? ordenados : ordenados.slice(0, PRIMEIROS);
  const soma = ordenados.reduce((s, k) => s + k[campo], 0);
  return (
    <section className="ck-giro">
      <header className="ck-secao-topo">
        <div>
          <h2 className="ck-titulo">Todos os kits de Natal</h2>
          <p>{estado.kits ? `${kitsTexto(soma)} ${modo === 'diario' ? 'hoje' : 'desde o início'}, com os pedidos do aplicativo` : 'Giro do dia e acumulado'}</p>
        </div>
        <Escolha rotulo="Período do giro" valor={modo} aoMudar={setModo} opcoes={[{ id: 'geral', nome: 'Total' }, { id: 'diario', nome: 'Dia' }]} />
      </header>
      {estado.erro && !estado.kits ? (
        <div className="ck-aviso ck-aviso-claro" role="alert"><p>{estado.erro}</p><button type="button" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button></div>
      ) : (
        <ul className="ck-grade">
          {visiveis.map((k) => (
            <li key={k.codigo}>
              <h3><span>{k.codigo}</span><span>Kit {k.nome}</span></h3>
              <img src={visual.imagemKit(k.codigo)} alt="" width="640" height="640" loading="lazy" />
              <p>{inteiro(k[campo])} {k[campo] === 1 ? 'vendido' : 'vendidos'}</p>
            </li>
          ))}
        </ul>
      )}
      {ordenados.length > PRIMEIROS && <button type="button" className="ck-ver-mais" onClick={() => setTudo((v) => !v)}>{tudo ? 'Mostrar só os mais vendidos' : `Ver os ${ordenados.length} kits`}</button>}
    </section>
  );
}

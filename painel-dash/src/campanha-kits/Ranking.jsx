// Ranking da campanha. "Equipes" mostra todas as unidades e estruturas para todo mundo, porque é a competição;
// "Consultores" vem do servidor já cortado: gestor vê os da própria equipe, coordenação vê todos.
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ChevronLeft, ChevronRight, CloudDownload, Store, UsersRound } from 'lucide-react';
import { dataCompleta, diaMes, doOuDa, inteiro, mensagemErro, mudanca, nomeCurto, nomeProprio, ordinal, reais, somarDias, tomMeta } from './comum';

const porcento = (linha, meta) => Math.round((linha.kits_total / meta) * 100);

export function Escolha({ rotulo, opcoes, valor, aoMudar }) {
  return (
    <div role="group" aria-label={rotulo} className="ck-escolha">
      {opcoes.map(({ id, nome, icone: Icone }) => (
        <button key={id} type="button" aria-pressed={valor === id} onClick={() => aoMudar(id)} title={nome} aria-label={nome}>
          {Icone ? <Icone aria-hidden="true" /> : nome}
        </button>
      ))}
    </div>
  );
}

function useConsultores({ ativo, apiUrl, slug, modo, data, refreshToken }) {
  const chave = JSON.stringify([modo, data]);
  const [tentativa, setTentativa] = useState(0);
  const [resposta, setResposta] = useState({ chave: '', linhas: null, erro: '' });
  useEffect(() => {
    if (!ativo) return undefined;
    const controle = new AbortController();
    axios.get(`${apiUrl}/campanha-kits/${slug}/consultores`, { params: { modo, data }, signal: controle.signal })
      .then((r) => setResposta({ chave, linhas: r.data.consultores, erro: '' }))
      .catch((erro) => { if (!axios.isCancel(erro)) setResposta({ chave, linhas: null, erro: mensagemErro(erro, 'Não foi possível carregar os consultores.') }); });
    return () => controle.abort();
  }, [ativo, apiUrl, slug, modo, data, chave, refreshToken, tentativa]);
  return { linhas: resposta.linhas, erro: resposta.chave === chave ? resposta.erro : '', carregando: ativo && resposta.chave !== chave, tentar: () => { setResposta((a) => ({ ...a, chave: '', erro: '' })); setTentativa((t) => t + 1); } };
}

// Ranking de equipes de um dia que já passou (o de hoje vem junto com a página).
function useDiaAnterior({ ativo, apiUrl, slug, data, refreshToken }) {
  const [tentativa, setTentativa] = useState(0);
  const [resposta, setResposta] = useState({ data: '', linhas: null, erro: '' });
  useEffect(() => {
    if (!ativo) return undefined;
    const controle = new AbortController();
    axios.get(`${apiUrl}/campanha-kits/${slug}/painel`, { params: { data }, signal: controle.signal })
      .then((r) => setResposta({ data, linhas: r.data.rankings.equipes.diario, erro: '' }))
      .catch((erro) => { if (!axios.isCancel(erro)) setResposta({ data, linhas: null, erro: mensagemErro(erro, 'Não foi possível carregar este dia.') }); });
    return () => controle.abort();
  }, [ativo, apiUrl, slug, data, refreshToken, tentativa]);
  return { linhas: resposta.linhas, erro: resposta.data === data ? resposta.erro : '', carregando: ativo && resposta.data !== data, tentar: () => { setResposta((a) => ({ ...a, data: '', erro: '' })); setTentativa((t) => t + 1); } };
}

function Linha({ posicao, nome, apoio, colunas, destaque, atual, aoAbrir, rotuloAbrir }) {
  const conteudo = (
    <>
      <b className="ck-pos">{ordinal(posicao)}</b>
      <span className="ck-nome" title={nome}><span>{nome}</span>{apoio && <small>{apoio}</small>}</span>
      {colunas.map((c) => <b key={c.id} className={`ck-valor ck-tom-${c.tom}`} title={c.dica}>{c.texto}{c.leitura && <span className="sr-only"> {c.leitura}</span>}</b>)}
    </>
  );
  return (
    <li className={`ck-linha ${destaque ? 'ck-linha-minha' : ''}`} data-minha={destaque || undefined}>
      {aoAbrir ? <button type="button" onClick={aoAbrir} aria-label={rotuloAbrir} aria-current={atual || undefined}>{conteudo}</button> : <div>{conteudo}</div>}
    </li>
  );
}

export default function Ranking({ painel, apiUrl, slug, visual, refreshToken, opcoes, aoMudarOpcoes, aoEscolherEquipe, aoAbrirConsultor, aoGerarImagem }) {
  const { acesso, campanha, hoje, rankings } = painel;
  const { modo, quem } = opcoes;
  const ultimoDia = hoje > campanha.fim ? campanha.fim : hoje;
  const data = modo === 'diario' ? (opcoes.data || ultimoDia) : ultimoDia;
  const deConsultores = quem === 'consultores';
  const passado = !deConsultores && modo === 'diario' && data !== painel.data;
  const consultores = useConsultores({ ativo: deConsultores, apiUrl, slug, modo, data, refreshToken });
  const dia = useDiaAnterior({ ativo: passado, apiUrl, slug, data, refreshToken });
  const fonte = deConsultores ? consultores : passado ? dia : { linhas: rankings.equipes[modo], erro: '', carregando: false };
  const linhas = fonte.linhas || [];
  const minhas = new Set(acesso.nivel === 'total' ? [] : acesso.equipes.map((e) => e.chave));
  const podeAbrir = new Set(acesso.equipes.length > 1 ? acesso.equipes.map((e) => e.chave) : []);
  const listaRef = useRef(null);
  const [inteira, setInteira] = useState(false);

  // Se a equipe da pessoa ficou abaixo do que cabe no quadro, a lista já abre na altura dela.
  useEffect(() => {
    const lista = listaRef.current;
    const minha = lista?.querySelector('[data-minha]');
    if (!lista) return;
    lista.scrollTop = 0;
    if (minha && minha.offsetTop + minha.clientHeight > lista.clientHeight) lista.scrollTop = minha.offsetTop - lista.clientHeight / 2 + minha.clientHeight / 2;
  }, [modo, quem, data, linhas.length]);

  const colunas = deConsultores
    ? [{ id: 'kits', nome: modo === 'diario' ? 'No dia' : 'Total' }, { id: 'mudou', nome: 'Posição' }, { id: 'premio', nome: 'Prêmio' }]
    : [{ id: 'kits', nome: modo === 'diario' ? 'No dia' : 'Acumulado' }, { id: 'mudou', nome: 'Posição' }, { id: 'meta', nome: '%Meta' }];

  const prontas = linhas.map((l) => {
    const m = mudanca(l);
    const kits = modo === 'diario' ? l.kits_dia : l.kits_total;
    const mudou = { id: 'mudou', texto: m.texto, tom: m.tom, leitura: m.leitura, dica: m.leitura };
    if (deConsultores) {
      const tom = !l.kits_total ? 'vazio' : l.liberada ? 'bom' : 'medio';
      return {
        chave: l.id, posicao: l.posicao, nome: nomeCurto(l.nome), nomeInteiro: nomeProprio(l.nome), apoio: acesso.equipes.length > 1 ? l.equipe_nome : '', linha: l,
        colunas: [{ id: 'kits', texto: `${inteiro(kits)} ${kits === 1 ? 'kit' : 'kits'}`, tom: kits ? 'claro' : 'vazio' }, mudou, { id: 'premio', texto: reais(l.acumulado_centavos), tom, dica: !l.kits_total ? '' : l.liberada ? 'Prêmio liberado' : `Será liberado quando a equipe chegar a ${campanha.meta_equipe} kits` }],
      };
    }
    const pct = porcento(l, campanha.meta_equipe);
    const tom = tomMeta(pct);
    return {
      chave: l.equipe, posicao: l.posicao, nome: l.nome, nomeInteiro: l.nome, apoio: '', linha: l, destaque: minhas.has(l.equipe),
      colunas: [{ id: 'kits', texto: `${inteiro(kits)} ${kits === 1 ? 'kit' : 'kits'}`, tom: kits ? tom : 'vazio' }, mudou, { id: 'meta', texto: `${inteiro(pct)}%`, tom }],
    };
  });

  const tituloImagem = modo === 'diario' ? `Ranking Diário – ${dataCompleta(data)}` : 'Ranking Total';
  const escopo = acesso.equipes.length === 1 ? doOuDa(acesso.equipes[0].nome) : acesso.nivel === 'total' ? 'de todas as equipes' : `das ${acesso.equipes.length} equipes`;

  return (
    <section className={`ck-verde ck-ranking ${deConsultores ? 'ck-ranking-pessoas' : ''}`} aria-label="Ranking" style={{ '--textura': `url(${visual.textura})` }}>
      <img className="ck-enfeite" src={visual.enfeitesEsquerda} alt="" width="640" height="988" />
      <header>
        <h2 className="ck-titulo">{deConsultores ? 'Consultores' : 'Ranking'}</h2>
        {modo === 'diario' && (
          <p className="ck-dia">
            <button type="button" aria-label="Dia anterior" disabled={data <= campanha.inicio} onClick={() => aoMudarOpcoes({ data: somarDias(data, -1) })}><ChevronLeft aria-hidden="true" /></button>
            <span aria-live="polite">{data === hoje ? `Hoje, ${diaMes(data)}` : dataCompleta(data)}</span>
            <button type="button" aria-label="Dia seguinte" disabled={data >= ultimoDia} onClick={() => aoMudarOpcoes({ data: somarDias(data, 1) })}><ChevronRight aria-hidden="true" /></button>
          </p>
        )}
        <button
          type="button"
          className="ck-nuvem"
          title="Gerar imagem do ranking"
          aria-label="Gerar imagem do ranking"
          disabled={!prontas.length || fonte.carregando}
          onClick={() => aoGerarImagem({ titulo: tituloImagem, subtitulo: deConsultores ? `Consultores ${escopo}` : '', primeira: deConsultores ? 'Consultor' : 'Equipe', colunas, linhas: prontas, arquivo: `ranking_${deConsultores ? 'consultores' : 'equipes'}_${modo === 'diario' ? data : 'total'}` })}
        >
          <CloudDownload aria-hidden="true" />
        </button>
      </header>

      <FiltrosRanking acesso={acesso} opcoes={opcoes} aoMudarOpcoes={aoMudarOpcoes} lugar="ck-filtros-dentro" />
      {fonte.erro ? (
        <div className="ck-aviso" role="alert"><p>{fonte.erro}</p><button type="button" onClick={fonte.tentar}>Tentar de novo</button></div>
      ) : !fonte.linhas ? <div className="ck-aviso" aria-busy="true"><p>Carregando...</p></div> : (
        <>
          <div className="ck-cabecalho" aria-hidden="true"><span /><span>{deConsultores ? 'Consultor' : 'Equipe'}</span>{colunas.map((c) => <span key={c.id}>{c.nome}</span>)}</div>
          <ol ref={listaRef} className={`ck-lista ${fonte.carregando ? 'ck-apagada' : ''} ${inteira ? '' : 'ck-lista-curta'}`} tabIndex={0} aria-label={deConsultores ? 'Ranking de consultores' : 'Ranking de equipes'}>
            {prontas.map((p) => (
              <Linha
                key={p.chave}
                {...p}
                atual={!deConsultores && p.chave === painel.equipe}
                aoAbrir={deConsultores ? () => aoAbrirConsultor(p.linha) : podeAbrir.has(p.chave) ? () => aoEscolherEquipe(p.chave) : null}
                rotuloAbrir={deConsultores ? `Ver ${p.nomeInteiro}` : `Ver a trilha de ${p.nome}`}
              />
            ))}
          </ol>
          {prontas.length > 10 && <button type="button" className="ck-ver-todas" aria-expanded={inteira} onClick={() => setInteira((v) => !v)}>{inteira ? 'Mostrar só os 10 primeiros' : deConsultores ? `Ver os ${prontas.length} consultores` : `Ver as ${prontas.length} equipes`}</button>}
          {deConsultores && <p className="ck-legenda"><i className="ck-tom-bom" />prêmio liberado <i className="ck-tom-medio" />aguardando os {campanha.meta_equipe} kits</p>}
        </>
      )}
    </section>
  );
}

// Na tela larga os filtros ficam acima do quadro; na estreita, dentro dele (o CSS mostra um dos dois).
export function FiltrosRanking({ acesso, opcoes, aoMudarOpcoes, lugar }) {
  return (
    <div className={`ck-filtros ${lugar}`}>
      <Escolha rotulo="Período" valor={opcoes.modo} aoMudar={(modo) => aoMudarOpcoes({ modo, data: '' })} opcoes={[{ id: 'geral', nome: 'Total' }, { id: 'diario', nome: 'Dia' }]} />
      {acesso.ve_consultores && (
        <Escolha rotulo="Quem aparece" valor={opcoes.quem} aoMudar={(quem) => aoMudarOpcoes({ quem })} opcoes={[{ id: 'equipes', nome: 'Unidades e estruturas', icone: Store }, { id: 'consultores', nome: 'Consultores', icone: UsersRound }]} />
      )}
    </div>
  );
}

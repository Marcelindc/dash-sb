// Os três gráficos abaixo do slide dos kits: kits mais vendidos, kits por ER e estrutura e kits por consultor.
// Contam todos os kits de Natal (não só os da missão). O servidor já manda cortado: o gestor recebe kits e
// consultores só das próprias equipes; as equipes vêm inteiras para todos, porque é a competição.
// No computador os três cartões têm a mesma altura e a lista rola por dentro, com todos; no celular e no tablet
// aparecem os 10 primeiros e o "Ver todos" (sem rolagem dentro da rolagem), como no ranking.
import { useEffect, useRef, useState } from 'react';
import { CloudDownload } from 'lucide-react';
import { inteiro, kitsTexto, nomeCurto, nomeProprio, ordinal, plural } from './comum';
import { Escolha } from './Ranking';

const VISIVEIS = 10;

// Maior primeiro; empate divide a posição (1, 2, 2, 4) e fica em ordem alfabética. Quem não vendeu sai da lista.
function classificar(linhas) {
  const ordem = linhas.filter((l) => l.total > 0).sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
  let posicao = 0;
  return ordem.map((l, i) => {
    if (i === 0 || l.total !== ordem[i - 1].total) posicao = i + 1;
    return { ...l, posicao };
  });
}

function GraficoBarras({ titulo, apoio, filtro, linhas, semVenda, nomeSemVenda, vazio, quando, imagem, aoGerarImagem }) {
  const [inteira, setInteira] = useState(false);
  const listaRef = useRef(null);
  const prontas = classificar(linhas);
  const maior = prontas[0]?.total || 1;
  const fora = semVenda ?? linhas.length - prontas.length;

  // Se a equipe da pessoa ficou abaixo do que cabe no cartão, a lista já abre na altura dela.
  useEffect(() => {
    const lista = listaRef.current;
    if (!lista) return;
    const minha = lista.querySelector('[data-minha]');
    lista.scrollTop = 0;
    if (minha && minha.offsetTop + minha.offsetHeight > lista.clientHeight) lista.scrollTop = minha.offsetTop - lista.clientHeight / 2 + minha.offsetHeight / 2;
  }, [prontas.length]);
  const gerar = () => aoGerarImagem({
    titulo,
    subtitulo: imagem.subtitulo,
    primeira: imagem.primeira,
    arquivo: imagem.arquivo,
    colunas: [{ id: 'kits', nome: 'Kits' }, { id: 'dia', nome: quando === 'hoje' ? 'Hoje' : 'No dia' }],
    linhas: prontas.map((l) => ({
      posicao: l.posicao, nome: l.nome, apoio: l.apoio || l.codigo || '', destaque: l.destaque, fracao: l.total / maior,
      colunas: [{ texto: kitsTexto(l.total), tom: 'claro' }, { texto: l.dia ? `+${inteiro(l.dia)}` : '–', tom: l.dia ? 'bom' : 'vazio' }],
    })),
  });
  return (
    <section className="ck-cartao" aria-label={titulo}>
      <header>
        <div>
          <h3 className="ck-titulo">{titulo}</h3>
          <p>{apoio}</p>
        </div>
        <button type="button" className="ck-nuvem ck-nuvem-clara" title="Gerar imagem" aria-label={`Gerar imagem: ${titulo}`} disabled={!prontas.length} onClick={gerar}>
          <CloudDownload aria-hidden="true" />
        </button>
      </header>
      {filtro}
      {prontas.length ? (
        <ol ref={listaRef} className={`ck-barras ${inteira ? '' : 'ck-barras-curta'}`} tabIndex={0} aria-label={titulo}>
          {prontas.map((l) => (
            <li key={l.chave} data-minha={l.destaque || undefined} title={`${ordinal(l.posicao)} ${l.nomeInteiro}: ${kitsTexto(l.total)}${l.dia ? `, ${inteiro(l.dia)} ${quando}` : ''}`}>
              <b className="ck-pos">{ordinal(l.posicao)}</b>
              <span className="ck-barras-nome">
                <span>{l.codigo && <small>{l.codigo}</small>}{l.nome}</span>
                {l.apoio && <small>{l.apoio}</small>}
              </span>
              <b className="ck-barras-total">{inteiro(l.total)} <span>{plural(l.total, 'kit')}</span></b>
              <span className="ck-barras-dia">{l.dia ? `+${inteiro(l.dia)} ${quando}` : ''}</span>
              <i className="ck-barras-barra" style={{ width: `${Math.max((l.total / maior) * 100, 1.5)}%` }} aria-hidden="true" />
            </li>
          ))}
        </ol>
      ) : <p className="ck-barras-vazio">{vazio}</p>}
      {prontas.length > 0 && fora > 0 && <p className="ck-barras-nota">{inteiro(fora)} {fora === 1 ? nomeSemVenda[0] : nomeSemVenda[1]} ainda sem venda.</p>}
      {prontas.length > VISIVEIS && (
        <button type="button" className="ck-barras-mais" aria-expanded={inteira} onClick={() => setInteira((v) => !v)}>
          {inteira ? `Mostrar só os ${VISIVEIS} primeiros` : `Ver todos (${inteiro(prontas.length)})`}
        </button>
      )}
    </section>
  );
}

const semSufixo = (nome) => nome.replace(/\s*\(\d+\)$/, '');

export default function GraficosKits({ dados, minhas, aoGerarImagem }) {
  const [quais, setQuais] = useState('todos');
  const { escopo } = dados;
  const quando = dados.parcial ? 'hoje' : 'no dia';
  const varias = escopo.todas || escopo.equipes.length > 1;
  const onde = escopo.todas ? 'Todas as equipes' : escopo.equipes.length === 1 ? escopo.equipes[0].nome : `Suas ${escopo.equipes.length} equipes`;
  const sufixoArquivo = dados.data;

  const missao = quais === 'missao';
  const quantosDaMissao = dados.kits.filter((k) => k.premiado).length;
  const kits = dados.kits.filter((k) => !missao || k.premiado).map((k) => ({
    chave: k.codigo, codigo: k.codigo, nome: semSufixo(k.nome), nomeInteiro: `Kit ${semSufixo(k.nome)} (${k.codigo})`, total: k.kits_total, dia: k.kits_dia,
  }));
  const equipes = dados.equipes.map((e) => ({ chave: e.equipe, nome: e.nome, nomeInteiro: e.nome, total: e.kits_total, dia: e.kits_dia, destaque: minhas.has(e.equipe) }));
  const pessoas = dados.consultores.map((p) => ({
    chave: p.id, nome: nomeCurto(p.nome), nomeInteiro: `${nomeProprio(p.nome)} – ${p.equipe_nome}`, apoio: varias ? p.equipe_nome : '', total: p.kits_total, dia: p.kits_dia,
  }));

  return (
    <div className="ck-graficos">
      <GraficoBarras
        titulo="Kits mais vendidos"
        apoio={`${onde}, ${missao ? `só os ${quantosDaMissao} da missão` : 'todos os kits'}, com o aplicativo`}
        filtro={<Escolha rotulo="Quais kits" valor={quais} aoMudar={setQuais} opcoes={[{ id: 'todos', nome: 'Todos' }, { id: 'missao', nome: 'Campanha' }]} />}
        linhas={kits}
        nomeSemVenda={['kit', 'kits']}
        vazio={missao ? 'Nenhum kit da missão vendido ainda.' : 'Nenhum kit vendido ainda.'}
        quando={quando}
        imagem={{ subtitulo: `${onde}${missao ? ' · Kits da missão' : ''}`, primeira: 'Kit', arquivo: `kits_mais_vendidos_${missao ? 'missao_' : ''}${sufixoArquivo}` }}
        aoGerarImagem={aoGerarImagem}
      />
      <GraficoBarras
        titulo="Kits por ER e estrutura"
        apoio="Todas as equipes, todos os kits, com o aplicativo"
        linhas={equipes}
        nomeSemVenda={['equipe', 'equipes']}
        vazio="Nenhuma equipe vendeu ainda."
        quando={quando}
        imagem={{ subtitulo: 'Todas as equipes', primeira: 'Equipe', arquivo: `kits_por_equipe_${sufixoArquivo}` }}
        aoGerarImagem={aoGerarImagem}
      />
      <GraficoBarras
        titulo="Kits por consultor"
        apoio={`${escopo.todas ? 'Todas as equipes' : onde}, todos os kits que cada um finalizou`}
        linhas={pessoas}
        semVenda={dados.consultores_sem_venda}
        nomeSemVenda={['consultor', 'consultores']}
        vazio="Nenhum consultor vendeu ainda."
        quando={quando}
        imagem={{ subtitulo: escopo.todas ? 'Todas as equipes' : onde, primeira: 'Consultor', arquivo: `kits_por_consultor_${sufixoArquivo}` }}
        aoGerarImagem={aoGerarImagem}
      />
    </div>
  );
}

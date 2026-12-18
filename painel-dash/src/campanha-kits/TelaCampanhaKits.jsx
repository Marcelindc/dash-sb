// Página da campanha de kits (Missão de Natal SB), numa rolagem só: a missão da equipe com o ranking ao lado,
// os kits que valem prêmio, o dia a dia e, para a coordenação e os gestores, o giro de todos os kits com os gráficos.
import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { CAMPANHA_KITS_ATIVA, visualCampanha } from './configCampanhas';
import { mensagemErro, momento } from './comum';
import { Falha } from './Partes';
import Topo from './Topo';
import Ranking, { FiltrosRanking } from './Ranking';
import { DiaADia, KitsDaMissao, TodosOsKits } from './Secoes';
import { ImagemDoRanking, MissaoCumprida, Regras } from './Janelas';
import DetalheConsultor from './DetalheConsultor';
import Gestao from './Gestao';
import './campanha-kits.css';

const CHAVE_OPCOES = 'dashSbCampanhaKitsRanking';
const lerOpcoes = () => {
  const padrao = { modo: 'geral', quem: 'equipes', data: '' };
  try { return { ...padrao, ...JSON.parse(sessionStorage.getItem(CHAVE_OPCOES) || '{}'), data: '' }; } catch { return padrao; }
};

export default function TelaCampanhaKits({ apiUrl, usuario = '', refreshToken = 0, slug = CAMPANHA_KITS_ATIVA, aoMudarAcesso }) {
  const visual = visualCampanha(slug);
  const [equipe, setEquipe] = useState('');
  const [opcoes, setOpcoes] = useState(lerOpcoes);
  const [tentativa, setTentativa] = useState(0);
  const [resposta, setResposta] = useState({ equipe: null, painel: null, recebidoEm: 0, erro: '' });
  const [janela, setJanela] = useState(null); // { tipo, dados }
  const [festa, setFesta] = useState(null);
  const jaFestejadas = useRef(new Set());
  const fechar = () => setJanela(null);
  const recarregar = () => setTentativa((t) => t + 1);

  // O card dos 50 kits abre sozinho uma vez por pessoa; quem guarda que já foi visto é o servidor.
  const comemorar = useCallback((painel) => {
    const chave = `missao_cumprida:${painel.equipe}`;
    if (!painel.celebrar.includes('missao_cumprida') || jaFestejadas.current.has(chave)) return;
    jaFestejadas.current.add(chave);
    setFesta(painel.missao);
    axios.post(`${apiUrl}/campanha-kits/${slug}/conquistas/vistas`, { conquistas: [chave] }).catch(() => undefined);
  }, [apiUrl, slug]);

  useEffect(() => {
    const controle = new AbortController();
    axios.get(`${apiUrl}/campanha-kits/${slug}/painel`, { params: { equipe: equipe || undefined }, signal: controle.signal })
      .then((r) => {
        setResposta({ equipe, painel: r.data, recebidoEm: Date.now(), erro: '' });
        comemorar(r.data);
      })
      .catch((erro) => {
        if (axios.isCancel(erro)) return;
        setResposta((a) => ({ ...a, equipe, erro: mensagemErro(erro, 'Não foi possível carregar a campanha.') }));
      });
    return () => controle.abort();
  }, [apiUrl, slug, equipe, refreshToken, tentativa, comemorar]);

  const mudarOpcoes = (novas) => {
    const juntas = { ...opcoes, ...novas };
    setOpcoes(juntas);
    try { sessionStorage.setItem(CHAVE_OPCOES, JSON.stringify({ modo: juntas.modo, quem: juntas.quem })); } catch { /* só não fica lembrado */ }
  };

  const { painel, erro, recebidoEm } = resposta;
  if (!painel) {
    return (
      <div className="ck">
        {erro ? <Falha mensagem={erro} aoTentar={() => { setResposta((a) => ({ ...a, erro: '' })); recarregar(); }} /> : (
          <div className="ck-topo" aria-busy="true" aria-label="Carregando a campanha"><div className="ck-esqueleto ck-palco" /><div className="ck-esqueleto ck-ranking" /></div>
        )}
      </div>
    );
  }

  const { acesso, atualizacao } = painel;
  const trocando = resposta.equipe !== equipe;
  const comum = { painel, apiUrl, slug, visual, refreshToken, usuario };
  const opcoesValidas = acesso.ve_consultores ? opcoes : { ...opcoes, quem: 'equipes' };

  return (
    <div className="ck ck-pagina">
      <div className="ck-barra">
        <p>
          {atualizacao.kits_em ? `Atualizado em ${momento(atualizacao.kits_em)}` : 'Aguardando a primeira atualização dos kits'}
          {acesso.nivel === 'total' && <button type="button" onClick={() => setJanela({ tipo: 'gestao' })}>Gestão{acesso.dono && !acesso.liberada ? ' (só você vê a campanha)' : ''}</button>}
        </p>
        <FiltrosRanking acesso={acesso} opcoes={opcoesValidas} aoMudarOpcoes={mudarOpcoes} lugar="ck-filtros-fora" />
      </div>
      {erro && !trocando && <p role="alert" className="ck-alerta">{erro} Os números são da última atualização.</p>}

      <div className={`ck-topo ${trocando ? 'ck-trocando' : ''}`}>
        <Topo {...comum} recebidoEm={recebidoEm} aoEscolherEquipe={setEquipe} aoAbrirRegras={() => setJanela({ tipo: 'regras' })} aoRever={() => setFesta(painel.missao)} />
        <Ranking
          {...comum}
          opcoes={opcoesValidas}
          aoMudarOpcoes={mudarOpcoes}
          aoEscolherEquipe={setEquipe}
          aoAbrirConsultor={(dados) => setJanela({ tipo: 'consultor', dados })}
          aoGerarImagem={(dados) => setJanela({ tipo: 'imagem', dados })}
        />
      </div>
      <KitsDaMissao {...comum} />
      <DiaADia {...comum} />
      {acesso.ve_todos_kits && <TodosOsKits {...comum} aoGerarImagem={(dados) => setJanela({ tipo: 'imagem', dados })} />}

      {janela?.tipo === 'regras' && <Regras campanha={painel.campanha} aoFechar={fechar} />}
      {janela?.tipo === 'imagem' && <ImagemDoRanking pedido={janela.dados} visual={visual} usuario={usuario} atualizadoEm={atualizacao.kits_em} aoFechar={fechar} />}
      {janela?.tipo === 'consultor' && <DetalheConsultor {...comum} consultor={janela.dados} aoFechar={fechar} aoMudarPagamento={recarregar} />}
      {janela?.tipo === 'gestao' && <Gestao {...comum} aoFechar={fechar} aoMudarLiberacao={() => { recarregar(); aoMudarAcesso?.(); }} />}
      {festa && <MissaoCumprida visual={visual} missao={festa} aoFechar={() => setFesta(null)} />}
    </div>
  );
}

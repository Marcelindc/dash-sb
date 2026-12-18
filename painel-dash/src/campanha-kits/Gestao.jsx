// Janela de gestão (só quem vê tudo): liberar a campanha, conferir o que não contou e baixar o relatório único.
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Download, Eye, EyeOff } from 'lucide-react';
import { gerarPlanilhaRelatorio } from '../relatorios/planilhaRelatorio';
import { baixarArquivo, dataCompleta, diaMes, inteiro, kitsTexto, mensagemErro, momento, nomeProprio, plural, semAcento } from './comum';
import { Esqueleto, Falha, Janela } from './Partes';

const MOTIVOS = {
  conta: 'Contaram para a missão',
  app: 'Pedidos do aplicativo ou venda direta',
  pedido_nao_encontrado: 'Pedido ainda não está na Consulta de Pedidos',
  situacao_invalida: 'Pedido cancelado ou sem situação válida',
  fora_das_equipes: 'Equipe que não participa da missão',
  fora_do_periodo: 'Fora do período da missão',
  sem_finalizador: 'Sem usuário de finalização',
};
const nomeMotivo = (m) => MOTIVOS[m] || m;

function Liberacao({ apiUrl, slug, liberada, aoMudar }) {
  const [confirmar, setConfirmar] = useState(false);
  const [estado, setEstado] = useState({ enviando: false, erro: '' });
  const gravar = async () => {
    setEstado({ enviando: true, erro: '' });
    try {
      await axios.put(`${apiUrl}/campanha-kits/${slug}/liberacao`, { liberada: !liberada });
      setConfirmar(false);
      setEstado({ enviando: false, erro: '' });
      aoMudar();
    } catch (erro) {
      setEstado({ enviando: false, erro: mensagemErro(erro, 'Não foi possível mudar a liberação.') });
    }
  };
  const Icone = liberada ? Eye : EyeOff;
  return (
    <section className={`rounded-2xl p-4 ${liberada ? 'bg-[#e7f6ec]' : 'bg-[#fff1d2]'}`}>
      <div className="flex flex-wrap items-center gap-3">
        <Icone size={22} className={liberada ? 'text-[#16703a]' : 'text-[#7a4d02]'} aria-hidden="true" />
        <div className="min-w-0 flex-[1_1_220px]">
          <h3 className="text-[15px] font-bold">{liberada ? 'A campanha está no ar' : 'Só você está vendo a campanha'}</h3>
          <p className="text-sm text-[#3d5a5d]">{liberada ? 'A coordenação, os gestores de unidade e os donos de estrutura já veem a campanha. As contas de consultor, não.' : 'Confira os números antes de abrir para a coordenação, os gestores e os donos de estrutura.'}</p>
        </div>
        {!confirmar && <button type="button" onClick={() => setConfirmar(true)} className={`h-11 rounded-xl px-4 text-sm font-semibold ${liberada ? 'border border-[#b9d8c4] bg-white text-[#16703a]' : 'bg-[#0f6b45] text-white hover:bg-[#0b5336]'}`}>{liberada ? 'Fechar a campanha' : 'Liberar a campanha'}</button>}
      </div>
      {confirmar && (
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-black/10 pt-3">
          <p className="flex-1 text-sm font-medium">{liberada ? 'A campanha vai sumir do DASH de todos, menos do seu. Deseja fechar?' : 'A coordenação, os gestores de unidade e os donos de estrutura vão ver a campanha agora. Deseja liberar?'}</p>
          <button type="button" onClick={() => setConfirmar(false)} className="h-11 rounded-xl px-3 text-sm font-semibold text-[#526d70]">Voltar</button>
          <button type="button" disabled={estado.enviando} onClick={gravar} className="h-11 rounded-xl bg-[#712231] px-4 text-sm font-semibold text-white disabled:opacity-50">{estado.enviando ? 'Gravando...' : liberada ? 'Fechar a campanha' : 'Liberar a campanha'}</button>
        </div>
      )}
      {estado.erro && <p role="alert" className="mt-2 text-sm font-medium text-[#a3243b]">{estado.erro}</p>}
    </section>
  );
}

function Bloco({ titulo, apoio, vazio, linhas, desenhar }) {
  const [tudo, setTudo] = useState(false);
  const visiveis = tudo ? linhas : linhas.slice(0, 6);
  return (
    <section>
      <h3 className="text-[15px] font-bold">{titulo}</h3>
      {apoio && <p className="mt-0.5 text-sm leading-relaxed text-[#526d70]">{apoio}</p>}
      {!linhas.length ? <p className="mt-2 rounded-xl bg-[#f4f8f8] px-4 py-3 text-sm text-[#526d70]">{vazio}</p> : (
        <ul className="mt-2 divide-y divide-[#edf2f3] rounded-2xl border border-[#e3ecee] px-4">{visiveis.map(desenhar)}</ul>
      )}
      {linhas.length > 6 && <button type="button" onClick={() => setTudo((v) => !v)} className="mt-1 h-11 text-sm font-semibold text-[#036b70] underline underline-offset-4">{tudo ? 'Mostrar menos' : `Ver os ${linhas.length}`}</button>}
    </section>
  );
}

const Linha = ({ titulo, apoio, valor }) => (
  <li className="flex items-center justify-between gap-3 py-2.5 text-sm">
    <span className="min-w-0"><b className="block truncate font-semibold">{titulo}</b><span className="block truncate text-[13px] text-[#526d70]">{apoio}</span></span>
    <span className="shrink-0 font-semibold tabular-nums">{valor}</span>
  </li>
);

export default function Gestao({ apiUrl, slug, painel, usuario, aoFechar, aoMudarLiberacao }) {
  const [estado, setEstado] = useState({ conferencia: null, envios: [], erro: '' });
  const [tentativa, setTentativa] = useState(0);
  const [baixando, setBaixando] = useState({ ativo: false, erro: '' });
  const { acesso, campanha } = painel;
  useEffect(() => {
    const controle = new AbortController();
    const base = `${apiUrl}/campanha-kits/${slug}`;
    Promise.all([axios.get(`${base}/conferencia`, { signal: controle.signal }), axios.get(`${base}/envios`, { signal: controle.signal })])
      .then(([c, e]) => setEstado({ conferencia: c.data, envios: e.data.uploads, erro: '' }))
      .catch((erro) => { if (!axios.isCancel(erro)) setEstado({ conferencia: null, envios: [], erro: mensagemErro(erro, 'Não foi possível carregar a conferência.') }); });
    return () => controle.abort();
  }, [apiUrl, slug, tentativa]);

  const baixar = async () => {
    setBaixando({ ativo: true, erro: '' });
    try {
      const { data } = await axios.get(`${apiUrl}/campanha-kits/${slug}/relatorio`);
      const colunas = [
        ['data', 'Data de captação', 'texto', (l) => dataCompleta(l.data)], ['hora', 'Hora', 'texto'], ['pedido', 'Pedido', 'texto'], ['codigo', 'Código', 'texto'], ['kit', 'Kit', 'texto'], ['qtde', 'Qtde', 'inteiro'],
        ['cod_finalizador', 'Cód. finalização', 'texto'], ['finalizador', 'Usuário de finalização', 'texto', (l) => nomeProprio(l.finalizador)], ['equipe', 'Estrutura/ER', 'texto'], ['situacao', 'Situação comercial', 'texto'], ['meio', 'Meio de captação', 'texto'],
        ['vale_premio', 'Kit da missão', 'texto', (l) => (l.vale_premio ? 'Sim' : 'Não')], ['motivo', 'Contagem', 'texto', (l) => nomeMotivo(l.motivo)], ['premio', 'Premiação', 'moeda', (l) => l.premio_centavos / 100],
      ].map(([id, rotulo, tipo, valor]) => ({ id, rotulo, tipo, ...(valor ? { valor } : {}) }));
      const blob = gerarPlanilhaRelatorio({ titulo: 'RELATÓRIO ÚNICO DOS KITS DE NATAL', grupo: `${campanha.nome} • ${diaMes(campanha.inicio)} a ${diaMes(campanha.fim)}`, baseAtualizada: momento(painel.atualizacao.kits_em), colunas, linhas: data.linhas }, { geradoPor: usuario, geradoEm: momento(new Date().toISOString()) });
      baixarArquivo(blob, `todos_os_kits_de_natal_${painel.hoje}.xlsx`);
      setBaixando({ ativo: false, erro: '' });
    } catch (erro) {
      setBaixando({ ativo: false, erro: mensagemErro(erro, 'Não foi possível gerar o relatório.') });
    }
  };

  const baixarConsultores = async () => {
    setBaixando({ ativo: true, erro: '' });
    try {
      const { data } = await axios.get(`${apiUrl}/campanha-kits/${slug}/consultores`);
      const moeda = (campo) => (l) => l[campo] / 100;
      const colunas = [
        { id: 'posicao', rotulo: 'Posição', tipo: 'inteiro' },
        { id: 'nome', rotulo: 'Consultor', tipo: 'texto', valor: (l) => (l.id ? nomeProprio(l.nome) : l.nome) },
        { id: 'equipe_nome', rotulo: 'Estrutura/ER', tipo: 'texto' },
        { id: 'equipe_kits', rotulo: 'Kits da equipe', tipo: 'inteiro' },
        { id: 'kits_total', rotulo: 'Kits do consultor', tipo: 'inteiro' },
        { id: 'acumulado', rotulo: 'Premiação acumulada', tipo: 'moeda', valor: moeda('acumulado_centavos') },
        { id: 'liberado', rotulo: 'Premiação liberada', tipo: 'moeda', valor: moeda('liberado_centavos') },
        { id: 'pago', rotulo: 'Já pago', tipo: 'moeda', valor: moeda('pago_centavos') },
        { id: 'a_pagar', rotulo: 'A pagar', tipo: 'moeda', valor: moeda('a_pagar_centavos') },
      ];
      const total = { nome: 'TOTAL' };
      ['kits_total', 'acumulado_centavos', 'liberado_centavos', 'pago_centavos', 'a_pagar_centavos'].forEach((campo) => { total[campo] = data.consultores.reduce((s, l) => s + Number(l[campo] || 0), 0); });
      const blob = gerarPlanilhaRelatorio({ titulo: `RELATÓRIO CONSULTORES ${campanha.nome}`, grupo: `Todas as equipes • até ${dataCompleta(data.data)}`, baseAtualizada: momento(painel.atualizacao.kits_em), colunas, linhas: data.consultores, total }, { geradoPor: usuario, geradoEm: momento(new Date().toISOString()) });
      baixarArquivo(blob, `${semAcento(campanha.nome).replace(/\s+/g, '_')}_consultores_${data.data}.xlsx`);
      setBaixando({ ativo: false, erro: '' });
    } catch (erro) {
      setBaixando({ ativo: false, erro: mensagemErro(erro, 'Não foi possível gerar o relatório.') });
    }
  };

  const c = estado.conferencia;
  return (
    <Janela titulo="Gestão da campanha" aoFechar={aoFechar} largura="sm:max-w-2xl">
      <div className="space-y-6">
        {acesso.dono && <Liberacao apiUrl={apiUrl} slug={slug} liberada={acesso.liberada} aoMudar={aoMudarLiberacao} />}
        <section>
          <h3 className="text-[15px] font-bold">Relatórios em Excel</h3>
          <div className="mt-2 flex flex-wrap gap-2.5">
            <button type="button" disabled={baixando.ativo} onClick={baixarConsultores} className="ck-botao"><Download size={17} aria-hidden="true" /> Consultores e prêmios</button>
            <button type="button" disabled={baixando.ativo} onClick={baixar} className="ck-botao ck-botao-leve"><Download size={17} aria-hidden="true" /> Todos os kits, pedido a pedido</button>
          </div>
          {baixando.erro && <p role="alert" className="mt-2 text-sm font-medium text-[#a3243b]">{baixando.erro}</p>}
        </section>
        {estado.erro ? <Falha mensagem={estado.erro} aoTentar={() => setTentativa((t) => t + 1)} /> : !c ? <Esqueleto linhas={4} altura={84} /> : (
          <>
            <Bloco
              titulo="O que aconteceu com cada kit da missão"
              vazio="Nenhum kit recebido ainda."
              linhas={Object.entries(c.motivos).sort((a, b) => b[1] - a[1])}
              desenhar={([motivo, kits]) => <Linha key={motivo} titulo={nomeMotivo(motivo)} valor={kitsTexto(kits)} />}
            />
            <Bloco
              titulo="Vendas para revendedoras de outra equipe"
              apoio={campanha.credito === 'finalizador' ? 'Contam para quem finalizou a venda e para a equipe dessa pessoa.' : 'Contam para a equipe da revendedora e não geram prêmio para quem vendeu.'}
              vazio="Nenhuma venda desse tipo."
              linhas={c.vendas_para_outra_equipe}
              desenhar={(l) => <Linha key={`${l.id}|${l.equipe_pedido}`} titulo={nomeProprio(l.nome)} apoio={`${l.equipe_consultor} vendeu para ${l.equipe_pedido}`} valor={kitsTexto(l.kits)} />}
            />
            <Bloco
              titulo="Vendas de quem não está na lista de consultores"
              apoio="Contam para a equipe da revendedora, mas não geram prêmio, porque quem vendeu não está no cadastro."
              vazio="Todos os vendedores estão na lista."
              linhas={c.sem_cadastro}
              desenhar={(l) => <Linha key={`${l.id}|${l.equipe}`} titulo={nomeProprio(l.nome)} apoio={`${l.equipe}, código ${l.id}`} valor={kitsTexto(l.kits)} />}
            />
            <Bloco
              titulo="Pedidos que não contaram"
              vazio="Nenhum pedido ficou de fora."
              linhas={c.nao_contados}
              desenhar={(l, i) => <Linha key={`${l.pedido}|${l.codigo}|${i}`} titulo={`Pedido ${l.pedido}`} apoio={`${nomeMotivo(l.motivo)}${l.finalizador ? `, ${nomeProprio(l.finalizador)}` : ''}`} valor={kitsTexto(l.qtde)} />}
            />
            <Bloco
              titulo="Últimos envios da base de kits"
              vazio="Nenhum envio ainda. O robô envia logo depois de cada atualização das vendas, de hora em hora."
              linhas={estado.envios}
              desenhar={(l) => <Linha key={l.id} titulo={momento(l.criado_em)} apoio={`${inteiro(l.linhas)} ${plural(l.linhas, 'linha')}, por ${nomeProprio(l.usuario_nome)}`} valor={kitsTexto(l.kits)} />}
            />
          </>
        )}
      </div>
    </Janela>
  );
}

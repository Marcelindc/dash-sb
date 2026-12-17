// Janela de um consultor: prêmio, kits por dia, kits por produto e (para o responsável) pagamento.
import { useEffect, useState } from 'react';
import axios from 'axios';
import { CircleCheck } from 'lucide-react';
import { diaMes, inteiro, kitsTexto, mensagemErro, nomeProprio, oOuA, reais } from './comum';
import { Barra, Esqueleto, Falha, Janela } from './Partes';
import { visualCampanha } from './configCampanhas';

// "1.234,56" → 123456 centavos, sem passar por número quebrado.
const paraCentavos = (texto) => {
  const limpo = String(texto || '').replace(/[^\d,]/g, '');
  if (!/^\d+(,\d{0,2})?$/.test(limpo)) return 0;
  const [inteiros, centavos = ''] = limpo.split(',');
  return Number(inteiros) * 100 + Number(centavos.padEnd(2, '0'));
};
const paraCampo = (centavos) => (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, useGrouping: false });

function Pagamento({ apiUrl, slug, consultor, premio, aoRegistrar }) {
  const [valor, setValor] = useState(() => paraCampo(premio.a_pagar_centavos));
  const [observacao, setObservacao] = useState('');
  const [estorno, setEstorno] = useState(false);
  const [estado, setEstado] = useState({ enviando: false, erro: '', ok: '' });
  const centavos = paraCentavos(valor);
  const limite = estorno ? premio.pago_centavos : premio.a_pagar_centavos;
  const invalido = !centavos || centavos > limite;
  const enviar = async (e) => {
    e.preventDefault();
    if (invalido || estado.enviando) return;
    setEstado({ enviando: true, erro: '', ok: '' });
    try {
      const r = await axios.post(`${apiUrl}/campanha-kits/${slug}/pagamentos`, { consultor: consultor.id, valor_centavos: estorno ? -centavos : centavos, observacao });
      setEstado({ enviando: false, erro: '', ok: `${estorno ? 'Estorno' : 'Pagamento'} de ${reais(centavos)} registrado.` });
      setObservacao('');
      setEstorno(false);
      setValor(paraCampo(r.data.premio.a_pagar_centavos));
      aoRegistrar(r.data.premio);
    } catch (erro) {
      setEstado({ enviando: false, erro: mensagemErro(erro, 'Não foi possível registrar o pagamento.'), ok: '' });
    }
  };
  const trocarModo = () => {
    setValor(estorno ? paraCampo(premio.a_pagar_centavos) : '');
    setEstorno((v) => !v);
    setEstado({ enviando: false, erro: '', ok: '' });
  };
  return (
    <form onSubmit={enviar} className="rounded-2xl border border-[#e3ecee] p-4">
      <h3 className="text-[15px] font-bold">{estorno ? 'Estornar pagamento' : 'Registrar pagamento'}</h3>
      <p className="mt-0.5 text-sm text-[#526d70]">Só anota que o valor foi pago. O DASH não faz a transferência.</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-[150px_minmax(0,1fr)]">
        <label className="text-[13px] font-semibold text-[#526d70]">Valor (R$)
          <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#dbe6e8] px-3 text-base font-bold tabular-nums text-[#17393b]" />
        </label>
        <label className="text-[13px] font-semibold text-[#526d70]">Observação (opcional)
          <input maxLength={200} value={observacao} onChange={(e) => setObservacao(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#dbe6e8] px-3 text-sm text-[#17393b]" />
        </label>
      </div>
      {centavos > limite && <p className="mt-2 text-sm font-medium text-[#a3243b]">O máximo é {reais(limite)}.</p>}
      {estado.erro && <p role="alert" className="mt-2 text-sm font-medium text-[#a3243b]">{estado.erro}</p>}
      {estado.ok && <p role="status" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#16703a]"><CircleCheck size={16} aria-hidden="true" /> {estado.ok}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={invalido || estado.enviando} className={`h-11 rounded-xl px-5 text-sm font-semibold text-white disabled:opacity-45 ${estorno ? 'bg-[#8f1d2c]' : 'bg-[#0f6b45]'}`}>
          {estado.enviando ? 'Registrando...' : estorno ? 'Registrar estorno' : 'Registrar pagamento'}
        </button>
        {premio.pago_centavos > 0 && (
          <button type="button" onClick={trocarModo} className="h-11 px-2 text-sm font-semibold text-[#526d70] underline underline-offset-4">{estorno ? 'Voltar para pagamento' : 'Estornar um pagamento'}</button>
        )}
      </div>
    </form>
  );
}

export default function DetalheConsultor({ apiUrl, slug, painel, consultor, aoFechar, aoMudarPagamento }) {
  const { data, campanha, acesso } = painel;
  const visual = visualCampanha(slug);
  const [estado, setEstado] = useState({ dados: null, erro: '' });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    axios.get(`${apiUrl}/campanha-kits/${slug}/consultores/${encodeURIComponent(consultor.id)}`, { params: { data }, signal: controle.signal })
      .then((r) => setEstado({ dados: r.data.consultor, erro: '' }))
      .catch((erro) => { if (!axios.isCancel(erro)) setEstado({ dados: null, erro: mensagemErro(erro, 'Não foi possível carregar este consultor.') }); });
    return () => controle.abort();
  }, [apiUrl, slug, consultor.id, data, tentativa]);
  const { dados, erro } = estado;
  const nomes = Object.fromEntries(campanha.kits.map((k) => [k.codigo, k.nome]));
  const maior = Math.max(...(dados?.kits || []).map((k) => k.kits), 1);
  const maiorDia = Math.max(...(dados?.dias || []).map((d) => d.kits || 0), 1);
  const registrou = (premio) => {
    setEstado((a) => ({ ...a, dados: { ...a.dados, premio: { ...a.dados.premio, ...premio } } }));
    aoMudarPagamento();
  };
  return (
    <Janela titulo={nomeProprio(consultor.nome)} apoio={`${consultor.equipe_nome}, até ${diaMes(data)}`} aoFechar={aoFechar} largura="sm:max-w-2xl">
      {erro ? <Falha mensagem={erro} aoTentar={() => { setEstado({ dados: null, erro: '' }); setTentativa((t) => t + 1); }} /> : !dados ? <Esqueleto linhas={4} altura={90} /> : (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Kits na campanha', inteiro(dados.kits_total)],
              ['Prêmio', reais(dados.premio.acumulado_centavos)],
              [dados.premio.liberada ? 'Liberado' : 'Aguardando os 50', reais(dados.premio.liberada ? dados.premio.liberado_centavos : dados.premio.bloqueado_centavos)],
              ['Pago', reais(dados.premio.pago_centavos)],
            ].map(([rotulo, valor]) => (
              <div key={rotulo}>
                <dt className="text-[13px] text-[#526d70]">{rotulo}</dt>
                <dd className="ck-titulo mt-0.5 text-lg">{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm leading-relaxed text-[#526d70]">
            {oOuA(dados.equipe_nome)} tem {kitsTexto(dados.equipe_kits)}{dados.equipe_faltam ? ` e precisa de mais ${inteiro(dados.equipe_faltam)} para desbloquear a premiação.` : ' e já desbloqueou a premiação.'}
            {dados.kits_outra_equipe > 0 && ` Além destes, ${kitsTexto(dados.kits_outra_equipe)} ${dados.kits_outra_equipe === 1 ? 'foi vendido para revendedora de outra equipe e não entra' : 'foram vendidos para revendedoras de outras equipes e não entram'} no prêmio.`}
          </p>
          <section>
            <h3 className="mb-2 text-[15px] font-bold">Kits por dia</h3>
            <ol className="ck-barrinhas">
              {dados.dias.filter((d) => !d.futuro && d.data <= data).map((d) => (
                <li key={d.data} title={`${diaMes(d.data)}: ${kitsTexto(d.kits)}`}><b>{inteiro(d.kits)}</b><i style={{ height: `${(d.kits / maiorDia) * 64}px` }} />{diaMes(d.data).slice(0, 2)}</li>
              ))}
            </ol>
          </section>
          <section>
            <h3 className="mb-3 text-[15px] font-bold">Kits por produto</h3>
            <ul className="space-y-3">
              {[...dados.kits].sort((a, b) => b.kits - a.kits).map((k) => (
                <li key={k.codigo} className="grid grid-cols-[52px_minmax(0,1fr)_36px] items-center gap-3">
                  <img src={visual.recorteKit(k.codigo)} alt="" width="530" height="400" loading="lazy" className="h-10 w-[52px] object-contain" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{nomes[k.codigo] || k.codigo}</span>
                    <span className="mt-1 block"><Barra fracao={k.kits / maior} rotulo={nomes[k.codigo]} /></span>
                  </span>
                  <b className="text-right tabular-nums">{inteiro(k.kits)}</b>
                </li>
              ))}
            </ul>
          </section>
          {acesso.dono && (dados.premio.a_pagar_centavos > 0 || dados.premio.pago_centavos > 0) && (
            <Pagamento apiUrl={apiUrl} slug={slug} consultor={consultor} premio={dados.premio} aoRegistrar={registrou} />
          )}
        </div>
      )}
    </Janela>
  );
}

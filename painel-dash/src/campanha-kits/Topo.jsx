// O quadro principal: título, contagem, mascotes com os kits e a trilha da equipe.
// Tudo é medido pela largura do próprio quadro (unidade cqw no CSS), então a arte mantém a proporção
// em qualquer tela. No celular os mesmos elementos viram uma coluna.
import { Check, ChevronDown, CircleHelp, Lock } from 'lucide-react';
import { diaMes, inteiro, kitsTexto, plural, useContagemRegressiva } from './comum';
import Neve from './Neve';

function Contagem({ painel, recebidoEm }) {
  const { campanha, estado, agora } = painel;
  const antes = estado === 'antes';
  const { acabou, dias, horas, minutos } = useContagemRegressiva(antes ? campanha.comeca_em : campanha.encerra_em, agora, recebidoEm);
  if (estado === 'encerrada' || (acabou && !antes)) return <p className="ck-termina">A missão terminou em {diaMes(campanha.fim)}</p>;
  return (
    <div>
      <p className="ck-termina">{antes ? 'Começa em' : 'Termina em'}</p>
      <div className="ck-relogio" role="timer" aria-label={`${antes ? 'Começa' : 'Termina'} em ${dias} ${plural(dias, 'dia')}, ${horas} ${plural(horas, 'hora')} e ${minutos} ${plural(minutos, 'minuto')}`}>
        {[[dias, plural(dias, 'dia')], [horas, plural(horas, 'hora')], [minutos, 'min']].map(([valor, nome]) => (
          <span key={nome} aria-hidden="true"><b className="ck-titulo">{String(valor).padStart(2, '0')}</b>{nome}</span>
        ))}
      </div>
    </div>
  );
}

// Pontos da trilha em porcentagem da caixa dela. A linha passa pelo centro de cada um.
const PONTOS = [[5.5, 60], [27.5, 38], [50, 62], [72, 40], [94, 54]];
const CAMINHO = PONTOS.map(([x, y], i) => {
  if (!i) return `M${x * 10} ${y * 1.6}`;
  const [xa, ya] = PONTOS[i - 1];
  const meio = ((xa + x) / 2) * 10;
  return `C${meio} ${ya * 1.6} ${meio} ${y * 1.6} ${x * 10} ${y * 1.6}`;
}).join(' ');

function Trilha({ missao, etapas, visual }) {
  const kits = missao.kits_equipe;
  // Trecho verde: entre uma etapa e a próxima ele cresce kit a kit.
  const feitas = etapas.filter((e) => kits >= e.kits).length;
  const proxima = etapas[feitas];
  const anterior = etapas[feitas - 1];
  const andado = !feitas ? 0 : !proxima ? etapas.length - 1 : feitas - 1 + (kits - anterior.kits) / (proxima.kits - anterior.kits);
  return (
    <div className="ck-trilha" role="img" aria-label={`Trilha da missão: ${feitas} de ${etapas.length} etapas. ${kitsTexto(kits)} de ${etapas[etapas.length - 1].kits}.`}>
      <svg viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden="true">
        <path d={CAMINHO} className="ck-trilha-sombra" />
        <path d={CAMINHO} className="ck-trilha-base" />
        <path d={CAMINHO} className="ck-trilha-pontos" />
        {andado > 0 && <path d={CAMINHO} pathLength={etapas.length - 1} strokeDasharray={`${andado} 9`} className="ck-trilha-feita" />}
      </svg>
      {etapas.map((etapa, i) => {
        const feita = kits >= etapa.kits;
        const ultima = i === etapas.length - 1;
        const [x, y] = PONTOS[i] || PONTOS[PONTOS.length - 1];
        return (
          <span key={etapa.kits} className={`ck-no ${feita ? 'ck-no-feito' : ''} ${ultima ? 'ck-no-final' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} title={`${etapa.kits} kits: ${etapa.nome}`}>
            <img src={ultima && feita ? visual.presenteAberto : visual.trilha[i]} alt="" width="272" height="272" />
            <i className="ck-selo">{feita ? <Check strokeWidth={3.5} /> : <Lock strokeWidth={2.6} />}</i>
          </span>
        );
      })}
    </div>
  );
}

export default function Topo({ painel, visual, recebidoEm, aoEscolherEquipe, aoAbrirRegras, aoRever }) {
  const { missao, campanha, acesso, estado } = painel;
  const meta = campanha.meta_equipe;
  const varias = acesso.equipes.length > 1;
  return (
    <section className="ck-palco" aria-label={campanha.nome}>
      <img className="ck-cenario" src={visual.cenario} alt="" width="1881" height="836" fetchPriority="high" />
      <Neve />
      <div className="ck-abertura">
        <div className="ck-sem-neve" data-sem-neve="">
          <h1 className="ck-titulo">
            Missão de <span><i>N</i>atal</span>
            <svg viewBox="0 0 300 40" aria-hidden="true"><path d="M2 37C62 15 142 4 298 7c1 1 1 5-1 6C160 10 78 19 4 38c-2 .6-3-.4-2-1Z" /></svg>
          </h1>
          <p className="ck-chamada">{campanha.chamada}</p>
        </div>
        <div className="ck-sem-neve" data-sem-neve="">
          <Contagem painel={painel} recebidoEm={recebidoEm} />
          <button type="button" className="ck-como" onClick={aoAbrirRegras}><CircleHelp aria-hidden="true" /> Como funciona?</button>
        </div>
      </div>
      <img className="ck-mascotes" src={visual.mascotesComKits} alt="Mascotes do Grupo SB com os cinco kits da campanha" width="2200" height="731" />
      <Trilha missao={missao} etapas={campanha.etapas} visual={visual} />
      <div className="ck-placar">
        {varias ? (
          <label>
            <span className="sr-only">Equipe na trilha</span>
            <select value={painel.equipe} onChange={(e) => aoEscolherEquipe(e.target.value)}>
              {acesso.equipes.map((e) => <option key={e.chave} value={e.chave}>{e.nome}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
        ) : <p className="ck-placar-equipe">{missao.nome}</p>}
        <p className="ck-placar-kits">{missao.liberada ? `${kitsTexto(missao.kits_equipe)} da equipe` : `${inteiro(missao.kits_equipe)}/${meta} kits da equipe`}</p>
        {missao.liberada
          ? <button type="button" onClick={aoRever}>Missão cumprida em {diaMes(missao.liberada_em)}</button>
          : <p>{estado === 'encerrada' ? `${missao.faltam === 1 ? 'Faltou' : 'Faltaram'} ${kitsTexto(missao.faltam)} para habilitar a campanha` : `${missao.faltam === 1 ? 'Falta' : 'Faltam'} ${kitsTexto(missao.faltam)} para habilitar a campanha`}</p>}
      </div>
    </section>
  );
}

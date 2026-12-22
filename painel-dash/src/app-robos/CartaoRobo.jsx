import { useEffect, useState } from 'react';
import { RELATORIOS, TODAS_AS_BASES, situacaoDeTodas, situacaoDoRelatorio, situacaoDoRobo, textoDoComando } from './situacao';
import { hora, quando } from './tempo';

/** Comando ainda sem resposta do robô (e dentro dos 30 min de validade). */
function pendente(c) {
  return !c.concluido_em && !c.vencido;
}

function estadoDoComando(c, semSinal) {
  if (c.concluido_em) return { texto: c.resultado || (c.ok ? 'Feito.' : 'Não deu certo.'), classe: c.ok ? 'ok' : 'falha' };
  if (c.vencido) return { texto: 'O robô não pegou em 30 min: o pedido perdeu a validade.', classe: 'falha' };
  if (c.entregue_em) return { texto: `O robô recebeu às ${hora(c.entregue_em)} e está fazendo…`, classe: 'esperando' };
  if (semSinal) return { texto: 'Esperando o robô voltar a dar sinal (o pedido vale por 30 min)…', classe: 'esperando' };
  return { texto: 'Esperando o robô pegar (até 1 min)…', classe: 'esperando' };
}

/** Texto longo (o resultado do Ligar conta o dia inteiro): 3 linhas, e um toque abre o resto. */
function TextoLongo({ texto, classe }) {
  const [aberto, setAberto] = useState(false);
  return (
    <p className={`rsb-lista-texto ${classe}${aberto ? '' : ' rsb-curto'}`} onClick={() => setAberto(!aberto)}>{texto}</p>
  );
}

function Comandos({ robo, comandos, semSinal }) {
  const [todos, setTodos] = useState(false);
  if (!comandos?.length) return null;
  const lista = todos ? comandos : comandos.slice(0, 3);
  return (
    <div className="rsb-bloco">
      <h3>Pedidos pelo celular</h3>
      <ul className="rsb-lista">
        {lista.map((c) => {
          const st = estadoDoComando(c, semSinal);
          return (
            <li key={c.id}>
              <span className={`rsb-marca ${st.classe}`} aria-hidden="true" />
              <div>
                <p className="rsb-lista-titulo">{textoDoComando(robo, c)} <span>· {quando(c.criado_em)}{c.pedido_por ? ` · ${c.pedido_por}` : ''}</span></p>
                <TextoLongo texto={st.texto} classe={st.classe} />
              </div>
            </li>
          );
        })}
      </ul>
      {comandos.length > 3 && (
        <button type="button" className="rsb-link" onClick={() => setTodos(!todos)}>{todos ? 'Ver menos' : `Ver os ${comandos.length}`}</button>
      )}
    </div>
  );
}

function Historico({ historico }) {
  if (!historico?.length) return null;
  return (
    <details className="rsb-detalhes">
      <summary>Hoje no robô <span>{historico.length}</span></summary>
      <ul className="rsb-lista">
        {historico.map((h, i) => {
          const classe = h.adiado ? 'esperando' : h.ok ? 'ok' : 'falha';
          return (
            <li key={`${h.quando}-${i}`}>
              <span className={`rsb-marca ${classe}`} aria-hidden="true" />
              <div>
                <p className="rsb-lista-titulo">{h.rotulo}{h.tentativa > 1 ? ` (tentativa ${h.tentativa})` : ''} <span>· {quando(h.quando)}</span></p>
                <p className="rsb-lista-texto">{h.mensagem}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function Registro({ registro }) {
  if (!registro?.length) return null;
  return (
    <details className="rsb-detalhes">
      <summary>Registro do robô <span>{registro.length} linhas</span></summary>
      <ol className="rsb-registro">
        {registro.map((linha, i) => <li key={i}>{linha}</li>)}
      </ol>
    </details>
  );
}

export default function CartaoRobo({ r, fimDeCiclo, enviando, aoPedir }) {
  const s = situacaoDoRobo(r.robo, r, fimDeCiclo);
  const e = r.estado || {};
  const temEstado = Boolean(r.sinal_em);
  const [pararArmado, setPararArmado] = useState(false);

  useEffect(() => {
    if (!pararArmado) return undefined;
    const t = setTimeout(() => setPararArmado(false), 4000);
    return () => clearTimeout(t);
  }, [pararArmado]);

  const esperando = (comando, alvo = '') => enviando.has(`${r.robo}:${comando}:${alvo}`)
    || (r.comandos || []).some((c) => c.comando === comando && (c.alvo || '') === alvo && pendente(c));

  const ligarPendente = esperando('ligar');
  const todas = TODAS_AS_BASES[r.robo];
  const pararPendente = esperando('parar');
  const sub = [r.versao && `v${r.versao}`, e.ciclo && `ciclo ${e.ciclo}`, s.sinal].filter(Boolean).join(' · ');

  return (
    <section className={`rsb-cartao rsb-${s.tipo}${s.grave ? ' rsb-grave' : ''}`}>
      <header className="rsb-cartao-topo">
        <div>
          <h2>{r.nome}</h2>
          {sub && <p className="rsb-sub">{sub}</p>}
        </div>
        <span className="rsb-selo"><i aria-hidden="true" />{s.titulo}</span>
      </header>

      <p className="rsb-agora">{s.agora}</p>
      {s.seguir.length > 0 && (
        <ul className="rsb-seguir">{s.seguir.map((t) => <li key={t}>{t}</li>)}</ul>
      )}
      {s.avisos.length > 0 && (
        <ul className="rsb-avisos">{s.avisos.map((t) => <li key={t}>{t}</li>)}</ul>
      )}

      <div className="rsb-acoes">
        {e.ativa ? (
          <button
            type="button"
            className={`rsb-botao rsb-secundario${pararArmado ? ' rsb-perigo' : ''}`}
            disabled={pararPendente}
            onClick={() => {
              if (!pararArmado) { setPararArmado(true); return; }
              setPararArmado(false);
              aoPedir(r.robo, 'parar');
            }}
          >
            {pararPendente ? 'Pedido de parar enviado…' : pararArmado ? 'Toque de novo para parar' : 'Parar robô'}
          </button>
        ) : (
          <button type="button" className="rsb-botao" disabled={ligarPendente} onClick={() => aoPedir(r.robo, 'ligar')}>
            {ligarPendente ? 'Pedido de ligar enviado…' : 'Ligar robô'}
          </button>
        )}
      </div>

      {temEstado && (
        <div className="rsb-bloco">
          <h3>Atualizar agora</h3>
          {!e.ativa && <p className="rsb-dica">Com o robô ligado, dá para atualizar cada base na hora.</p>}
          <ul className="rsb-relatorios">
            {RELATORIOS[r.robo].filter((rel) => !rel.soSe || rel.soSe(e)).map((rel) => {
              const st = situacaoDoRelatorio(r.robo, e, rel);
              const pedido = esperando('rodar', rel.alvo);
              const pode = e.ativa && s.tipo !== 'sem_sinal' && !st.desligado && !st.ocupado && !pedido;
              return (
                <li key={rel.alvo} className={st.desligado ? 'rsb-apagado' : ''}>
                  <div className="rsb-rel-info">
                    <strong>{rel.nome}</strong>
                    <span className={`rsb-rel-status ${st.classe}`}>
                      {st.ultimo && !st.ocupado ? `${quando(st.ultimo.quando)} · ` : ''}{st.texto}
                    </span>
                  </div>
                  <button type="button" className="rsb-mini" disabled={!pode} onClick={() => aoPedir(r.robo, 'rodar', rel.alvo)}>
                    {pedido ? 'Pedido…' : 'Atualizar'}
                  </button>
                </li>
              );
            })}
            {todas && (() => {
              const st = situacaoDeTodas(e);
              const pedido = esperando('rodar', todas.alvo);
              const pode = e.ativa && s.tipo !== 'sem_sinal' && !pedido;
              return (
                <li key={todas.alvo} className="rsb-todas">
                  <div className="rsb-rel-info">
                    <strong>{todas.nome}</strong>
                    <span className={`rsb-rel-status ${st.classe}`}>{st.texto}</span>
                  </div>
                  <button type="button" className="rsb-mini" disabled={!pode} onClick={() => aoPedir(r.robo, 'rodar', todas.alvo)}>
                    {pedido ? 'Pedido…' : 'Atualizar'}
                  </button>
                </li>
              );
            })()}
          </ul>
        </div>
      )}

      <Comandos robo={r.robo} comandos={r.comandos} semSinal={s.tipo === 'sem_sinal'} />
      <Historico historico={e.historico} />
      <Registro registro={e.registro} />
    </section>
  );
}

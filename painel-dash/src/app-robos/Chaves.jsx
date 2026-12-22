import { useEffect, useState } from 'react';
import { criarChaveRobo } from './api';
import { quando } from './tempo';

/** Cancelar com dois toques (o primeiro só arma por 4 s). */
function BotaoCancelar({ texto, confirmar, aoConfirmar, desativado }) {
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    if (!armado) return undefined;
    const t = setTimeout(() => setArmado(false), 4000);
    return () => clearTimeout(t);
  }, [armado]);
  return (
    <button
      type="button"
      className={`rsb-mini${armado ? ' rsb-perigo' : ''}`}
      disabled={desativado}
      onClick={() => {
        if (!armado) { setArmado(true); return; }
        setArmado(false);
        aoConfirmar();
      }}
    >
      {armado ? confirmar : texto}
    </button>
  );
}

function NovaChave({ aoCriar, aoFechar }) {
  const [nome, setNome] = useState('PC do escritório');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [criando, setCriando] = useState(false);
  const [chave, setChave] = useState('');
  const [copiada, setCopiada] = useState(false);

  async function enviar(ev) {
    ev.preventDefault();
    if (criando) return;
    setErro('');
    setCriando(true);
    try {
      const r = await criarChaveRobo(email, senha, nome.trim());
      setSenha('');
      setChave(r.chave);
      aoCriar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setCriando(false);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(chave);
      setCopiada(true);
    } catch {
      setErro('Não deu para copiar sozinho: segure o dedo na chave e copie.');
    }
  }

  if (chave) {
    return (
      <div className="rsb-nova-chave">
        <p className="rsb-dica">Chave criada. Cole nas Configurações do Robô VD, do Robô LOJA e do Robô SUPRI, em <b>Sempre ligado</b>. Ela <b>não aparece de novo</b>.</p>
        <input className="rsb-chave" readOnly value={chave} onFocus={(e) => e.target.select()} aria-label="Chave do robô" />
        {erro && <p className="rsb-erro">{erro}</p>}
        <div className="rsb-acoes">
          <button type="button" className="rsb-botao" onClick={copiar}>{copiada ? 'Copiada ✓' : 'Copiar chave'}</button>
          <button type="button" className="rsb-botao rsb-secundario" onClick={aoFechar}>Pronto</button>
        </div>
      </div>
    );
  }

  return (
    <form className="rsb-form rsb-nova-chave" onSubmit={enviar}>
      <label>
        Onde ela vai ficar
        <input type="text" value={nome} maxLength={60} minLength={2} onChange={(e) => setNome(e.target.value)} required />
      </label>
      <p className="rsb-dica">Para criar a chave, confirme o seu login do DASH.</p>
      <label>
        E-mail
        <input type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Senha
        <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
      </label>
      {erro && <p className="rsb-erro">{erro}</p>}
      <div className="rsb-acoes">
        <button type="submit" className="rsb-botao" disabled={criando}>{criando ? 'Criando…' : 'Criar chave'}</button>
        <button type="button" className="rsb-botao rsb-secundario" onClick={aoFechar}>Cancelar</button>
      </div>
    </form>
  );
}

function Linha({ c, esteAparelho, aoCancelar, textoCancelar, confirmar }) {
  const cancelada = Boolean(c.cancelada_em);
  return (
    <li className={cancelada ? 'rsb-apagado' : ''}>
      <div className="rsb-rel-info">
        <strong>{c.nome}{esteAparelho && <span className="rsb-etiqueta">este aparelho</span>}</strong>
        <span className="rsb-rel-status">
          {cancelada
            ? `Cancelada ${quando(c.cancelada_em)}${c.cancelada_por ? ` por ${c.cancelada_por}` : ''}`
            : `Criada ${quando(c.criado_em)}${c.dono ? ` · ${c.dono}` : ''}${c.ultimo_uso_em ? ` · último uso ${quando(c.ultimo_uso_em)}` : ' · ainda não usada'}${c.avisos > 0 ? ' · avisos ligados' : ''}`}
        </span>
      </div>
      {!cancelada && <BotaoCancelar texto={textoCancelar} confirmar={confirmar} aoConfirmar={() => aoCancelar(c)} />}
    </li>
  );
}

export default function Chaves({ acesso, chaves, aoCancelar, aoAtualizar, aoSair, topo }) {
  const [criando, setCriando] = useState(false);
  const [antigas, setAntigas] = useState(false);
  const robos = (chaves || []).filter((c) => c.tipo === 'robo');
  const aparelhos = (chaves || []).filter((c) => c.tipo === 'celular');
  const ativas = (lista) => lista.filter((c) => !c.cancelada_em);
  const canceladas = [...robos, ...aparelhos].filter((c) => c.cancelada_em);

  return (
    <div className="rsb-grade rsb-uma">
      {topo}
      <section className="rsb-cartao">
        <header className="rsb-cartao-topo">
          <div>
            <h2>Chave do robô</h2>
            <p className="rsb-sub">A mesma chave serve para os robôs VD, LOJA e SUPRI</p>
          </div>
        </header>
        <p className="rsb-agora">Com a chave, os robôs ligam sozinhos às 08:00 e enviam as bases sem ninguém entrar no DASH.</p>
        {ativas(robos).length > 0 ? (
          <ul className="rsb-relatorios">
            {ativas(robos).map((c) => (
              <Linha key={c.id} c={c} aoCancelar={aoCancelar} textoCancelar="Cancelar" confirmar="Toque de novo" />
            ))}
          </ul>
        ) : (
          !criando && <p className="rsb-dica">Nenhuma chave ativa: os robôs só ligam pelo DASH aberto.</p>
        )}
        {criando
          ? <NovaChave aoCriar={aoAtualizar} aoFechar={() => setCriando(false)} />
          : (
            <div className="rsb-acoes">
              <button type="button" className="rsb-botao rsb-secundario" onClick={() => setCriando(true)}>Criar chave nova</button>
            </div>
          )}
      </section>

      <section className="rsb-cartao">
        <header className="rsb-cartao-topo">
          <div>
            <h2>Aparelhos conectados</h2>
            <p className="rsb-sub">Cada um fica 30 dias conectado ao app</p>
          </div>
        </header>
        <ul className="rsb-relatorios">
          {ativas(aparelhos).map((c) => (
            <Linha key={c.id} c={c} esteAparelho={c.id === acesso.id} aoCancelar={aoCancelar} textoCancelar="Desconectar" confirmar="Toque de novo" />
          ))}
        </ul>
        <div className="rsb-acoes">
          <BotaoCancelar texto="Sair deste aparelho" confirmar="Toque de novo para sair" aoConfirmar={aoSair} />
        </div>
      </section>

      {canceladas.length > 0 && (
        <section className="rsb-cartao">
          <button type="button" className="rsb-link" onClick={() => setAntigas(!antigas)}>
            {antigas ? 'Esconder as canceladas' : `Ver as canceladas (${canceladas.length})`}
          </button>
          {antigas && (
            <ul className="rsb-relatorios">
              {canceladas.map((c) => <Linha key={c.id} c={c} />)}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { apagarAcesso, cancelarChave, lerAcesso, painel, pedirComando, renovarSePreciso } from './api';
import CartaoRobo from './CartaoRobo';
import Chaves from './Chaves';
import Entrar from './Entrar';
import { nomeDoAlvo } from './situacao';
import { horaSeg } from './tempo';

const ATUALIZAR_CADA_MS = 20000;
const ATUALIZAR_RAPIDO_MS = 5000;
const RAPIDO_POR_MS = 3 * 60 * 1000; // depois de um pedido, olha a cada 5 s por 3 min

function IconeAtualizar() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconeChave() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="8" cy="15" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10.85 12.15 19 4m-3 3 2 2m-4.5-.5 2 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Painel({ acesso, aoTrocarAcesso, aoSair }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [carregadoEm, setCarregadoEm] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [tela, setTela] = useState('robos');
  const [recado, setRecado] = useState(null);
  const [enviando, setEnviando] = useState(() => new Set());
  const [rapidoAte, setRapidoAte] = useState(0);
  const acessoRef = useRef(acesso);
  useEffect(() => { acessoRef.current = acesso; }, [acesso]);

  const tratarErro = useCallback((e) => {
    if (e.status === 401) { aoSair(e.message); return; }
    setErro(e.message);
  }, [aoSair]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const novo = await painel(acessoRef.current);
      setDados(novo);
      setErro('');
      setCarregadoEm(Date.now());
    } catch (e) {
      tratarErro(e);
    } finally {
      setCarregando(false);
    }
  }, [tratarErro]);

  // Ao abrir e ao voltar para o app, atualiza na hora.
  useEffect(() => {
    const primeiro = setTimeout(carregar, 0);
    const aoVoltar = () => { if (document.visibilityState === 'visible') carregar(); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearTimeout(primeiro);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [carregar]);

  // Com o app aberto na tela, atualiza sozinho (mais rápido logo depois de um pedido).
  useEffect(() => {
    const rapido = rapidoAte > Date.now();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') carregar();
    }, rapido ? ATUALIZAR_RAPIDO_MS : ATUALIZAR_CADA_MS);
    const fimRapido = rapido ? setTimeout(() => setRapidoAte(0), rapidoAte - Date.now()) : null;
    return () => {
      clearInterval(id);
      if (fimRapido) clearTimeout(fimRapido);
    };
  }, [carregar, rapidoAte]);

  // Faltando menos de 7 dias, renova o acesso deste aparelho (mais 30 dias).
  useEffect(() => {
    renovarSePreciso(acessoRef.current)
      .then((novo) => { if (novo !== acessoRef.current) aoTrocarAcesso(novo); })
      .catch((e) => { if (e.status === 401) aoSair(e.message); });
  }, [aoTrocarAcesso, aoSair]);

  useEffect(() => {
    if (!recado) return undefined;
    const t = setTimeout(() => setRecado(null), recado.erro ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [recado]);

  async function aoPedir(robo, comando, alvo = '') {
    const chave = `${robo}:${comando}:${alvo}`;
    setEnviando((s) => new Set(s).add(chave));
    const nome = robo === 'VD' ? 'Robô VD' : 'Robô LOJA';
    const oQue = comando === 'ligar' ? 'ligar' : comando === 'parar' ? 'parar' : `atualizar ${nomeDoAlvo(robo, alvo)}`;
    try {
      const r = await pedirComando(acessoRef.current, robo, comando, alvo);
      const semSinal = dados?.robos?.find((x) => x.robo === robo)?.segundos_sem_sinal > 180;
      setRecado({
        texto: r.repetido
          ? `O pedido de ${oQue} já estava esperando o ${nome}.`
          : semSinal
            ? `Pedido enviado: ${oQue}. O ${nome} está sem sinal; o pedido espera por ele até 30 min.`
            : `Pedido enviado: ${oQue}. O ${nome} pega em até 1 minuto.`,
      });
      setRapidoAte(Date.now() + RAPIDO_POR_MS);
      await carregar();
    } catch (e) {
      if (e.status === 401) { aoSair(e.message); return; }
      setRecado({ texto: e.message, erro: true });
    } finally {
      setEnviando((s) => { const n = new Set(s); n.delete(chave); return n; });
    }
  }

  async function aoCancelarChave(c) {
    try {
      await cancelarChave(acessoRef.current, c.id);
      if (c.id === acessoRef.current.id) { aoSair('Este aparelho foi desconectado.'); return; }
      setRecado({ texto: c.tipo === 'robo' ? `Chave “${c.nome}” cancelada. Os robôs com ela param de enviar em até 1 minuto.` : `“${c.nome}” desconectado.` });
      await carregar();
    } catch (e) {
      if (e.status === 401) { aoSair(e.message); return; }
      setRecado({ texto: e.message, erro: true });
    }
  }

  async function sairDesteAparelho() {
    try {
      await cancelarChave(acessoRef.current, acessoRef.current.id);
    } catch {
      // Sem internet: o acesso só some deste aparelho (e vence sozinho em até 30 dias).
    }
    aoSair('');
  }

  const nomeUsuario = acesso.usuario?.nome ? String(acesso.usuario.nome).split(' ')[0] : '';

  return (
    <div className="rsb-app">
      <header className="rsb-barra">
        {tela === 'chaves' ? (
          <button type="button" className="rsb-voltar" onClick={() => setTela('robos')}>‹ Robôs</button>
        ) : (
          <img src="/robos/icone-192.png" alt="" width="32" height="32" className="rsb-barra-icone" />
        )}
        <div className="rsb-barra-texto">
          <h1>{tela === 'chaves' ? 'Chaves e aparelhos' : 'Robôs SB'}</h1>
          <p>{carregadoEm ? `Atualizado às ${horaSeg(carregadoEm)}` : 'Carregando…'}{nomeUsuario ? ` · ${nomeUsuario}` : ''}</p>
        </div>
        <button type="button" className={`rsb-icone${carregando ? ' rsb-girando' : ''}`} onClick={carregar} aria-label="Atualizar agora" title="Atualizar agora">
          <IconeAtualizar />
        </button>
        {tela === 'robos' && (
          <button type="button" className="rsb-icone" onClick={() => setTela('chaves')} aria-label="Chaves e aparelhos" title="Chaves e aparelhos">
            <IconeChave />
          </button>
        )}
      </header>

      {erro && (
        <p className="rsb-faixa">{erro}{carregadoEm ? ` Mostrando o que veio às ${horaSeg(carregadoEm)}.` : ''}</p>
      )}

      <main>
        {!dados && !erro && <p className="rsb-vazio">Carregando os robôs…</p>}
        {dados && tela === 'robos' && (
          <div className="rsb-grade">
            {dados.robos.map((r) => (
              <CartaoRobo key={r.robo} r={r} enviando={enviando} aoPedir={aoPedir} />
            ))}
          </div>
        )}
        {dados && tela === 'chaves' && (
          <Chaves acesso={acesso} chaves={dados.chaves} aoCancelar={aoCancelarChave} aoAtualizar={carregar} aoSair={sairDesteAparelho} />
        )}
        <p className="rsb-rodape">Os robôs trabalham de segunda a sábado, das 08:00 às 19:00. Domingo, 25/12 e 01/01: descansam.</p>
      </main>

      {recado && (
        <div className={`rsb-recado${recado.erro ? ' rsb-recado-erro' : ''}`} role="status">{recado.texto}</div>
      )}
    </div>
  );
}

export default function App() {
  const [acesso, setAcesso] = useState(() => lerAcesso());
  const [aviso, setAviso] = useState('');

  const aoSair = useCallback((mensagem) => {
    apagarAcesso();
    setAviso(mensagem || '');
    setAcesso(null);
  }, []);

  if (!acesso) {
    return <Entrar aviso={aviso} aoEntrar={(novo) => { setAviso(''); setAcesso(novo); }} />;
  }
  return <Painel acesso={acesso} aoTrocarAcesso={setAcesso} aoSair={aoSair} />;
}

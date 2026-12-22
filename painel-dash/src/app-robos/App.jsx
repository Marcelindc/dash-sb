import { useCallback, useEffect, useRef, useState } from 'react';
import { apagarAcesso, cancelarChave, lerAcesso, painel, pedirComando, renovarSePreciso } from './api';
import {
  avisosDispensados, confirmarAvisos, desligarAvisos, dispensarAvisos, esquecerAvisos, ligarAvisos, mandarTeste, situacaoDosAvisos,
} from './avisosAparelho';
import { CartaoAvisos, ChamadaAvisos } from './Avisos';
import CartaoRobo from './CartaoRobo';
import Chaves from './Chaves';
import Entrar from './Entrar';
import { nomeDoAlvo } from './situacao';
import { horaSeg, textoDoHorario } from './tempo';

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

function IconeAjustes() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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
  const [avisos, setAvisos] = useState('carregando');
  const [avisosOcupado, setAvisosOcupado] = useState(false);
  const [avisosDispensado, setAvisosDispensado] = useState(() => avisosDispensados());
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

  // Ao abrir e ao voltar para o app, atualiza na hora (e confere se os avisos seguem permitidos).
  useEffect(() => {
    const primeiro = setTimeout(carregar, 0);
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return;
      carregar();
      situacaoDosAvisos().then(setAvisos).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearTimeout(primeiro);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [carregar]);

  // Avisos: ao abrir, confirma a inscrição deste aparelho; chegou um aviso com o app aberto, atualiza a tela.
  useEffect(() => {
    confirmarAvisos(acessoRef.current)
      .then(setAvisos)
      .catch((e) => {
        if (e.status === 401) { aoSair(e.message); return; }
        situacaoDosAvisos().then(setAvisos).catch(() => setAvisos('sem_suporte'));
      });
    const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null;
    const aoReceber = (ev) => { if (ev.data?.tipo === 'aviso-robos') carregar(); };
    sw?.addEventListener('message', aoReceber);
    return () => sw?.removeEventListener('message', aoReceber);
  }, [aoSair, carregar]);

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
    const nome = dados?.robos?.find((x) => x.robo === robo)?.nome || `Robô ${robo}`;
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

  async function acaoAvisos(fazer, sucesso) {
    setAvisosOcupado(true);
    try {
      const resultado = await fazer(acessoRef.current);
      if (typeof resultado === 'string') setAvisos(resultado);
      setRecado({ texto: sucesso });
      carregar();
    } catch (e) {
      if (e.status === 401) { aoSair(e.message); return; }
      setRecado({ texto: e.message, erro: true });
      situacaoDosAvisos().then(setAvisos).catch(() => undefined);
    } finally {
      setAvisosOcupado(false);
    }
  }
  // O pedido de permissão precisa sair direto do toque (sem esperar nada antes).
  const aoLigarAvisos = () => acaoAvisos(ligarAvisos, 'Avisos ligados neste aparelho.');
  const aoDesligarAvisos = () => acaoAvisos(desligarAvisos, 'Avisos desligados neste aparelho.');
  const aoTestarAvisos = () => acaoAvisos(mandarTeste, 'Teste enviado: o aviso chega em alguns segundos.');
  const aoDispensarAvisos = () => {
    dispensarAvisos();
    setAvisosDispensado(true);
    setRecado({ texto: 'Dá para ligar os avisos quando quiser, em Ajustes.' });
  };

  async function aoCancelarChave(c) {
    try {
      await cancelarChave(acessoRef.current, c.id);
      if (c.id === acessoRef.current.id) { await esquecerAvisos(); aoSair('Este aparelho foi desconectado.'); return; }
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
    await esquecerAvisos();
    aoSair('');
  }

  const nomeUsuario = acesso.usuario?.nome ? String(acesso.usuario.nome).split(' ')[0] : '';
  const mostrarChamada = !avisosDispensado && (avisos === 'desligado' || avisos === 'iphone_instalar');
  const aparelhosComAvisos = (dados?.chaves || []).filter((c) => c.tipo === 'celular' && !c.cancelada_em && c.avisos > 0).length;

  return (
    <div className="rsb-app">
      <header className="rsb-barra">
        {tela === 'ajustes' ? (
          <button type="button" className="rsb-voltar" onClick={() => setTela('robos')}>‹ Robôs</button>
        ) : (
          <img src="/robos/icone-192.png" alt="" width="32" height="32" className="rsb-barra-icone" />
        )}
        <div className="rsb-barra-texto">
          <h1>{tela === 'ajustes' ? 'Ajustes' : 'Robôs SB'}</h1>
          <p>{carregadoEm ? `Atualizado às ${horaSeg(carregadoEm)}` : 'Carregando…'}{nomeUsuario ? ` · ${nomeUsuario}` : ''}</p>
        </div>
        <button type="button" className={`rsb-icone${carregando ? ' rsb-girando' : ''}`} onClick={carregar} aria-label="Atualizar agora" title="Atualizar agora">
          <IconeAtualizar />
        </button>
        {tela === 'robos' && (
          <button type="button" className="rsb-icone" onClick={() => setTela('ajustes')} aria-label="Ajustes: avisos, chaves e aparelhos" title="Ajustes: avisos, chaves e aparelhos">
            <IconeAjustes />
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
            {mostrarChamada && (
              <ChamadaAvisos estado={avisos} ocupado={avisosOcupado} aoLigar={aoLigarAvisos} aoDispensar={aoDispensarAvisos} />
            )}
            {dados.robos.map((r) => (
              <CartaoRobo key={r.robo} r={r} fimDeCiclo={r.segue_ciclo === false ? '' : dados.proximo_fim_ciclo || ''} enviando={enviando} aoPedir={aoPedir} />
            ))}
          </div>
        )}
        {dados && tela === 'ajustes' && (
          <Chaves
            acesso={acesso}
            chaves={dados.chaves}
            aoCancelar={aoCancelarChave}
            aoAtualizar={carregar}
            aoSair={sairDesteAparelho}
            topo={(
              <CartaoAvisos
                estado={avisos}
                ocupado={avisosOcupado}
                aparelhosComAvisos={aparelhosComAvisos}
                aoLigar={aoLigarAvisos}
                aoDesligar={aoDesligarAvisos}
                aoTestar={aoTestarAvisos}
              />
            )}
          />
        )}
        <p className="rsb-rodape">{textoDoHorario(dados?.proximo_fim_ciclo)}</p>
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

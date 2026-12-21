// Avisos no celular: o convite na tela dos robôs e o cartão nos Ajustes.

const EXPLICACAO = 'Um aviso quando um robô fica 10 minutos sem sinal (no horário dos robôs: segunda a sábado e último dia do ciclo, das 08:00 às 19:00) e outro quando ele volta.';
const IPHONE = 'No iPhone, os avisos só chegam com o app instalado: no Safari, toque em Compartilhar › Adicionar à Tela de Início e abra o Robôs SB por lá (iOS 16.4 ou mais novo).';
const BLOQUEADO = 'As notificações do app estão bloqueadas neste aparelho. No Android: segure o ícone do Robôs SB › Informações do app › Notificações. No iPhone: Ajustes › Notificações › Robôs SB. Depois volte aqui.';
const SEM_SUPORTE = 'Este navegador não recebe avisos. No Android, abra o app pelo Chrome; no iPhone, pelo app instalado na Tela de Início.';

function IconeSino() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Na tela dos robôs, enquanto os avisos deste aparelho estão desligados. */
export function ChamadaAvisos({ estado, ocupado, aoLigar, aoDispensar }) {
  const iphone = estado === 'iphone_instalar';
  return (
    <section className="rsb-cartao rsb-chamada">
      <span className="rsb-chamada-icone"><IconeSino /></span>
      <div className="rsb-chamada-texto">
        <strong>Receba um aviso quando um robô ficar sem sinal</strong>
        <span>{iphone ? IPHONE : 'Chega no celular mesmo com o app fechado.'}</span>
        <div className="rsb-acoes">
          {!iphone && <button type="button" className="rsb-botao" disabled={ocupado} onClick={aoLigar}>{ocupado ? 'Ligando…' : 'Ligar avisos'}</button>}
          <button type="button" className="rsb-botao rsb-secundario" onClick={aoDispensar}>Agora não</button>
        </div>
      </div>
    </section>
  );
}

const SELOS = {
  ligado: ['Ligados', 'rsb-selo-ok'],
  bloqueado: ['Bloqueados', 'rsb-selo-alerta'],
  carregando: ['Conferindo…', ''],
};

/** Nos Ajustes: liga, testa e desliga os avisos deste aparelho. */
export function CartaoAvisos({ estado, ocupado, aparelhosComAvisos, aoLigar, aoDesligar, aoTestar }) {
  const [selo, classe] = SELOS[estado] || ['Desligados', ''];
  const dica = { iphone_instalar: IPHONE, bloqueado: BLOQUEADO, sem_suporte: SEM_SUPORTE }[estado];
  return (
    <section className="rsb-cartao">
      <header className="rsb-cartao-topo">
        <div>
          <h2>Avisos no celular</h2>
          <p className="rsb-sub">Neste aparelho</p>
        </div>
        <span className={`rsb-selo ${classe}`}><i />{selo}</span>
      </header>
      <p className="rsb-agora">{EXPLICACAO}</p>
      {dica && <p className="rsb-dica">{dica}</p>}
      {aparelhosComAvisos > 0 && (
        <p className="rsb-dica">Avisos ligados em {aparelhosComAvisos === 1 ? '1 aparelho' : `${aparelhosComAvisos} aparelhos`}.</p>
      )}
      {estado === 'ligado' && (
        <div className="rsb-acoes">
          <button type="button" className="rsb-botao" disabled={ocupado} onClick={aoTestar}>Mandar um teste</button>
          <button type="button" className="rsb-botao rsb-secundario" disabled={ocupado} onClick={aoDesligar}>Desligar</button>
        </div>
      )}
      {estado === 'desligado' && (
        <div className="rsb-acoes">
          <button type="button" className="rsb-botao" disabled={ocupado} onClick={aoLigar}>{ocupado ? 'Ligando…' : 'Ligar avisos'}</button>
        </div>
      )}
    </section>
  );
}

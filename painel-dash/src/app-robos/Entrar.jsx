import { useState } from 'react';
import { entrar, nomeDoAparelho } from './api';

export default function Entrar({ aviso, aoEntrar }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [aparelho, setAparelho] = useState(() => nomeDoAparelho());
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);

  async function enviar(ev) {
    ev.preventDefault();
    if (entrando) return;
    setErro('');
    setEntrando(true);
    try {
      aoEntrar(await entrar(email, senha, aparelho.trim() || nomeDoAparelho()));
    } catch (e) {
      setErro(e.message);
      setEntrando(false);
    }
  }

  return (
    <main className="rsb-entrar">
      <img src="/robos/icone-192.png" alt="" className="rsb-entrar-icone" width="64" height="64" />
      <h1>Robôs SB</h1>
      <p className="rsb-entrar-texto">Acompanhe e comande os robôs VD, LOJA e SUPRI. Entre com o seu login do DASH (administrador).</p>
      {aviso && <p className="rsb-aviso-topo">{aviso}</p>}
      <form onSubmit={enviar} className="rsb-form">
        <label>
          E-mail
          <input type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Senha
          <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        <label>
          Nome deste aparelho
          <input type="text" maxLength={60} value={aparelho} onChange={(e) => setAparelho(e.target.value)} required minLength={2} />
        </label>
        {erro && <p className="rsb-erro">{erro}</p>}
        <button type="submit" className="rsb-botao" disabled={entrando}>{entrando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <p className="rsb-rodape">Fica conectado por 30 dias neste aparelho, só no painel dos robôs. A senha não fica guardada.</p>
    </main>
  );
}

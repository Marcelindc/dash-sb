// Neve caindo no cenário do quadro principal. Fica atrás dos mascotes, dos kits e dos textos, some em volta do
// título e da contagem, e termina antes do chão. Para quando o quadro sai da tela ou a aba fica escondida, e não
// aparece para quem pediu menos movimento no aparelho.
import { useEffect, useRef } from 'react';

const BORDA = 46; // px em que o floco vai sumindo ao chegar perto de um texto
const sorteio = (de, ate) => de + Math.random() * (ate - de);

function floco(largura, altura, espalhado) {
  const perto = Math.random() ** 1.35; // mais flocos pequenos e longe do que grandes e perto
  return {
    x: sorteio(-20, largura + 20),
    y: espalhado ? sorteio(-10, altura) : sorteio(-40, -6),
    raio: 1.1 + perto * 3.3,
    queda: 16 + perto * 34,
    balanco: sorteio(5, 16),
    ritmo: sorteio(0.35, 0.95),
    fase: sorteio(0, Math.PI * 2),
    brilho: 0.5 + perto * 0.42,
  };
}

// 0 dentro do texto, 1 longe dele.
function folga(x, y, caixas) {
  let menor = 1;
  for (const c of caixas) {
    const dx = Math.max(c.esq - x, 0, x - c.dir);
    const dy = Math.max(c.topo - y, 0, y - c.base);
    menor = Math.min(menor, Math.hypot(dx, dy) / BORDA);
  }
  return menor;
}

// chao: onde a neve para, em fração da altura (o banner de Natal usa 0.86). Sem ele, vale o chão dos mascotes do
// quadro da campanha.
export default function Neve({ chao: chaoFixo } = {}) {
  const telaRef = useRef(null);

  useEffect(() => {
    const tela = telaRef.current;
    const quadro = tela?.parentElement;
    const ctx = tela?.getContext('2d');
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let largura = 0;
    let altura = 0;
    let chao = 0;
    let caixas = [];
    let flocos = [];
    let pedido = 0;
    let antes = 0;
    let visivel = false;

    const medir = () => {
      const base = quadro.getBoundingClientRect();
      const densidade = Math.min(window.devicePixelRatio || 1, 2);
      const mudou = Math.abs(base.width - largura) > 1 || Math.abs(base.height - altura) > 1;
      largura = base.width;
      altura = base.height;
      if (mudou) {
        tela.width = Math.round(largura * densidade);
        tela.height = Math.round(altura * densidade);
        ctx.setTransform(densidade, 0, 0, densidade, 0, 0);
        ctx.fillStyle = '#ffffff';
      }
      const mascotes = chaoFixo ? null : quadro.querySelector('.ck-mascotes')?.getBoundingClientRect();
      chao = chaoFixo ? altura * chaoFixo : mascotes ? mascotes.bottom - base.top - mascotes.height * 0.2 : altura * 0.62;
      caixas = [...quadro.querySelectorAll('[data-sem-neve]')].map((e) => {
        const r = e.getBoundingClientRect();
        return { esq: r.left - base.left, dir: r.right - base.left, topo: r.top - base.top, base: r.bottom - base.top };
      });
      const quantos = Math.round(Math.min(230, Math.max(60, (largura * chao) / 2300)));
      if (flocos.length !== quantos) flocos = Array.from({ length: quantos }, () => floco(largura, chao, true));
    };

    const desenhar = (agora) => {
      const passo = Math.min((agora - antes) / 1000, 0.05);
      antes = agora;
      ctx.clearRect(0, 0, largura, altura);
      for (let i = 0; i < flocos.length; i += 1) {
        const f = flocos[i];
        f.y += f.queda * passo;
        f.fase += f.ritmo * passo;
        if (f.y > chao) { flocos[i] = floco(largura, chao, false); continue; }
        const x = f.x + Math.sin(f.fase) * f.balanco;
        const perdeForca = Math.min(1, (chao - f.y) / (chao * 0.22));
        const alfa = f.brilho * perdeForca * folga(x, f.y, caixas);
        if (alfa < 0.02) continue;
        ctx.globalAlpha = alfa;
        ctx.beginPath();
        ctx.arc(x, f.y, f.raio, 0, Math.PI * 2);
        ctx.fill();
      }
      pedido = requestAnimationFrame(desenhar);
    };

    const ligar = () => {
      cancelAnimationFrame(pedido);
      if (!visivel || document.hidden) return;
      antes = performance.now();
      pedido = requestAnimationFrame(desenhar);
    };

    medir();
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(quadro);
    const presenca = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; ligar(); });
    presenca.observe(quadro);
    document.addEventListener('visibilitychange', ligar);
    document.fonts?.ready.then(medir);
    return () => {
      cancelAnimationFrame(pedido);
      tamanho.disconnect();
      presenca.disconnect();
      document.removeEventListener('visibilitychange', ligar);
    };
  }, [chaoFixo]);

  return <canvas ref={telaRef} className="ck-neve-caindo" aria-hidden="true" />;
}

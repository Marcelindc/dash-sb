// Cartaz do ranking em PNG, no modelo do dono (17/12/2026): papel verde, enfeites dourados, mascotes à
// esquerda, kits embaixo e a lista em cápsulas à direita. Desenhado em canvas para sair nítido e igual em
// qualquer aparelho. Poucas linhas = quase quadrado; muitas linhas = a folha cresce para baixo ou ganha coluna.
// Os gráficos de barras usam o mesmo cartaz: cada cápsula ganha por dentro uma barra do tamanho do número (fracao).
import { CORES_META } from './comum';

const TONS = { ...CORES_META, claro: '#ffffff', neutro: '#c9ddd5' };
const LISTA = { x: 700, largura: 830 };
const MAXIMO_POR_COLUNA = 28;
const MAXIMO_DE_COLUNAS = 3;

const imagens = new Map();
function carregar(src) {
  if (!imagens.has(src)) {
    imagens.set(src, new Promise((resolver, recusar) => {
      const img = new Image();
      img.onload = () => resolver(img);
      img.onerror = () => { imagens.delete(src); recusar(new Error(`Imagem não carregou: ${src}`)); };
      img.src = src;
    }));
  }
  return imagens.get(src);
}

const titulo = (px) => `400 ${px}px "CK Titulo"`;
const texto = (px, peso = 700) => `${peso} ${px}px "CK Texto"`;

// Título com o mesmo traço engrossado da página.
function escreverTitulo(ctx, frase, x, y, px, cor = '#ffffff') {
  ctx.font = titulo(px);
  ctx.fillStyle = cor;
  ctx.strokeStyle = cor;
  ctx.lineWidth = px * 0.035;
  ctx.lineJoin = 'round';
  ctx.strokeText(frase, x, y);
  ctx.fillText(frase, x, y);
}

function caber(ctx, frase, largura, px, peso) {
  let tamanho = px;
  ctx.font = texto(tamanho, peso);
  while (tamanho > px * 0.74 && ctx.measureText(frase).width > largura) { tamanho -= 1; ctx.font = texto(tamanho, peso); }
  let saida = frase;
  while (saida.length > 2 && ctx.measureText(saida).width > largura) saida = `${saida.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
  return saida;
}

export async function desenharCartaz({ visual, titulo: cabeca, subtitulo, rodape, primeira, colunas, linhas }) {
  await Promise.all([document.fonts.load(titulo(60)), document.fonts.load(texto(30, 700)), document.fonts.load(texto(30, 600))]);
  const [textura, esquerda, direita, mascotes, kits] = await Promise.all(
    [visual.textura, visual.enfeitesEsquerda, visual.enfeitesDireita, visual.mascotesEmPe, visual.kitsJuntos].map(carregar),
  );
  const partes = Math.min(Math.ceil(linhas.length / MAXIMO_POR_COLUNA), MAXIMO_DE_COLUNAS) || 1;
  const porColuna = Math.ceil(linhas.length / partes);
  // Muitas linhas pedem cápsulas mais baixas, para a folha não ficar comprida demais.
  const [altura, vao] = porColuna > 14 ? [62, 11] : [74, 14];
  const topoLista = subtitulo ? 284 : 236;
  const alturaLista = porColuna * (altura + vao);
  const larguraKits = 900;
  const alturaKits = (larguraKits * kits.height) / kits.width;
  const W = LISTA.x + partes * LISTA.largura + (partes - 1) * 50 + 70;
  const H = Math.max(1240, Math.round(topoLista + alturaLista + 30 + alturaKits + 22));

  const tela = document.createElement('canvas');
  tela.width = W;
  tela.height = H;
  const ctx = tela.getContext('2d');
  const fundo = ctx.createLinearGradient(0, 0, W, H);
  fundo.addColorStop(0, '#0d4a2f');
  fundo.addColorStop(0.5, '#0a3b27');
  fundo.addColorStop(1, '#062a1c');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ctx.createPattern(textura, 'repeat');
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = 0.85;
  ctx.drawImage(esquerda, 14, -10, 640, (640 * esquerda.height) / esquerda.width);
  ctx.globalAlpha = 0.5;
  ctx.drawImage(direita, W - 330, -14, 360, (360 * direita.height) / direita.width);
  ctx.globalAlpha = 1;

  // Kits e mascotes ficam atrás das cápsulas: a mão do mascote nunca cobre um número.
  ctx.drawImage(kits, W - larguraKits - 26, H - alturaKits - 14, larguraKits, alturaKits);
  const alturaMascotes = 940;
  const larguraMascotes = (alturaMascotes * mascotes.width) / mascotes.height;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.drawImage(mascotes, -18, H - alturaMascotes - 8, larguraMascotes, alturaMascotes);
  ctx.restore();

  ctx.textBaseline = 'alphabetic';
  escreverTitulo(ctx, cabeca, LISTA.x + 8, 112, 56);
  ctx.fillStyle = '#dbe9e3';
  ctx.font = texto(23, 600);
  ctx.fillText(rodape, LISTA.x + 10, 152);
  if (subtitulo) {
    ctx.fillStyle = '#ffc52e';
    ctx.font = texto(30, 700);
    ctx.fillText(subtitulo, LISTA.x + 10, 200);
  }

  const larguraValor = colunas.length === 2 ? [176, 112] : colunas[2].id === 'premio' ? [132, 112, 146] : [160, 112, 92];
  for (let parte = 0; parte < partes; parte += 1) {
    const x0 = LISTA.x + parte * (LISTA.largura + 50);
    const direitaColuna = x0 + LISTA.largura - 28;
    const xValores = larguraValor.map((_, i) => direitaColuna - larguraValor.slice(i).reduce((s, v) => s + v, 0));
    ctx.fillStyle = '#ffffff';
    ctx.font = texto(21, 700);
    ctx.textAlign = 'left';
    ctx.fillText(primeira.toUpperCase(), x0 + 112, topoLista - 16);
    colunas.forEach((c, i) => ctx.fillText(c.nome.toUpperCase(), xValores[i], topoLista - 16));

    linhas.slice(parte * porColuna, (parte + 1) * porColuna).forEach((l, i) => {
      const y = topoLista + i * (altura + vao);
      ctx.beginPath();
      ctx.roundRect(x0, y, LISTA.largura, altura, altura / 2);
      ctx.fillStyle = 'rgba(14, 48, 46, .93)';
      ctx.fill();
      if (l.fracao > 0) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(53, 181, 111, .34)';
        ctx.fillRect(x0, y, LISTA.largura * Math.min(l.fracao, 1), altura);
        ctx.restore();
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = l.destaque ? '#ffc52e' : '#1f9a55';
      ctx.stroke();
      const base = y + altura / 2;
      ctx.fillStyle = '#ffffff';
      ctx.font = texto(30, 800);
      ctx.fillText(l.posicao ? `${l.posicao}º` : '–', x0 + 32, base + 11);
      const espaco = xValores[0] - (x0 + 112) - 16;
      const nome = caber(ctx, l.nome.toUpperCase(), espaco, 28, 600);
      ctx.fillText(nome, x0 + 112, base + (l.apoio ? 0 : 10));
      if (l.apoio) {
        ctx.fillStyle = '#b9d0c7';
        ctx.fillText(caber(ctx, l.apoio, espaco, 19, 600), x0 + 112, base + 22);
      }
      l.colunas.forEach((c, k) => {
        ctx.fillStyle = TONS[c.tom] || '#ffffff';
        ctx.fillText(caber(ctx, c.texto.toUpperCase(), larguraValor[k] - 10, 28, 800), xValores[k], base + 10);
      });
    });
  }
  return new Promise((resolver, recusar) => { tela.toBlob((b) => (b ? resolver(b) : recusar(new Error('A imagem não foi gerada.'))), 'image/png'); });
}

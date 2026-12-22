// Aparência das campanhas de kits (imagens e textos). As regras, datas, valores, metas e códigos vêm sempre
// do servidor (dash-sb-hf-deploy/campanha_kits.py). Para uma campanha nova: cadastre-a lá e acrescente aqui
// o visual dela, com o mesmo "slug".
const NATAL = '/campanha-natal';

export const CAMPANHA_KITS_ATIVA = 'natal-2026';

const VISUAIS = {
  'natal-2026': {
    nomeMenu: 'Missão de Natal SB',
    resumoMenu: 'Venda, desbloqueie e ganhe!',
    cenario: `${NATAL}/vila.webp`,
    mascotesComKits: `${NATAL}/mascotes-kits.webp`,
    mascotesEmPe: `${NATAL}/mascotes-em-pe.webp`,
    kitsJuntos: `${NATAL}/kits-juntos.webp`,
    enfeitesEsquerda: `${NATAL}/enfeites-esq.webp`,
    enfeitesDireita: `${NATAL}/enfeites-dir.webp`,
    textura: `${NATAL}/textura.webp`,
    // Um desenho por etapa da trilha, na ordem em que o servidor manda as etapas.
    trilha: ['estrela', 'sino', 'meia', 'boneco', 'presente'].map((n) => `${NATAL}/trilha/${n}.webp`),
    presenteAberto: `${NATAL}/trilha/presente-aberto.webp`,
    icone: `${NATAL}/trilha/presente.webp`,
    recorteKit: (codigo) => `${NATAL}/recortes/${codigo}.webp`, // os da campanha (6 desde 22/12), sem fundo
    imagemKit: (codigo) => `${NATAL}/kits/${codigo}.webp`, // todos (42), com a arte completa
    confete: ['#ffc52e', '#d99a2b', '#8f1d2c', '#1f8f4e', '#ffffff'],
  },
};

export const visualCampanha = (slug) => VISUAIS[slug] || VISUAIS[CAMPANHA_KITS_ATIVA];

// Banner de Natal na Visão Geral VD, em Metas Estruturas e no Acompanhamento VD (pedido de 18/12/2026). Some
// sozinho em `ate`: 31/12/2026 às 23:59, horário de Brasília. Os kits com o nome que está na arte do usuário.
// O 94669 (Kit Presente Natal Duo Body Sprays) entrou na campanha em 22/12/2026.
export const BANNER_NATAL = Object.freeze({
  ate: Date.parse('2027-01-01T00:00:00-03:00'),
  abas: Object.freeze(['Dashboard', 'Metas', 'AcompanhamentoVD']),
  pasta: NATAL,
  kits: Object.freeze([
    { codigo: '94664', nome: 'Kit Instance Baunilha' },
    { codigo: '94661', nome: 'Kit Magnific Rouge Camélia' },
    { codigo: '94665', nome: 'Kit Club 6 Voyage' },
    { codigo: '94670', nome: 'Kit Impression' },
    { codigo: '94663', nome: 'Kit Niina Secrets' },
    { codigo: '94669', nome: 'Kit Duo Body Sprays' },
  ]),
});

export const bannerNatalNaAba = (aba, agora = Date.now()) => agora < BANNER_NATAL.ate && BANNER_NATAL.abas.includes(aba);

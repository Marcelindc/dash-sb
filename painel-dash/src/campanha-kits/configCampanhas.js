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
    recorteKit: (codigo) => `${NATAL}/recortes/${codigo}.webp`, // os 5 da campanha, sem fundo
    imagemKit: (codigo) => `${NATAL}/kits/${codigo}.webp`, // os 41, com a arte completa
    confete: ['#ffc52e', '#d99a2b', '#8f1d2c', '#1f8f4e', '#ffffff'],
  },
};

export const visualCampanha = (slug) => VISUAIS[slug] || VISUAIS[CAMPANHA_KITS_ATIVA];

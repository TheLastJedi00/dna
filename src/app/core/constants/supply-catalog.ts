/**
 * Catálogo único dos módulos da análise (supply) de cada pilar — spec 013,
 * Estratégia 6. Fonte dos títulos e agrupamentos para as páginas da usuária
 * (`*-detail`) e para a tela da gestão (`pillar-analysis`).
 *
 * `MODULOS_VALIDOS` espelha `valid*Modules` de `api/src/supply/entities/
 * supply.entity.ts`, na mesma ordem: módulo novo na API entra aqui também.
 */
export type PilarAnalise = 'human-design' | 'numerology' | 'astrology' | 'perfect-plain';

export const PILARES_ANALISE: readonly PilarAnalise[] = [
  'human-design',
  'numerology',
  'astrology',
  'perfect-plain',
];

export interface SecaoAnalise {
  /** Segmento da rota na página da usuária (`numerology/:id/<chave>`). */
  chave: string;
  titulo: string;
  /** Módulos do supply exibidos juntos, na ordem. */
  modulos: readonly string[];
  /** Tem página e botão para a usuária. `false`: gerado, mas só a gestão vê. */
  visivelParaUsuaria: boolean;
}

export interface PilarCatalogo {
  titulo: string;
  secoes: readonly SecaoAnalise[];
}

export const MODULOS_VALIDOS: Record<PilarAnalise, readonly string[]> = {
  'human-design': [
    'tipo-aurico',
    'autoridade',
    'perfil',
    'centros-definidos',
    'centros-indefinidos',
    'centros-abertos',
    'canais',
    'portao-personalidade-sol',
    'portao-personalidade-terra',
    'portao-personalidade-lua',
    'portao-desenho-sol',
    'portao-desenho-terra',
    'portao-desenho-lua',
    'encarnacao',
  ],
  numerology: [
    'motivacao',
    'impressao',
    'expressao',
    'destino',
    'missao',
    'numero-natalicio',
    'numero-psiquico',
    'talento-oculto',
    'ciclos-de-vida-1-formativo',
    'ciclos-de-vida-2-produtivo',
    'ciclos-de-vida-3-colheita',
    'desafios-de-vida-primeiro',
    'desafios-de-vida-segundo',
    'desafios-de-vida-principal',
    'momentos-desafios-primeiro-decisivo',
    'momentos-desafios-segundo-decisivo',
    'momentos-desafios-terceiro-decisivo',
    'momentos-desafios-quarto-decisivo',
    'ano-pessoal-atual',
    'ano-pessoal-proximo',
    'tendencias-ocultas',
    'resposta-subconsciente',
    'conclusao',
  ],
  astrology: [
    'sol',
    'ascendente',
    'lua',
    'meio-ceu',
    'casa-dinheiro',
    'casa-comunicacao',
    'elemento-fogo',
    'elemento-terra',
    'elemento-ar',
    'elemento-agua',
    'conclusao',
  ],
  'perfect-plain': ['perfect-plain'],
};

/** Seção de um módulo só, com a chave igual ao módulo. */
const unica = (chave: string, titulo: string, visivelParaUsuaria = true): SecaoAnalise => ({
  chave,
  titulo,
  modulos: [chave],
  visivelParaUsuaria,
});

export const SUPPLY_CATALOG: Record<PilarAnalise, PilarCatalogo> = {
  'human-design': {
    titulo: 'Desenho Humano',
    secoes: [
      unica('tipo-aurico', 'Tipo Áurico, Estratégia, Assinatura e Não-Ser'),
      unica('autoridade', 'Autoridade'),
      unica('perfil', 'Perfil'),
      unica('centros-definidos', 'Centros Definidos'),
      unica('centros-indefinidos', 'Centros Indefinidos'),
      unica('centros-abertos', 'Centros Abertos'),
      unica('canais', 'Canais', false),
      unica('portao-personalidade-sol', 'Portão da Personalidade: Sol', false),
      unica('portao-personalidade-terra', 'Portão da Personalidade: Terra', false),
      unica('portao-personalidade-lua', 'Portão da Personalidade: Lua', false),
      unica('portao-desenho-sol', 'Portão do Desenho: Sol', false),
      unica('portao-desenho-terra', 'Portão do Desenho: Terra', false),
      unica('portao-desenho-lua', 'Portão do Desenho: Lua', false),
      unica('encarnacao', 'Cruz Da Encarnação'),
    ],
  },
  numerology: {
    titulo: 'Numerologia',
    secoes: [
      unica('motivacao', 'Motivação'),
      unica('impressao', 'Impressão'),
      unica('expressao', 'Expressão'),
      unica('destino', 'Destino'),
      unica('missao', 'Missão'),
      unica('numero-natalicio', 'Data Natalícia'),
      unica('numero-psiquico', 'Número Psíquico'),
      unica('talento-oculto', 'Talento Oculto'),
      {
        chave: 'ciclos-de-vida',
        titulo: 'Ciclos de Vida',
        modulos: [
          'ciclos-de-vida-1-formativo',
          'ciclos-de-vida-2-produtivo',
          'ciclos-de-vida-3-colheita',
        ],
        visivelParaUsuaria: true,
      },
      {
        chave: 'desafios',
        titulo: 'Desafios de Vida',
        modulos: [
          'desafios-de-vida-primeiro',
          'desafios-de-vida-segundo',
          'desafios-de-vida-principal',
        ],
        visivelParaUsuaria: true,
      },
      {
        chave: 'momentos-decisivos',
        titulo: 'Momentos Decisivos',
        modulos: [
          'momentos-desafios-primeiro-decisivo',
          'momentos-desafios-segundo-decisivo',
          'momentos-desafios-terceiro-decisivo',
          'momentos-desafios-quarto-decisivo',
        ],
        visivelParaUsuaria: true,
      },
      {
        chave: 'ano-pessoal',
        titulo: 'Ano Pessoal',
        modulos: ['ano-pessoal-atual', 'ano-pessoal-proximo'],
        visivelParaUsuaria: true,
      },
      unica('tendencias-ocultas', 'Tendências Ocultas'),
      unica('resposta-subconsciente', 'Resposta Subconsciente'),
      unica('conclusao', 'Conclusão', false),
    ],
  },
  astrology: {
    titulo: 'Astrologia',
    secoes: [
      unica('sol', 'Sol'),
      unica('ascendente', 'Ascendente'),
      unica('lua', 'Lua'),
      unica('meio-ceu', 'Meio do Céu'),
      unica('casa-dinheiro', 'Casa do Dinheiro'),
      unica('casa-comunicacao', 'Casa da Comunicação'),
      unica('elemento-fogo', 'Elemento Fogo'),
      unica('elemento-terra', 'Elemento Terra'),
      unica('elemento-ar', 'Elemento Ar'),
      unica('elemento-agua', 'Elemento Água'),
      unica('conclusao', 'Conclusão', false),
    ],
  },
  'perfect-plain': {
    titulo: 'Plano Perfeito',
    secoes: [unica('perfect-plain', 'Plano Perfeito')],
  },
};

export function isPilarAnalise(valor: string | null | undefined): valor is PilarAnalise {
  return !!valor && (PILARES_ANALISE as readonly string[]).includes(valor);
}

/** Seção que a página da usuária abre pela rota; `undefined` se não há página. */
export function secaoDaUsuaria(pilar: PilarAnalise, chave: string): SecaoAnalise | undefined {
  return SUPPLY_CATALOG[pilar].secoes.find((s) => s.chave === chave && s.visivelParaUsuaria);
}

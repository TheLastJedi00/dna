/** Listas e faixas da Astrologia (spec 011). Iguais às da API. */
export const SIGNOS = [
  'Áries',
  'Touro',
  'Gêmeos',
  'Câncer',
  'Leão',
  'Virgem',
  'Libra',
  'Escorpião',
  'Sagitário',
  'Capricórnio',
  'Aquário',
  'Peixes',
] as const;

export const CASAS = [1, 12] as const;

/**
 * Quantos pontos o mapa tem em cada elemento: os 14 da tabela do astro.com
 * (10 planetas, Nodo, Quíron, Ascendente e MC; spec 012, decisão 12).
 */
export const PLANETAS_POR_ELEMENTO = [0, 14] as const;

/**
 * Faixas da Numerologia (spec 011, decisões 11 e 12). Iguais às do
 * `numerology.constants.ts` da API: alterar uma exige alterar a outra.
 */
export const FAIXAS = {
  /** Perfil, ciclos de vida e momentos decisivos (inclui os mestres 11, 22, 33). */
  numero: [1, 33],
  desafio: [0, 8],
  /** Início e fim dos períodos são anos. */
  ano: [1900, 2200],
  anoPessoal: [1, 9],
  /** Tendências ocultas e números favoráveis. */
  lista: [1, 99],
  respostasSubconscientes: [2, 9],
} as const satisfies Record<string, readonly [number, number]>;

/** Fim do último período de cada grupo, quando não tem ano. */
export const EM_DIANTE = 'em diante';

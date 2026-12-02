import { CENTROS, Centro } from '../models/human-design.constants';

/**
 * Grade dos 9 centros (spec 011): no formulário cada centro tem um estado; na
 * API continuam os três textos de hoje, nomes separados por vírgula.
 */
export type EstadoCentro = 'definido' | 'indefinido' | 'aberto';

export interface CentrosTexto {
  definidos: string;
  indefinidos: string;
  abertos: string;
}

export type GradeCentros = Record<Centro, EstadoCentro | ''>;

const GRUPO: Record<EstadoCentro, keyof CentrosTexto> = {
  definido: 'definidos',
  indefinido: 'indefinidos',
  aberto: 'abertos',
};

export const gradeVazia = (): GradeCentros =>
  Object.fromEntries(CENTROS.map((c) => [c, ''])) as GradeCentros;

/** Grade → textos, na ordem da grade. Centro sem estado não entra em nenhum. */
export function gradeParaTexto(grade: Partial<GradeCentros>): CentrosTexto {
  const texto: CentrosTexto = { definidos: '', indefinidos: '', abertos: '' };
  for (const estado of Object.keys(GRUPO) as EstadoCentro[]) {
    texto[GRUPO[estado]] = CENTROS.filter((c) => grade[c] === estado).join(', ');
  }
  return texto;
}

/**
 * Textos gravados → grade. Nome desconhecido é ignorado e o centro fica sem
 * marcação, para a pessoa escolher (Estratégia 4).
 */
export function textoParaGrade(texto: Partial<CentrosTexto> | null | undefined): GradeCentros {
  const grade = gradeVazia();
  for (const estado of Object.keys(GRUPO) as EstadoCentro[]) {
    for (const nome of (texto?.[GRUPO[estado]] ?? '').split(',')) {
      const centro = nome.trim() as Centro;
      if ((CENTROS as readonly string[]).includes(centro)) grade[centro] = estado;
    }
  }
  return grade;
}

/**
 * Origem e revisão de um pilar (spec 012, Estratégias 5 e 6). Quem grava é a
 * API: o front só lê e nunca envia esses campos.
 */
export type Origem = 'automatico' | 'manual';
export type Revisao = 'a_revisar' | 'revisado';

export interface CamposDeRevisao {
  /** Ausente nos registros antigos: vale `manual`. */
  origem?: Origem;
  revisao?: Revisao;
  revisadoPor?: string;
  revisadoEm?: string;
  calculadoCom?: string;
  /** Dados de nascimento mudaram depois da revisão: o pilar não foi recalculado. */
  nascimentoAlterado?: boolean;
}

export const estaARevisar = (pilar: CamposDeRevisao | null | undefined): boolean =>
  pilar?.revisao === 'a_revisar';

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { EM_DIANTE, FAIXAS } from '../../../core/models/numerology.constants';
import { periodoValido } from '../../../core/utils/periodo-ano-pessoal';

/**
 * Validadores dos formulários (spec 011). `fimDoPeriodo` e `ateDoPeriodo` leem
 * um campo irmão: o formulário revalida o campo quando o irmão muda.
 *
 * Vazio é responsabilidade do `Validators.required`: aqui todo validador aceita
 * `''`/`null`, para o campo vazio mostrar uma única mensagem.
 */

const vazio = (valor: unknown) => valor === null || valor === undefined || valor === '';

const ehInteiroEntre = (valor: unknown, min: number, max: number) => {
  const n = typeof valor === 'number' ? valor : Number(valor);
  return (
    (typeof valor === 'number' || (typeof valor === 'string' && valor.trim() !== '')) &&
    Number.isInteger(n) &&
    n >= min &&
    n <= max
  );
};

/** Número inteiro de `min` a `max`. Erro: `{ inteiroEntre: { min, max } }`. */
export function inteiroEntre(min: number, max: number): ValidatorFn {
  return (control) =>
    vazio(control.value) || ehInteiroEntre(control.value, min, max)
      ? null
      : { inteiroEntre: { min, max } };
}

/**
 * "Termina em" de um período da Numerologia: ano depois do "Começa em" (irmão
 * `inicio` no mesmo grupo) ou, só no último período, "em diante".
 * Erro: `{ fimDoPeriodo: { podeEmDiante } }`.
 */
export function fimDoPeriodo(podeEmDiante: boolean): ValidatorFn {
  const [anoMin, anoMax] = FAIXAS.ano;
  return (control) => {
    const fim = control.value;
    if (vazio(fim)) return null;
    if (fim === EM_DIANTE) return podeEmDiante ? null : { fimDoPeriodo: { podeEmDiante } };
    const inicio = Number(control.parent?.get('inicio')?.value);
    const ok =
      ehInteiroEntre(fim, anoMin, anoMax) && (!Number.isInteger(inicio) || Number(fim) > inicio);
    return ok ? null : { fimDoPeriodo: { podeEmDiante } };
  };
}

/**
 * "Até" do ano pessoal (data `aaaa-mm-dd`): depois do "De" (irmão `de`) e antes
 * de completar 1 ano. Erro: `{ periodoAnoPessoal: true }`.
 */
export const ateDoPeriodo: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const ate = control.value;
  const de = control.parent?.get('de')?.value;
  if (vazio(ate) || vazio(de)) return null;
  return periodoValido(de, ate) ? null : { periodoAnoPessoal: true };
};

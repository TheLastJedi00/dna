import { ValidationErrors } from '@angular/forms';

/**
 * Mensagem de erro de um campo (spec 011, Estratégia 1): diz **como corrigir**,
 * nunca só "inválido". Uma por vez, na ordem de prioridade abaixo (vazio antes
 * de formato).
 *
 * `pattern` não tem texto genérico útil: o campo passa o seu em `overrides`
 * (ex.: "Use o formato 10-20."). Qualquer chave pode ser sobrescrita.
 */
export type MensagensDoCampo = Partial<Record<string, string>>;

type Gerador = (erro: any) => string;

const MENSAGENS: Record<string, Gerador> = {
  required: () => 'Preencha este campo.',
  email: () => 'Use um e-mail no formato nome@exemplo.com.',
  minlength: (e) => `Use pelo menos ${e.requiredLength} caracteres.`,
  maxlength: (e) => `Use no máximo ${e.requiredLength} caracteres.`,
  min: (e) => `Use um número a partir de ${e.min}.`,
  max: (e) => `Use um número até ${e.max}.`,
  inteiroEntre: (e) => `Use um número inteiro de ${e.min} a ${e.max}.`,
  fimDoPeriodo: (e) =>
    e.podeEmDiante
      ? 'Use um ano depois do início ou marque “em diante”.'
      : 'Use um ano depois do início.',
  periodoAnoPessoal: () => 'Use uma data depois de “De” e antes de completar 1 ano.',
  pattern: () => 'Siga o formato do exemplo.',
};

// `inteiroEntre` antes de min/max: o `min`/`max` do input número também
// valida, e a faixa inteira diz mais que só o limite.
const PRIMEIRAS = ['required', 'inteiroEntre'];
const ORDEM = [...PRIMEIRAS, ...Object.keys(MENSAGENS).filter((k) => !PRIMEIRAS.includes(k))];

export function mensagemDoErro(
  errors: ValidationErrors | null | undefined,
  overrides: MensagensDoCampo = {},
): string | null {
  if (!errors) return null;
  const chaves = [...ORDEM, ...Object.keys(errors).filter((k) => !ORDEM.includes(k))];
  for (const chave of chaves) {
    if (!(chave in errors)) continue;
    return overrides[chave] ?? MENSAGENS[chave]?.(errors[chave]) ?? 'Confira este campo.';
  }
  return null;
}

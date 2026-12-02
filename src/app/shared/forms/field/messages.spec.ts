import { FormControl, Validators } from '@angular/forms';
import { mensagemDoErro } from './messages';
import { inteiroEntre } from './validators';

describe('mensagemDoErro (spec 011)', () => {
  it('sem erro, sem mensagem', () => {
    expect(mensagemDoErro(null)).toBeNull();
    expect(mensagemDoErro(new FormControl('x', Validators.required).errors)).toBeNull();
  });

  it('diz como corrigir cada validador', () => {
    expect(mensagemDoErro({ required: true })).toBe('Preencha este campo.');
    expect(mensagemDoErro({ email: true })).toBe('Use um e-mail no formato nome@exemplo.com.');
    expect(mensagemDoErro({ minlength: { requiredLength: 6, actualLength: 2 } })).toBe(
      'Use pelo menos 6 caracteres.',
    );
    expect(mensagemDoErro(new FormControl(13, inteiroEntre(1, 12)).errors)).toBe(
      'Use um número inteiro de 1 a 12.',
    );
    expect(mensagemDoErro({ fimDoPeriodo: { podeEmDiante: true } })).toContain('em diante');
    expect(mensagemDoErro({ fimDoPeriodo: { podeEmDiante: false } })).toBe(
      'Use um ano depois do início.',
    );
  });

  it('vazio vem antes do formato', () => {
    expect(mensagemDoErro({ pattern: {}, required: true })).toBe('Preencha este campo.');
  });

  it('o campo sobrescreve a mensagem (pattern)', () => {
    expect(mensagemDoErro({ pattern: {} }, { pattern: 'Use o formato 10-20.' })).toBe(
      'Use o formato 10-20.',
    );
  });

  it('erro sem mensagem cadastrada não fica em branco', () => {
    expect(mensagemDoErro({ desconhecido: true })).toBe('Confira este campo.');
  });

  it('nenhuma mensagem diz só "inválido"', () => {
    const erros = [
      { required: true },
      { email: true },
      { min: { min: 1 } },
      { max: { max: 9 } },
      { pattern: {} },
      { periodoAnoPessoal: true },
    ];
    for (const e of erros) expect(mensagemDoErro(e)).not.toMatch(/inválid/i);
  });

  it('com max do input e inteiroEntre juntos, mostra a faixa inteira', () => {
    expect(
      mensagemDoErro({ max: { max: 12, actual: 13 }, inteiroEntre: { min: 1, max: 12 } }),
    ).toBe('Use um número inteiro de 1 a 12.');
  });
});

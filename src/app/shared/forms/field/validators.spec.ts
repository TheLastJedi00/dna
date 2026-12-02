import { AbstractControl, FormControl, FormGroup } from '@angular/forms';
import { ateDoPeriodo, fimDoPeriodo, inteiroEntre } from './validators';
import {
  anoDoAniversarioAtual,
  formatarPeriodo,
  lerPeriodo,
  periodoValido,
  sugerirPeriodo,
} from '../../../core/utils/periodo-ano-pessoal';
import { gradeParaTexto, gradeVazia, textoParaGrade } from '../../../core/utils/centros';

/** O validador lê o irmão: só enxerga o grupo depois de montado. */
function revalidar(control: AbstractControl) {
  control.updateValueAndValidity();
  return control.errors;
}

describe('Validadores dos formulários (spec 011)', () => {
  describe('inteiroEntre', () => {
    const v = inteiroEntre(1, 12);
    const erro = (valor: unknown) => v(new FormControl(valor));

    it('aceita vazio e inteiros na faixa (número ou texto)', () => {
      for (const ok of ['', null, 1, 12, '7']) expect(erro(ok)).toBeNull();
    });

    it('recusa fora da faixa e não inteiros', () => {
      for (const ruim of [0, 13, 2.5, 'abc', ' ']) {
        expect(erro(ruim)).toEqual({ inteiroEntre: { min: 1, max: 12 } });
      }
    });
  });

  describe('fimDoPeriodo', () => {
    const grupo = (inicio: unknown, fim: unknown, podeEmDiante: boolean) =>
      revalidar(
        new FormGroup({
          inicio: new FormControl(inicio),
          fim: new FormControl(fim, fimDoPeriodo(podeEmDiante)),
        }).controls.fim,
      );

    it('aceita ano depois do início', () => {
      expect(grupo(2000, 2033, false)).toBeNull();
    });

    it('recusa ano igual ou antes do início', () => {
      expect(grupo(2000, 2000, false)).toEqual({ fimDoPeriodo: { podeEmDiante: false } });
      expect(grupo(2000, 1999, true)).toEqual({ fimDoPeriodo: { podeEmDiante: true } });
    });

    it('"em diante" só no último período', () => {
      expect(grupo(2060, 'em diante', true)).toBeNull();
      expect(grupo(2060, 'em diante', false)).toEqual({ fimDoPeriodo: { podeEmDiante: false } });
    });

    it('recusa idade e texto qualquer', () => {
      expect(grupo(2000, 28, false)).not.toBeNull();
      expect(grupo(2000, '?', true)).not.toBeNull();
    });
  });

  describe('ano pessoal', () => {
    const ate = (de: string, valor: string) =>
      revalidar(
        new FormGroup({ de: new FormControl(de), ate: new FormControl(valor, ateDoPeriodo) })
          .controls.ate,
      );

    it('"Até" depois do "De" e antes de 1 ano', () => {
      expect(ate('2026-08-12', '2027-08-11')).toBeNull();
      expect(ate('2026-08-12', '2027-08-12')).toEqual({ periodoAnoPessoal: true });
      expect(ate('2026-08-12', '2026-08-01')).toEqual({ periodoAnoPessoal: true });
    });

    it('formata e lê o texto da API', () => {
      const datas = { de: '2026-08-12', ate: '2027-08-11' };
      expect(formatarPeriodo(datas)).toBe('de 12/08/2026 até 11/08/2027');
      expect(lerPeriodo('de 12/08/2026 até 11/08/2027')).toEqual(datas);
      expect(lerPeriodo('até 12/08/26')).toBeNull();
      expect(periodoValido('2026-02-31', '2026-12-01')).toBe(false);
    });

    it('sugere o período pelo aniversário', () => {
      expect(sugerirPeriodo('1990-05-02', 2026)).toEqual({ de: '2026-05-02', ate: '2027-05-01' });
      expect(sugerirPeriodo('02/05/1990', 2026)).toEqual({ de: '2026-05-02', ate: '2027-05-01' });
      expect(sugerirPeriodo('', 2026)).toBeNull();
    });

    it('ano do aniversário mais recente', () => {
      const hoje = new Date(2026, 11, 2);
      expect(anoDoAniversarioAtual('1990-05-02', hoje)).toBe(2026);
      expect(anoDoAniversarioAtual('1990-12-25', hoje)).toBe(2025);
    });
  });

  describe('grade de centros', () => {
    it('texto ↔ grade, na ordem da grade', () => {
      const grade = textoParaGrade({
        definidos: 'G, Garganta, Ajna',
        indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
        abertos: 'Baço',
      });
      expect(grade.G).toBe('definido');
      expect(grade['Baço']).toBe('aberto');
      expect(gradeParaTexto(grade)).toEqual({
        definidos: 'Ajna, Garganta, G',
        indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
        abertos: 'Baço',
      });
    });

    it('nome desconhecido deixa o centro sem marcação', () => {
      const grade = textoParaGrade({ definidos: 'Centro G', indefinidos: '', abertos: '' });
      expect(grade).toEqual(gradeVazia());
    });
  });
});

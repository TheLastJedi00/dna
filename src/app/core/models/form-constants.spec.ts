import { SIGNOS } from './astrology.constants';
import { UFS } from './brasil.constants';
import {
  AUTORIDADES,
  CANAL_PATTERN,
  CENTROS,
  PERFIS,
  PORTOES_PATTERN,
  TIPOS_AURICOS,
  TIPO_AURICO_MAP,
} from './human-design.constants';
import { FAIXAS } from './numerology.constants';

/** As listas espelham as da API (spec 011): o tamanho é a primeira guarda. */
describe('Listas dos formulários (spec 011)', () => {
  it('têm os tamanhos da API', () => {
    expect(AUTORIDADES.length).toBe(7);
    expect(PERFIS.length).toBe(12);
    expect(CENTROS.length).toBe(9);
    expect(SIGNOS.length).toBe(12);
    expect(UFS.length).toBe(27);
    expect(new Set(UFS).size).toBe(27);
  });

  it('o tipo áurico deriva assinatura e tema do não-ser', () => {
    expect(TIPO_AURICO_MAP['Geradora Manifestante']).toEqual(
      jasmine.objectContaining({ assinatura: 'Satisfação', tema_do_nao_ser: 'Frustração' }),
    );
    expect(TIPO_AURICO_MAP.Refletora).toEqual(
      jasmine.objectContaining({ assinatura: 'Surpresa', tema_do_nao_ser: 'Decepção' }),
    );
    for (const tipo of TIPOS_AURICOS) {
      expect(TIPO_AURICO_MAP[tipo].assinatura).toBeTruthy();
      expect(TIPO_AURICO_MAP[tipo].tema_do_nao_ser).toBeTruthy();
    }
  });

  it('formatos de canal e portões', () => {
    expect(CANAL_PATTERN.test('10-20')).toBe(true);
    expect(CANAL_PATTERN.test('10 20')).toBe(false);
    expect(PORTOES_PATTERN.test('4/49 - 23/43')).toBe(true);
    expect(PORTOES_PATTERN.test('4/49-23/43')).toBe(false);
  });

  it('faixas da numerologia', () => {
    expect(FAIXAS.numero).toEqual([1, 33]);
    expect(FAIXAS.desafio).toEqual([0, 8]);
  });
});

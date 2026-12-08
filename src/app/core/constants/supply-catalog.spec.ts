import {
  isPilarAnalise,
  MODULOS_VALIDOS,
  PILARES_ANALISE,
  secaoDaUsuaria,
  SUPPLY_CATALOG,
} from './supply-catalog';

describe('supply-catalog (spec 013)', () => {
  for (const pilar of PILARES_ANALISE) {
    it(`${pilar}: cobre cada módulo válido uma vez, na ordem da API`, () => {
      const doCatalogo = SUPPLY_CATALOG[pilar].secoes.flatMap((s) => s.modulos);
      expect([...doCatalogo].sort()).toEqual([...MODULOS_VALIDOS[pilar]].sort());
      expect(new Set(doCatalogo).size).toBe(doCatalogo.length);
    });

    it(`${pilar}: chaves únicas e títulos preenchidos`, () => {
      const secoes = SUPPLY_CATALOG[pilar].secoes;
      expect(new Set(secoes.map((s) => s.chave)).size).toBe(secoes.length);
      expect(secoes.every((s) => s.titulo.trim().length > 0)).toBeTrue();
    });
  }

  it('portões e canais do Desenho Humano não aparecem para a usuária', () => {
    expect(secaoDaUsuaria('human-design', 'canais')).toBeUndefined();
    expect(secaoDaUsuaria('human-design', 'portao-desenho-sol')).toBeUndefined();
    expect(secaoDaUsuaria('human-design', 'perfil')?.titulo).toBe('Perfil');
  });

  it('agrupa os ciclos de vida da Numerologia numa seção', () => {
    expect(secaoDaUsuaria('numerology', 'ciclos-de-vida')?.modulos.length).toBe(3);
  });

  it('isPilarAnalise', () => {
    expect(isPilarAnalise('astrology')).toBeTrue();
    expect(isPilarAnalise('perfect-plain')).toBeTrue();
    expect(isPilarAnalise('tarot')).toBeFalse();
    expect(isPilarAnalise(null)).toBeFalse();
  });
});

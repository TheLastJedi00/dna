import { mapComLimite } from './concorrencia';

const tique = () => new Promise((r) => setTimeout(r, 0));

describe('mapComLimite', () => {
  it('devolve os resultados na ordem da entrada, não na de conclusão', async () => {
    const atrasos = [30, 5, 15, 1];
    const r = await mapComLimite(
      atrasos,
      2,
      (ms, i) => new Promise<string>((res) => setTimeout(() => res(`${i}:${ms}`), ms)),
    );
    expect(r).toEqual(['0:30', '1:5', '2:15', '3:1']);
  });

  it('nunca roda mais que o limite ao mesmo tempo', async () => {
    let emCurso = 0;
    let pico = 0;
    await mapComLimite(Array.from({ length: 12 }), 3, async () => {
      emCurso++;
      pico = Math.max(pico, emCurso);
      await tique();
      emCurso--;
    });
    expect(pico).toBe(3);
  });

  it('rejeita com o primeiro erro e não inicia itens novos depois dele', async () => {
    const chamados: number[] = [];
    const r = mapComLimite([0, 1, 2, 3], 2, async (i) => {
      chamados.push(i);
      await tique();
      if (i === 0) throw new Error('falhou');
    });
    await expectAsync(r).toBeRejectedWithError('falhou');
    await tique();
    await tique();
    expect(chamados).not.toContain(3);
  });

  it('lista vazia resolve com lista vazia', async () => {
    expect(await mapComLimite([], 5, () => Promise.resolve(1))).toEqual([]);
  });
});

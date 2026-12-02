/** Gera os dois fios e os degraus da hélice decorativa (viewBox 120×320). */
export function helixPaths() {
  const height = 320;
  const center = 60;
  const amplitude = 34;
  const turns = 2.2;
  const x = (y: number, phase: number) =>
    center + amplitude * Math.sin((y / height) * 2 * Math.PI * turns + phase);
  const strand = (phase: number) => {
    const points: string[] = [];
    for (let y = -10; y <= height + 10; y += 4) {
      points.push(`${x(y, phase).toFixed(1)} ${y}`);
    }
    return `M${points.join(' L')}`;
  };
  const rungs: { x1: string; x2: string; y: number }[] = [];
  for (let y = 6; y < height; y += 16) {
    rungs.push({ x1: x(y, 0).toFixed(1), x2: x(y, Math.PI).toFixed(1), y });
  }
  return { a: strand(0), b: strand(Math.PI), rungs };
}

/** Hélice da 010: faixa de boas-vindas (animada) e login (estática, spec 011). */
export const HELIX = helixPaths();

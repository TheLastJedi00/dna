/**
 * Período do ano pessoal (spec 011, decisão 10). No formulário são duas datas
 * (`aaaa-mm-dd`, do `<input type="date">`); na API é um texto
 * `de dd/mm/aaaa até dd/mm/aaaa`, o mesmo formato que o backend valida.
 */

export interface PeriodoDatas {
  /** `aaaa-mm-dd` */
  de: string;
  /** `aaaa-mm-dd` */
  ate: string;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const TEXTO = /^de (\d{2})\/(\d{2})\/(\d{4}) até (\d{2})\/(\d{2})\/(\d{4})$/;

const dois = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

/** `aaaa-mm-dd` → Date local, ou `null` se a data não existe (31/02). */
function lerIso(texto: string): Date | null {
  const m = ISO.exec(texto);
  if (!m) return null;
  const [a, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(a, mes - 1, dia);
  return d.getFullYear() === a && d.getMonth() === mes - 1 && d.getDate() === dia ? d : null;
}

/** "Até" depois do "De" e antes de completar 1 ano. */
export function periodoValido(de: string, ate: string): boolean {
  const inicio = lerIso(de);
  const fim = lerIso(ate);
  if (!inicio || !fim) return false;
  const umAno = new Date(inicio.getFullYear() + 1, inicio.getMonth(), inicio.getDate());
  return fim > inicio && fim < umAno;
}

/** Datas do formulário → texto gravado na API. */
export function formatarPeriodo({ de, ate }: PeriodoDatas): string {
  const br = (texto: string) => texto.split('-').reverse().join('/');
  return `de ${br(de)} até ${br(ate)}`;
}

/** Texto gravado → datas do formulário; `null` se não estiver no formato. */
export function lerPeriodo(texto: string | null | undefined): PeriodoDatas | null {
  const m = TEXTO.exec((texto ?? '').trim());
  if (!m) return null;
  const periodo = { de: `${m[3]}-${m[2]}-${m[1]}`, ate: `${m[6]}-${m[5]}-${m[4]}` };
  return lerIso(periodo.de) && lerIso(periodo.ate) ? periodo : null;
}

/**
 * Período sugerido pelo aniversário: o ano pessoal vai de um aniversário até a
 * véspera do seguinte (decisões de especificação). `nascimento` em `aaaa-mm-dd`
 * (pode trazer hora depois) ou `dd/mm/aaaa`; `null` se não der para ler.
 */
export function sugerirPeriodo(
  nascimento: string | null | undefined,
  ano: number,
): PeriodoDatas | null {
  const texto = nascimento ?? '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto) ?? /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!m) return null;
  const [dia, mes] =
    m[1].length === 4 ? [Number(m[3]), Number(m[2])] : [Number(m[1]), Number(m[2])];
  const inicio = new Date(ano, mes - 1, dia);
  const fim = new Date(ano + 1, mes - 1, dia - 1);
  return { de: iso(inicio), ate: iso(fim) };
}

/** Ano do aniversário mais recente (o ano pessoal "atual" começa nele). */
export function anoDoAniversarioAtual(
  nascimento: string | null | undefined,
  hoje = new Date(),
): number | null {
  const sugestao = sugerirPeriodo(nascimento, hoje.getFullYear());
  if (!sugestao) return null;
  return lerIso(sugestao.de)! > hoje ? hoje.getFullYear() - 1 : hoje.getFullYear();
}

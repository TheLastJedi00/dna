/**
 * Registro como pode vir da API: documentos antigos podem não ter algum grupo.
 * Usado pelos blocos de leitura dos pilares (spec 011) para não supor que todo
 * campo aninhado existe. Arrays ficam como estão.
 */
export type Parcial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[]
    ? T[K]
    : T[K] extends object
      ? Parcial<T[K]>
      : T[K];
};

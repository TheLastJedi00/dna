export interface Topic {
  title: string;
  items: string[];
}

export interface Supply {
  id: string;
  pillar: string;
  module: string;
  userId: string;
  topics: Topic[];
  /** Spec 013: última edição manual (ISO). Ausente = texto como a IA gerou. */
  editadoEm?: string;
  /** Spec 013: id de quem editou por último. */
  editadoPor?: string;
}

/** Módulo como a gestão o lê (spec 013): + nome de quem editou. */
export interface SupplyGestao extends Supply {
  editadoPorNome: string | null;
}

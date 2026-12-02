/**
 * Opções dos campos enumerados do Desenho Humano e as derivações entre eles.
 * O backend valida exatamente estas mesmas listas (`@IsIn`), então alterar um
 * valor aqui exige alterar o `human-design.constants.ts` da API.
 */

export const TIPOS_AURICOS = [
  'Geradora',
  'Geradora Manifestante',
  'Projetora',
  'Manifestadora',
  'Refletora',
] as const;

export const QUARTOS_DE_CRUZ = [
  'Quarto 1 - Iniciação',
  'Quarto 2 - Civilização',
  'Quarto 3 - Dualidade',
  'Quarto 4 - Mutação',
] as const;

export const ANGULOS = ['Ângulo Direito', 'Ângulo Esquerdo', 'Justa Posição'] as const;

export const AUTORIDADES = [
  'Emocional',
  'Sacral',
  'Esplênica',
  'Ego',
  'Autoprojetada',
  'Mental',
  'Lunar',
] as const;

export const PERFIS = [
  '1/3',
  '1/4',
  '2/4',
  '2/5',
  '3/5',
  '3/6',
  '4/6',
  '4/1',
  '5/1',
  '5/2',
  '6/2',
  '6/3',
] as const;

/** Os 9 centros, na ordem em que a grade do formulário os mostra. */
export const CENTROS = [
  'Cabeça',
  'Ajna',
  'Garganta',
  'G',
  'Coração',
  'Sacral',
  'Plexo Solar',
  'Baço',
  'Raiz',
] as const;

/** Canal: os dois portões, ex.: 10-20. */
export const CANAL_PATTERN = /^\d{1,2}-\d{1,2}$/;
/** Portões da encarnação: 4/49 - 23/43. */
export const PORTOES_PATTERN = /^\d{1,2}\/\d{1,2} - \d{1,2}\/\d{1,2}$/;
/** Ativação: portão de 1 a 64. */
export const PORTAO = [1, 64] as const;

export type TipoAurico = (typeof TIPOS_AURICOS)[number];
export type Centro = (typeof CENTROS)[number];
export type Angulo = (typeof ANGULOS)[number];

export interface TipoAuricoDerivado {
  aura: string;
  energia: string;
  palavra_chave: string;
  estrategia: string;
  assinatura: string;
  tema_do_nao_ser: string;
}

/**
 * Campos que o Tipo Áurico preenche sozinho no formulário. Assinatura e tema do
 * não-ser entraram na spec 011 (decisão 6) e são validados também na API.
 */
export const TIPO_AURICO_MAP: Record<TipoAurico, TipoAuricoDerivado> = {
  Geradora: {
    aura: 'Aberta e Envolvente',
    energia: 'Gera Energia',
    palavra_chave: 'Construtora',
    estrategia: 'Responder à Vida',
    assinatura: 'Satisfação',
    tema_do_nao_ser: 'Frustração',
  },
  'Geradora Manifestante': {
    aura: 'Aberta e Envolvente',
    energia: 'Gera Energia',
    palavra_chave: 'Construtora',
    estrategia: 'Responder à Vida',
    assinatura: 'Satisfação',
    tema_do_nao_ser: 'Frustração',
  },
  Projetora: {
    aura: 'Focalizada e Absorvente',
    energia: 'Não Energético',
    palavra_chave: 'Guia',
    estrategia: 'Aguardar os Convites',
    assinatura: 'Sucesso',
    tema_do_nao_ser: 'Amargura',
  },
  Manifestadora: {
    aura: 'Fechada e Repelente',
    energia: 'Inicia Energia',
    palavra_chave: 'Guia',
    estrategia: 'Informar Antes de Agir',
    assinatura: 'Paz',
    tema_do_nao_ser: 'Raiva',
  },
  Refletora: {
    aura: 'Que Tira Amostras',
    energia: 'Não Energético',
    palavra_chave: 'Discernidora',
    estrategia: 'Aguardar o Ciclo Lunar',
    assinatura: 'Surpresa',
    tema_do_nao_ser: 'Decepção',
  },
};

/** O Ângulo da Cruz define o Grupo de Destino. */
export const ANGULO_GRUPO_MAP: Record<Angulo, string> = {
  'Ângulo Direito': 'Pessoal',
  'Ângulo Esquerdo': 'Transpessoal',
  'Justa Posição': 'Justa Posição',
};

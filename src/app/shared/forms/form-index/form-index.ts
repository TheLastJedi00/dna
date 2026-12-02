import { Component, computed, effect, input, signal } from '@angular/core';
import { AbstractControl, FormArray, FormGroup, Validators } from '@angular/forms';

/** Uma seção (`<fieldset id>`) do formulário e o grupo de controles dela. */
export interface FormSection {
  id: string;
  titulo: string;
  grupo: AbstractControl | AbstractControl[];
}

/** Controles finais (folhas) de um grupo, array ou lista. */
export function folhas(grupo: AbstractControl | AbstractControl[]): AbstractControl[] {
  if (Array.isArray(grupo)) return grupo.flatMap(folhas);
  if (grupo instanceof FormGroup) return Object.values(grupo.controls).flatMap(folhas);
  if (grupo instanceof FormArray) return grupo.controls.flatMap(folhas);
  return [grupo];
}

/**
 * Progresso de uma seção: só contam os campos obrigatórios e habilitados, e
 * um campo está pronto quando é válido (preenchido no formato certo).
 */
export function progresso(grupo: AbstractControl | AbstractControl[]) {
  const obrigatorios = folhas(grupo).filter(
    (c) => c.enabled && c.hasValidator(Validators.required),
  );
  return {
    prontos: obrigatorios.filter((c) => c.valid).length,
    total: obrigatorios.length,
  };
}

/**
 * Índice de seções no topo dos formulários longos (spec 011, Estratégia 2):
 * quantos campos de cada seção estão prontos e clique para ir até ela. No
 * mobile vira uma linha rolável.
 */
@Component({
  selector: 'app-form-index',
  templateUrl: './form-index.html',
  styleUrl: './form-index.scss',
})
export class FormIndex {
  readonly secoes = input.required<FormSection[]>();
  readonly rotulo = input('Seções do formulário');

  /** Muda a cada evento dos controles: a contagem é recalculada. */
  private readonly versao = signal(0);

  readonly itens = computed(() => {
    this.versao();
    return this.secoes().map((s) => ({ ...s, ...progresso(s.grupo) }));
  });

  constructor() {
    // O cleanup também roda quando o componente é destruído.
    effect((onCleanup) => {
      const subs = this.secoes()
        .flatMap((s) => (Array.isArray(s.grupo) ? s.grupo : [s.grupo]))
        .map((g) => g.events.subscribe(() => this.versao.update((v) => v + 1)));
      onCleanup(() => subs.forEach((s) => s.unsubscribe()));
    });
  }

  irPara(id: string): void {
    const secao = document.getElementById(id);
    if (!secao) return;
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    secao.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
    // A legenda recebe o foco para o leitor de tela anunciar a seção.
    const legenda = secao.querySelector('legend') as HTMLElement | null;
    if (legenda) {
      legenda.tabIndex = -1;
      legenda.focus({ preventScroll: true });
    }
  }
}

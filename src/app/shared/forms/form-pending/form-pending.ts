import { Component, computed, input } from '@angular/core';
import { Pendencia, focarControle } from './form-submit';

/**
 * Resumo "Faltam N campos" mostrado junto do botão de salvar quando a pessoa
 * tenta salvar com pendências (spec 011, Estratégia 2). Cada item leva ao campo.
 */
@Component({
  selector: 'app-form-pending',
  templateUrl: './form-pending.html',
  styleUrl: './form-pending.scss',
})
export class FormPending {
  readonly pendencias = input.required<Pendencia[]>();

  readonly titulo = computed(() => {
    const n = this.pendencias().length;
    return n === 1 ? 'Falta 1 campo:' : `Faltam ${n} campos:`;
  });

  ir(evento: Event, id: string): void {
    evento.preventDefault();
    focarControle(id);
  }
}

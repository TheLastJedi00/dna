import { Component, input } from '@angular/core';
import { PilarAnalise } from '../../core/constants/supply-catalog';

/** Spec 013: análise de um pilar na gestão (leitura e edição por tópico). */
@Component({
  selector: 'app-pillar-analysis',
  template: '',
})
export class PillarAnalysis {
  userId = input.required<string>();
  pilar = input.required<PilarAnalise>();
}

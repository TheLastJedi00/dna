import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconTextButton } from '../../buttons/icon-text-button/icon-text-button';

export const TEXTO_A_REVISAR =
  'Preenchido automaticamente a partir do cadastro. Confira cada campo e salve.';
export const TEXTO_GERAR_BLOQUEADO = 'Confirme os dados do pilar antes de gerar a análise';

/**
 * Faixa do pilar "A revisar" (spec 012, Estratégia 6): explica de onde vieram
 * os dados e oferece "Confirmar sem alterar".
 */
@Component({
  selector: 'app-pillar-review',
  imports: [IconTextButton],
  template: `
    @if (aRevisar()) {
      <div class="pillar-review" role="status">
        <p>{{ texto }}</p>
        <app-icon-text-button
          (click)="confirmar.emit()"
          icon="check"
          text="Confirmar sem alterar"
          class="w-full bg-white text-secondary rounded-xl shadow-sm"
          align="center"
        ></app-icon-text-button>
      </div>
    }
  `,
  styles: `
    .pillar-review {
      display: grid;
      gap: 0.75rem;
      margin-bottom: 1rem;
      padding: 0.9rem 1rem;
      border-radius: 0.9rem;
      background: var(--color-surface-linen);
      box-shadow: inset 0 0 0 1px var(--color-secondary);
      color: var(--color-text);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PillarReview {
  readonly aRevisar = input(false);
  readonly confirmar = output<void>();
  protected readonly texto = TEXTO_A_REVISAR;
}

import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';

/**
 * Modal genérico no padrão visual dos modais existentes (user-details/error).
 * Projeta o conteúdo via <ng-content>. Atenção: o Angular cria o conteúdo
 * projetado junto com quem o declara, mesmo com o modal fechado. Para que um
 * form só carregue ao abrir, envolva-o em `@if` no template de quem usa o modal.
 */
@Component({
  selector: 'app-form-modal',
  imports: [],
  templateUrl: './form-modal.html',
  styleUrl: './form-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormModal {
  isOpen = input(false);
  title = input('');
  /** Formulários longos dos pilares: até ~720px no desktop (spec 011). */
  wide = input(false, { transform: booleanAttribute });
  close = output<void>();

  onClose() {
    this.close.emit();
  }
}

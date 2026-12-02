import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Linha das listas da gestão (spec 011, Estratégia 5): nome, um detalhe
 * opcional, o selo de situação e o chevron, dentro do painel `.map`. Substitui
 * os cartões com botão "Detalhes": a linha inteira é o botão.
 */
@Component({
  selector: 'app-list-row',
  templateUrl: './list-row.html',
  styleUrl: './list-row.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListRow {
  title = input.required<string>();
  /** Linha secundária (e-mail, área de atuação…). */
  meta = input<string | null | undefined>('');
  status = input<string>('');
  statusTone = input<'' | 'saved' | 'done' | 'off'>('');
  action = output<void>();
}

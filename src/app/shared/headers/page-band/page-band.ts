import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Faixa compacta das páginas internas (spec 011, Estratégia 5): fundo
 * espresso, "voltar" no topo e o título da página em Merriweather. Com `nome`,
 * o nome da pessoa vem abaixo em Style Script (a fonte script fica só para
 * nome de pessoa). Texto de apoio entra por projeção.
 */
@Component({
  selector: 'app-page-band',
  imports: [RouterLink],
  templateUrl: './page-band.html',
  styleUrl: './page-band.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageBand {
  titulo = input.required<string>();
  /** Nome da pessoa a que a página se refere (opcional). */
  nome = input<string | null | undefined>(null);
  /** Rota do "voltar"; sem ela o link não aparece. */
  voltarPara = input<string>('');
  voltarTexto = input<string>('Início');
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Skeleton } from '../../feedback/skeleton/skeleton';
import { HELIX } from './helix';

/**
 * Faixa de boas-vindas dos dashboards e do Meu Perfil (spec 010): fundo
 * espresso, o nome da pessoa em Style Script e uma hélice de DNA em ouro que
 * se desenha **uma vez** ao abrir (estática com `prefers-reduced-motion`).
 * Referência visual: `.claude/specs/010 - …/preview.html`.
 *
 * O nome é `null` enquanto carrega (skeleton). Quando o nome é um e-mail
 * (Manager sem perfil), vai em Merriweather, menor, para não estourar.
 * Conteúdo extra (frase de apoio, selos, voltar) entra por projeção.
 */
@Component({
  selector: 'app-welcome-band',
  imports: [Skeleton],
  templateUrl: './welcome-band.html',
  styleUrl: './welcome-band.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomeBand {
  /** Linha acima do nome ("Olá," / "Meu perfil"). */
  greeting = input<string>('Olá,');
  name = input<string | null>(null);
  /** O nome exibido é um e-mail (fallback): tipografia menor. */
  nameIsEmail = input<boolean>(false);
  /** Versão mais baixa, para páginas internas (Meu Perfil). */
  compact = input<boolean>(false);

  readonly helix = HELIX;
}

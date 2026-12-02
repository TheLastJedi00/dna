import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Skeleton } from '../skeleton/skeleton';

/**
 * Lista no formato das linhas reais (spec 011): painel branco com nome, selo e
 * chevron, para os dados chegarem sem salto.
 */
@Component({
  selector: 'app-skeleton-list',
  imports: [Skeleton],
  template: `
    <div role="status" aria-busy="true" class="map w-full">
      <span class="sr-only">Carregando…</span>
      @for (i of items(); track i) {
        <div
          class="flex items-center gap-3 px-[1.1rem] min-h-[64px] border-t border-[rgba(154,139,120,0.3)] first-of-type:border-t-0"
        >
          <app-skeleton width="min(14rem, 55%)" height="1rem" radius="0.375rem" />
          <span class="flex-1"></span>
          <app-skeleton width="3.5rem" height="1.25rem" radius="9999px" />
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonList {
  count = input(6);
  items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}

import { ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { Subscription } from 'rxjs';

export interface Pendencia {
  /** id do controle com erro (o link do resumo leva até ele). */
  id: string;
  rotulo: string;
}

/** Nome do controle como o leitor de tela lê: label[for], aria-labelledby ou aria-label. */
function rotuloDe(controle: HTMLElement, raiz: HTMLElement): string {
  const label = raiz.querySelector(`label[for="${CSS.escape(controle.id)}"]`);
  const pelosIds = (controle.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .map((id) => (id ? document.getElementById(id)?.textContent : ''))
    .filter(Boolean)
    .join(' ');
  const texto = label?.textContent || pelosIds || controle.getAttribute('aria-label') || '';
  return texto
    .replace(/\(opcional\)/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Controles marcados com erro (`aria-invalid`, posto pelo `app-field`), na ordem da tela. */
export function coletarPendencias(raiz: HTMLElement): Pendencia[] {
  return Array.from(raiz.querySelectorAll<HTMLElement>('[aria-invalid="true"]'))
    .filter((el) => el.id)
    .map((el) => ({ id: el.id, rotulo: rotuloDe(el, raiz) }));
}

/** Leva o foco até um controle, rolando a tela até ele. */
export function focarControle(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
}

/**
 * Salvar com o botão sempre habilitado (spec 011, Estratégia 2). Use no
 * componente do formulário, dentro do contexto de injeção:
 *
 * ```ts
 * readonly envio = new FormSubmit();
 * salvar() { if (!this.envio.tentar(this.form)) return; ... }
 * ```
 *
 * Com pendências: marca tudo como `touched`, preenche `pendencias` (para o
 * `app-form-pending`) e leva o foco ao primeiro campo com erro. O resumo se
 * atualiza enquanto a pessoa corrige.
 */
export class FormSubmit {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  private acompanhando: Subscription | null = null;

  readonly pendencias = signal<Pendencia[]>([]);

  /** `true` se pode salvar. */
  tentar(form: AbstractControl): boolean {
    if (form.valid) {
      this.limpar();
      return true;
    }
    form.markAllAsTouched();
    this.depoisDoRender(() => {
      const itens = coletarPendencias(this.host);
      this.pendencias.set(itens);
      if (itens[0]) focarControle(itens[0].id);
    });
    this.acompanhando ??= form.statusChanges.subscribe(() =>
      this.depoisDoRender(() => this.pendencias.set(coletarPendencias(this.host))),
    );
    return false;
  }

  /** Esquece o resumo (ao salvar, cancelar ou fechar). */
  limpar(): void {
    this.acompanhando?.unsubscribe();
    this.acompanhando = null;
    this.pendencias.set([]);
  }

  private depoisDoRender(fn: () => void): void {
    afterNextRender({ read: fn }, { injector: this.injector });
  }
}

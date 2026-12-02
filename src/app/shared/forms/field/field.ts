import {
  AfterContentInit,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { MensagensDoCampo, mensagemDoErro } from './messages';

let sequencia = 0;

/**
 * Campo comum do app (spec 011, Estratégia 1): rótulo visível, dica de
 * formato, "opcional" quando for, e a mensagem de erro dizendo como corrigir.
 *
 * Projeta um único controle (`input`, `select`, `textarea`) com
 * `formControlName`/`formControl` e cuida sozinho de `for`/`id`,
 * `aria-describedby` e `aria-invalid`. O erro aparece depois que a pessoa sai
 * do campo ou tenta salvar (`markAllAsTouched`).
 *
 * ```html
 * <app-field label="Casa" hint="De 1 a 12">
 *   <input type="number" formControlName="casa" />
 * </app-field>
 * ```
 */
@Component({
  selector: 'app-field',
  templateUrl: './field.html',
  styleUrl: './field.scss',
  host: { '[class.field-invalid]': 'erro() !== null' },
})
export class Field implements AfterContentInit {
  readonly label = input.required<string>();
  readonly hint = input('');
  readonly optional = input(false, { transform: booleanAttribute });
  /** Rótulo só para leitor de tela (células das tabelas de entrada). */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  readonly messages = input<MensagensDoCampo>({});

  private readonly ngControl = contentChild.required(NgControl);
  private readonly controle = contentChild.required(NgControl, { read: ElementRef });
  private readonly destroyRef = inject(DestroyRef);

  private readonly n = ++sequencia;
  readonly hintId = `campo-${this.n}-dica`;
  readonly errorId = `campo-${this.n}-erro`;
  readonly controlId = signal(`campo-${this.n}`);

  /** Muda a cada evento do controle (valor, status, touched): o erro é recalculado. */
  private readonly versao = signal(0);

  readonly erro = computed(() => {
    this.versao();
    const control = this.ngControl().control;
    if (!control?.invalid || !control.touched) return null;
    const el = this.controle().nativeElement as HTMLElement;
    const padrao: MensagensDoCampo =
      el.tagName === 'SELECT' ? { required: 'Escolha uma opção.' } : {};
    return mensagemDoErro(control.errors, { ...padrao, ...this.messages() });
  });

  constructor() {
    afterRenderEffect(() => {
      const el = this.controle().nativeElement as HTMLElement;
      const erro = this.erro();
      el.id = this.controlId();
      const descritores = [this.hint() ? this.hintId : null, erro ? this.errorId : null];
      const describedBy = descritores.filter(Boolean).join(' ');
      if (describedBy) el.setAttribute('aria-describedby', describedBy);
      else el.removeAttribute('aria-describedby');
      if (erro) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    });
  }

  ngAfterContentInit(): void {
    const el = this.controle().nativeElement as HTMLElement;
    if (el.id) this.controlId.set(el.id);
    const control = this.ngControl().control;
    if (!control) return;
    const sub = control.events.subscribe(() => this.versao.update((v) => v + 1));
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }
}

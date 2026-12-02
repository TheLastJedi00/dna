import { Component, computed, effect, inject, input, model, output, signal } from '@angular/core';
import { IconTextButton } from '../../buttons/icon-text-button/icon-text-button';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserData } from '../../../core/models/userdata.model';
import { UserService } from '../../../core/services/user.service';
import { firstValueFrom } from 'rxjs';
import { Infinity } from '../../loading/infinity/infinity';
import { InviteService } from '../../../core/services/invite.service';
import { UFS } from '../../../core/models/brasil.constants';
import { Field } from '../field/field';
import { FormPending } from '../form-pending/form-pending';
import { FormSubmit } from '../form-pending/form-submit';
import { DEFAULT_PRONOUN, Pronoun, userLabel, newUserLabel } from '../../../core/utils/pronoun';

/**
 * Form de usuário reutilizado para **criar** e **editar**. Sem `user` é criação
 * (com o gatilho "Nova usuária"); com `user` é edição (prefill + updateUser,
 * sem os campos de acesso). O estado de abertura é controlável via `open`.
 */
@Component({
  selector: 'app-new-user-form',
  imports: [IconTextButton, ReactiveFormsModule, Infinity, Field, FormPending],
  templateUrl: './new-user-form.html',
  styleUrl: './new-user-form.scss',
})
export class NewUserForm {
  private fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly invite = inject(InviteService);

  /** Usuário em edição; ausente => modo criação. */
  user = input<UserData | null>(null);
  /** Exibe o botão-gatilho "Nova usuária" (criação). */
  showTrigger = input<boolean>(true);
  /** Estado de abertura do modal (controlável pelo pai). */
  open = model<boolean>(false);

  modalClosed = output<void>();
  saved = output<void>();

  isEditing = computed(() => !!this.user());
  protected readonly ufs = UFS;
  /** Salvar sempre habilitado; com pendências mostra o resumo (spec 011). */
  protected readonly envio = new FormSubmit();
  isLoading = signal(false);

  /**
   * Pronome de tratamento. Fica em signal (e não em control) porque o template
   * flexiona título e botão a cada troca — sob zoneless, ler `control.value`
   * não dispararia re-render.
   */
  readonly pronoun = signal<Pronoun>(DEFAULT_PRONOUN);
  /** Termos da UI que acompanham o toggle. */
  readonly userTerm = computed(() => userLabel(this.pronoun()));
  readonly newUserTerm = computed(() => newUserLabel(this.pronoun()));

  setPronoun(pronoun: Pronoun) {
    this.pronoun.set(pronoun);
  }

  protected createUserForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    businessArea: [''],
    birthDate: ['', [Validators.required]],
    birthTime: ['', [Validators.required]],
    birthCity: ['', [Validators.required]],
    birthUf: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    effect(() => {
      this.applyModeValidators();
      if (this.open() && this.isEditing()) {
        this.patchFromUser();
      }
    });
  }

  /** Na edição o e-mail não é editável por aqui (é do Firebase Auth). */
  private applyModeValidators() {
    const { email } = this.createUserForm.controls;
    if (this.isEditing()) {
      email.clearValidators();
    } else {
      email.setValidators([Validators.required, Validators.email]);
    }
    email.updateValueAndValidity({ emitEvent: false });
  }

  private patchFromUser() {
    const u = this.user();
    if (!u) return;
    const sep = u.birthPlace.lastIndexOf('-');
    const city = sep >= 0 ? u.birthPlace.slice(0, sep) : u.birthPlace;
    const uf = sep >= 0 ? u.birthPlace.slice(sep + 1) : '';
    this.createUserForm.patchValue({
      fullName: u.fullName,
      birthDate: u.birthDate,
      birthTime: u.birthTime,
      birthCity: city,
      // UF fora da lista volta vazia, com erro (spec 011, Estratégia 4).
      birthUf: (UFS as readonly string[]).includes(uf) ? uf : '',
      businessArea: u.businessArea ?? '',
    });
    if (uf && !(UFS as readonly string[]).includes(uf)) {
      this.createUserForm.controls.birthUf.markAsTouched();
    }
    this.pronoun.set(u.pronoun ?? DEFAULT_PRONOUN);
  }

  onCancel() {
    this.reset();
    this.modalClosed.emit();
  }

  async submit() {
    if (!this.envio.tentar(this.createUserForm)) return;
    this.isLoading.set(true);
    const form = this.createUserForm.getRawValue();
    const profile = {
      fullName: form.fullName,
      birthDate: form.birthDate,
      birthTime: form.birthTime,
      birthPlace: `${form.birthCity}-${form.birthUf}`,
      businessArea: form.businessArea.trim(),
      pronoun: this.pronoun(),
    };
    try {
      if (this.isEditing()) {
        await firstValueFrom(this.userService.updateUser(this.user()!.id!, profile));
      } else {
        // Convite (spec 010): sem senha; a pessoa recebe "Defina sua senha".
        const email = form.email.trim();
        await firstValueFrom(this.userService.createUser({ ...profile, email }));
        await this.invite.send(email, { justCreated: true });
      }
      this.reset();
      this.saved.emit();
    } catch {
      // erro HTTP exibido pelo errorInterceptor global
    } finally {
      this.isLoading.set(false);
    }
  }

  private reset() {
    this.envio.limpar();
    this.open.set(false);
    this.createUserForm.reset();
    this.pronoun.set(DEFAULT_PRONOUN);
  }
}

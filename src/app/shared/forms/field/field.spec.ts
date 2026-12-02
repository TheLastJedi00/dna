import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Field } from './field';
import { inteiroEntre } from './validators';

@Component({
  imports: [Field, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <app-field label="Casa" hint="De 1 a 12">
        <input type="number" formControlName="casa" />
      </app-field>
      <app-field label="Signo">
        <select formControlName="signo">
          <option value="">—</option>
        </select>
      </app-field>
      <app-field label="Planetas" optional>
        <input id="meu-id" formControlName="planetas" />
      </app-field>
      <app-field label="Canal" [messages]="{ pattern: 'Use o formato 10-20.' }">
        <input formControlName="canal" />
      </app-field>
    </form>
  `,
})
class Host {
  form = new FormGroup({
    casa: new FormControl<number | null>(null, [Validators.required, inteiroEntre(1, 12)]),
    signo: new FormControl('', Validators.required),
    planetas: new FormControl(''),
    canal: new FormControl('10 20', Validators.pattern(/^\d{1,2}-\d{1,2}$/)),
  });
}

describe('Field (app-field)', () => {
  let fixture: ComponentFixture<Host>;
  let el: HTMLElement;

  const campo = (i: number) => el.querySelectorAll('app-field')[i] as HTMLElement;
  const controle = (i: number) =>
    campo(i).querySelector('input, select') as HTMLInputElement | HTMLSelectElement;
  const erro = (i: number) => campo(i).querySelector('.field-error')?.textContent?.trim() ?? null;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
    fixture = TestBed.createComponent(Host);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('liga o rótulo ao controle e descreve pela dica', () => {
    const label = campo(0).querySelector('label')!;
    const input = controle(0);
    expect(label.textContent).toContain('Casa');
    expect(label.getAttribute('for')).toBe(input.id);
    const dica = campo(0).querySelector('.field-hint')!;
    expect(dica.textContent).toContain('De 1 a 12');
    expect(input.getAttribute('aria-describedby')).toBe(dica.id);
  });

  it('respeita o id que o controle já tem', () => {
    expect(controle(2).id).toBe('meu-id');
    expect(campo(2).querySelector('label')!.getAttribute('for')).toBe('meu-id');
  });

  it('mostra "opcional" quando o campo é opcional', () => {
    expect(campo(2).querySelector('label')!.textContent).toContain('opcional');
    expect(campo(0).querySelector('label')!.textContent).not.toContain('opcional');
  });

  it('não mostra erro antes de a pessoa sair do campo', () => {
    expect(erro(0)).toBeNull();
    expect(controle(0).hasAttribute('aria-invalid')).toBe(false);
  });

  it('mostra o erro depois do blur e marca aria-invalid', async () => {
    controle(0).dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(erro(0)).toBe('Preencha este campo.');
    expect(controle(0).getAttribute('aria-invalid')).toBe('true');
    const erroId = campo(0).querySelector('.field-error')!.id;
    expect(controle(0).getAttribute('aria-describedby')).toContain(erroId);
  });

  it('troca a mensagem conforme o valor', async () => {
    const input = controle(0) as HTMLInputElement;
    input.value = '13';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(erro(0)).toBe('Use um número inteiro de 1 a 12.');
    input.value = '7';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(erro(0)).toBeNull();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('tentativa de salvar mostra todos os erros; select pede para escolher', async () => {
    fixture.componentInstance.form.markAllAsTouched();
    await fixture.whenStable();
    expect(erro(0)).toBe('Preencha este campo.');
    expect(erro(1)).toBe('Escolha uma opção.');
    expect(erro(2)).toBeNull();
    expect(erro(3)).toBe('Use o formato 10-20.');
  });
});

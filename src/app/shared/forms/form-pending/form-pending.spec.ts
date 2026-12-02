import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Field } from '../field/field';
import { FormIndex, FormSection, progresso } from '../form-index/form-index';
import { FormPending } from './form-pending';
import { FormSubmit } from './form-submit';

@Component({
  imports: [Field, FormIndex, FormPending, ReactiveFormsModule],
  template: `
    <app-form-index [secoes]="secoes" />
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <fieldset id="secao-tipo" formGroupName="tipo">
        <legend>Tipo</legend>
        <app-field label="Tipo áurico">
          <select formControlName="tipo_aurico">
            <option value="">—</option>
            <option>Refletora</option>
          </select>
        </app-field>
        <app-field label="Perfil"><input formControlName="perfil" /></app-field>
      </fieldset>
      <fieldset id="secao-astro" formGroupName="astro">
        <legend>Astrologia</legend>
        <app-field label="Casa"><input formControlName="casa" /></app-field>
        <app-field label="Planetas" optional><input formControlName="planetas" /></app-field>
      </fieldset>
      <app-form-pending [pendencias]="envio.pendencias()" />
      <button type="submit">Salvar</button>
    </form>
  `,
})
class Host {
  form = new FormGroup({
    tipo: new FormGroup({
      tipo_aurico: new FormControl('', Validators.required),
      perfil: new FormControl('', Validators.required),
    }),
    astro: new FormGroup({
      casa: new FormControl('', Validators.required),
      planetas: new FormControl(''),
    }),
  });
  secoes: FormSection[] = [
    { id: 'secao-tipo', titulo: 'Tipo', grupo: this.form.controls.tipo },
    { id: 'secao-astro', titulo: 'Astrologia', grupo: this.form.controls.astro },
  ];
  envio = new FormSubmit();
  salvos = 0;
  salvar() {
    if (this.envio.tentar(this.form)) this.salvos++;
  }
}

describe('Índice de seções e salvar com pendências (spec 011)', () => {
  let fixture: ComponentFixture<Host>;
  let el: HTMLElement;
  let host: Host;

  const contagens = () =>
    Array.from(el.querySelectorAll('.form-index-count')).map((c) =>
      c.textContent!.replace('campos prontos', '').trim(),
    );
  const salvar = async () => {
    (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await fixture.whenStable();
  };
  const digitar = async (seletor: string, valor: string) => {
    const input = el.querySelector(seletor) as HTMLInputElement;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('progresso conta só os obrigatórios válidos', () => {
    const grupo = new FormGroup({
      a: new FormControl('x', Validators.required),
      b: new FormControl('', Validators.required),
      c: new FormControl(''),
      lista: new FormArray([new FormControl('y', Validators.required)]),
    });
    expect(progresso(grupo)).toEqual({ prontos: 2, total: 3 });
  });

  it('o índice mostra e atualiza a contagem por seção', async () => {
    expect(contagens()).toEqual(['0 de 2', '0 de 1']);
    await digitar('input[formcontrolname=casa]', '5');
    expect(contagens()).toEqual(['0 de 2', '1 de 1']);
    expect(el.querySelectorAll('.form-index-item')[1].classList).toContain('is-done');
  });

  it('o clique no índice rola até a seção', () => {
    const fieldset = el.querySelector('#secao-astro') as HTMLElement;
    const spy = spyOn(fieldset, 'scrollIntoView');
    (el.querySelectorAll('.form-index-item')[1] as HTMLButtonElement).click();
    expect(spy).toHaveBeenCalled();
    expect(document.activeElement).toBe(fieldset.querySelector('legend'));
  });

  it('salvar com pendências não salva, lista os campos e foca o primeiro', async () => {
    await digitar('input[formcontrolname=perfil]', '2/4');
    await salvar();
    await fixture.whenStable();
    expect(host.salvos).toBe(0);
    const resumo = el.querySelector('.form-pending')!;
    expect(resumo.textContent).toContain('Faltam 2 campos');
    const links = Array.from(resumo.querySelectorAll('a')).map((a) => a.textContent!.trim());
    expect(links).toEqual(['Tipo áurico', 'Casa']);
    expect(document.activeElement).toBe(el.querySelector('select'));
  });

  it('o resumo acompanha a correção e o salvar passa quando completo', async () => {
    await salvar();
    await fixture.whenStable();
    await digitar('input[formcontrolname=casa]', '5');
    await fixture.whenStable();
    expect(el.querySelector('.form-pending')!.textContent).toContain('Faltam 2 campos');

    await digitar('input[formcontrolname=perfil]', '2/4');
    const select = el.querySelector('select') as HTMLSelectElement;
    select.value = 'Refletora';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    await salvar();
    expect(host.salvos).toBe(1);
    expect(el.querySelector('.form-pending')).toBeNull();
  });
});

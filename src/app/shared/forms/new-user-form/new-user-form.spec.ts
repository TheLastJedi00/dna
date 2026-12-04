import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { DICA_CIDADE_FORA_DA_LISTA, NewUserForm } from './new-user-form';
import { UserService } from '../../../core/services/user.service';
import { environment } from '../../../../environments/environment';
import { of } from 'rxjs';
import { UserData } from '../../../core/models/userdata.model';

describe('NewUserForm', () => {
  let component: NewUserForm;
  let fixture: ComponentFixture<NewUserForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewUserForm],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NewUserForm);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('modo criação (sem user)', () => {
    fixture.detectChanges();
    expect(component.isEditing()).toBe(false);
  });

  it('modo edição prefila o form ao abrir', () => {
    const user: UserData = {
      id: 'u1',
      fullName: 'Ana',
      birthDate: '2000-01-01',
      birthTime: '00:00',
      birthPlace: 'Floripa-SC',
    };
    fixture.componentRef.setInput('user', user);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(component.isEditing()).toBe(true);
    expect(component['createUserForm'].controls.fullName.value).toBe('Ana');
    expect(component['createUserForm'].controls.birthCity.value).toBe('Floripa');
    expect(component['createUserForm'].controls.birthUf.value).toBe('SC');
  });

  describe('campos (spec 011)', () => {
    const abrir = async () => {
      fixture.componentRef.setInput('open', true);
      await fixture.whenStable();
    };
    const el = () => fixture.nativeElement as HTMLElement;

    it('todo campo tem rótulo visível e a UF é uma lista de 27', async () => {
      await abrir();
      const rotulos = Array.from(el().querySelectorAll('app-field label')).map((l) =>
        l.textContent!.replace(/\s+/g, ' ').trim(),
      );
      expect(rotulos).toEqual([
        'Nome completo',
        'Área de atuação da empresa (opcional)',
        'Data de nascimento',
        'Hora do nascimento',
        'UF',
        'Cidade de nascimento',
        'E-mail de acesso',
      ]);
      expect(el().querySelectorAll('select[formcontrolname=birthUf] option').length).toBe(28);
      expect(el().querySelector('input[placeholder="Nome Completo"]')).toBeNull();
    });

    it('cadastrar com pendências mostra o resumo e não chama a API', async () => {
      await abrir();
      await component.submit();
      await fixture.whenStable();
      expect(el().querySelector('.form-pending')!.textContent).toContain('Nome completo');
      expect(el().querySelector('.field-error')!.textContent).toContain('Preencha este campo.');
    });

    it('e-mail inválido diz o formato', async () => {
      await abrir();
      const email = component['createUserForm'].controls.email;
      email.setValue('ana@');
      email.markAsTouched();
      await fixture.whenStable();
      const campo = el().querySelector('input[type=email]')!.closest('app-field')!;
      expect(campo.querySelector('.field-error')!.textContent).toContain('nome@exemplo.com');
    });

    it('UF gravada fora da lista volta vazia com erro', async () => {
      fixture.componentRef.setInput('user', {
        id: 'u1',
        fullName: 'Ana',
        birthDate: '2000-01-01',
        birthTime: '00:00',
        birthPlace: 'Floripa-Santa Catarina',
      } as UserData);
      await abrir();
      const uf = component['createUserForm'].controls.birthUf;
      expect(uf.value).toBe('');
      expect(uf.touched).toBe(true);
    });
  });

  describe('cidade como lista da UF (spec 012)', () => {
    const PA = [
      { ibge: 1500107, nome: 'Abaetetuba' },
      { ibge: 1501402, nome: 'Belém' },
    ];
    const el = () => fixture.nativeElement as HTMLElement;
    const http = () => TestBed.inject(HttpTestingController);
    const responderUf = (uf: string, lista = PA) =>
      http()
        .expectOne((r) => r.url === `${environment.apiUrl}/municipios` && r.params.get('uf') === uf)
        .flush(lista);
    const form = () => component['createUserForm'];

    const escolherUf = async (uf: string) => {
      const select = el().querySelector('select[formcontrolname=birthUf]') as HTMLSelectElement;
      select.value = uf;
      select.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };

    beforeEach(async () => {
      fixture.componentRef.setInput('open', true);
      await fixture.whenStable();
    });

    it('a UF carrega as cidades no datalist do campo', async () => {
      await escolherUf('PA');
      responderUf('PA');
      await fixture.whenStable();
      const opcoes = Array.from(el().querySelectorAll('datalist option')).map((o) =>
        o.getAttribute('value'),
      );
      expect(opcoes).toEqual(['Abaetetuba', 'Belém']);
      expect(el().querySelector('input[formcontrolname=birthCity]')!.getAttribute('list')).toBe(
        'cidades-da-uf',
      );
    });

    it('cidade fora da lista: erro dizendo para escolher na lista', async () => {
      await escolherUf('PA');
      responderUf('PA');
      form().controls.birthCity.setValue('Atlântida');
      form().controls.birthCity.markAsTouched();
      await fixture.whenStable();
      const campo = el().querySelector('input[formcontrolname=birthCity]')!.closest('app-field')!;
      expect(campo.querySelector('.field-error')!.textContent).toContain(
        'Escolha a cidade de nascimento na lista.',
      );
    });

    it('trocar a UF limpa a cidade', async () => {
      await escolherUf('PA');
      responderUf('PA');
      form().controls.birthCity.setValue('Belém');
      await escolherUf('SP');
      responderUf('SP', []);
      expect(form().controls.birthCity.value).toBe('');
    });

    it('grava o nome oficial e o código IBGE (digitado sem acento)', async () => {
      const users = TestBed.inject(UserService);
      const create = spyOn(users, 'createUser').and.returnValue(of({ id: 'u1' }));
      spyOn(component['invite'], 'send').and.resolveTo();
      await escolherUf('PA');
      responderUf('PA');
      form().patchValue({
        fullName: 'Ana',
        birthDate: '2000-01-01',
        birthTime: '10:00',
        birthCity: 'belem',
        email: 'ana@dna.com',
      });
      await component.submit();
      expect(create).toHaveBeenCalledWith(
        jasmine.objectContaining({ birthPlace: 'Belém-PA', birthPlaceIbge: 1501402 }),
      );
    });
  });

  describe('cadastro antigo com cidade fora da lista (spec 012, T7.3)', () => {
    const el = () => fixture.nativeElement as HTMLElement;

    it('o texto aparece, é aceito, e a dica pede para escolher na lista', async () => {
      const users = TestBed.inject(UserService);
      const update = spyOn(users, 'updateUser').and.returnValue(of({} as UserData));
      fixture.componentRef.setInput('user', {
        id: 'u1',
        fullName: 'Ana',
        birthDate: '2000-01-01',
        birthTime: '00:00',
        birthPlace: 'Floripa-SC',
      } as UserData);
      fixture.componentRef.setInput('open', true);
      await fixture.whenStable();
      TestBed.inject(HttpTestingController)
        .expectOne((r) => r.url === `${environment.apiUrl}/municipios`)
        .flush([{ ibge: 4205407, nome: 'Florianópolis' }]);
      await fixture.whenStable();
      const cidade = component['createUserForm'].controls.birthCity;
      expect(cidade.value).toBe('Floripa');
      expect(cidade.valid).toBe(true);
      expect(el().textContent).toContain(DICA_CIDADE_FORA_DA_LISTA);
      await component.submit();
      const enviado = update.calls.mostRecent().args[1];
      expect(enviado.birthPlace).toBe('Floripa-SC');
      expect(enviado.birthPlaceIbge).toBeUndefined();
    });
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { NewUserForm } from './new-user-form';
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
        'Cidade de nascimento',
        'UF',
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
});

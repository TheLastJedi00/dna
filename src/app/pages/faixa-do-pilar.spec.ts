import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { of, throwError } from 'rxjs';

import { faixaDoPilar } from './faixa-do-pilar';
import { LoginService } from '../core/services/login.service';
import { UserService } from '../core/services/user.service';
import { ListsCardGrid } from '../shared/grid/lists-card-grid/lists-card-grid';

describe('faixaDoPilar (spec 011)', () => {
  const montar = (roles: string[], findMe: () => unknown) => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: LoginService, useValue: { roles: signal(roles) } },
        { provide: UserService, useValue: { findMe } },
      ],
    });
    return TestBed.runInInjectionContext(() => faixaDoPilar(() => 'u1'));
  };

  it('gestão volta para a ficha do usuário e vê o nome', async () => {
    const faixa = montar(['ADMIN'], () => of({ fullName: ' Ana Souza ' }));
    TestBed.tick();
    await Promise.resolve();
    expect(faixa.voltarPara()).toBe('/user-supply/u1');
    expect(faixa.voltarTexto()).toBe('Ficha do usuário');
    expect(faixa.nome()).toBe('Ana Souza');
  });

  it('o próprio usuário volta para o Início; falha na leitura só esconde o nome', async () => {
    const faixa = montar(['USER'], () => throwError(() => new Error('x')));
    TestBed.tick();
    await Promise.resolve();
    await Promise.resolve();
    expect(faixa.voltarPara()).toBe('/dashboard');
    expect(faixa.nome()).toBeNull();
  });

  it('tópicos viram linhas de um painel', async () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(ListsCardGrid);
    fixture.componentRef.setInput('topics', [
      { title: 'Forças', items: ['Foco', 'Constância'] },
      { title: 'Cuidados', items: ['Pressa'] },
    ]);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('.map app-topic-list-card').length).toBe(2);
    expect(el.querySelector('h3')!.textContent).toContain('Forças');
    expect(el.querySelectorAll('li').length).toBe(3);
  });
});

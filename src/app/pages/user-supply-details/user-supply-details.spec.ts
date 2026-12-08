import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { MENSAGEM_ESCOLHER_CIDADE, UserSupplyDetails } from './user-supply-details';
import { UserService } from '../../core/services/user.service';
import { PilarRevisaoService } from '../../core/services/pilar-revisao.service';
import { SupplyService } from '../../core/services/supply.service';
import { LoginService } from '../../core/services/login.service';
import { UserData } from '../../core/models/userdata.model';
import { FakeLoginService } from '../../testing/fake-login-service';
import { DnaStatusService } from '../../core/services/dna-status.service';

describe('UserSupplyDetails', () => {
  let fixture: ComponentFixture<UserSupplyDetails>;
  let revisao: { doUsuario: jasmine.Spy; preencher: jasmine.Spy; confirmar: jasmine.Spy };
  let pilares: Record<string, object | null>;
  let supply: { isSupplyForThisUser: jasmine.Spy; createFullPillar: jasmine.Spy };
  let dnaStatus: { getStatusByUserId: jasmine.Spy };

  const user: UserData = {
    id: 'u1',
    fullName: 'Ana Souza',
    birthDate: '1990-05-10',
    birthTime: '08:00',
    birthPlace: 'Florianópolis-SC',
    pronoun: 'feminino',
  };

  beforeEach(async () => {
    const login = new FakeLoginService();
    login.loginAs('m1', 'gestao@dna.com', ['ADMIN'], true);
    pilares = { 'human-design': { id: 'hd' }, numerology: { id: 'num' }, astrology: null };
    revisao = {
      doUsuario: jasmine.createSpy().and.callFake((p: string) => of(pilares[p])),
      preencher: jasmine.createSpy().and.returnValue(of(undefined)),
      confirmar: jasmine.createSpy(),
    };
    supply = {
      isSupplyForThisUser: jasmine
        .createSpy()
        .and.callFake((_id: string, pilar: string) => of(pilar === 'human-design')),
      createFullPillar: jasmine.createSpy().and.returnValue(of(null)),
    };
    dnaStatus = {
      getStatusByUserId: jasmine
        .createSpy()
        .and.returnValue(of({ human_design: false, numerology: false, astrology: false })),
    };
    await TestBed.configureTestingModule({
      imports: [UserSupplyDetails],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UserService, useValue: { findUserById: () => of(user) } },
        { provide: PilarRevisaoService, useValue: revisao },
        { provide: SupplyService, useValue: supply },
        { provide: LoginService, useValue: login },
        { provide: DnaStatusService, useValue: dnaStatus },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserSupplyDetails);
    fixture.componentRef.setInput('userId', 'u1');
  });

  const render = async () => {
    await fixture.whenStable();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  it('faixa com o nome e o local de nascimento', async () => {
    const el = await render();
    expect(el.querySelector('app-welcome-band')!.textContent).toContain('Ana Souza');
    expect(el.textContent).toContain('Florianópolis, SC');
  });

  it('cada pilar mostra a situação (spec 011)', async () => {
    const el = await render();
    const linhas = Array.from(el.querySelectorAll('app-map-row')).map((r) =>
      r.textContent!.replace(/\s+/g, ' ').trim(),
    );
    expect(linhas[0]).toContain('Análise gerada');
    expect(linhas[1]).toContain('Dados salvos');
    expect(linhas[2]).toContain('Não preenchido');
  });

  it('usuário sem pilares: os três como não preenchidos', async () => {
    pilares = { 'human-design': null, numerology: null, astrology: null };
    const el = await render();
    expect(el.querySelectorAll('.status-badge').length).toBe(3);
    expect(supply.isSupplyForThisUser).not.toHaveBeenCalled();
  });

  describe('preenchimento automático (spec 012)', () => {
    const botoes = (el: HTMLElement) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('.pilar-preencher'));

    it('"A revisar" antes de "Dados salvos", sem consultar a análise', async () => {
      pilares['human-design'] = { id: 'hd', revisao: 'a_revisar' };
      const el = await render();
      const selo = el.querySelectorAll('app-map-row')[0].querySelector('.status-badge')!;
      expect(selo.textContent).toContain('A revisar');
      expect(selo.classList).toContain('is-review');
      expect(supply.isSupplyForThisUser).not.toHaveBeenCalledWith('u1', 'human-design');
    });

    it('só o pilar não preenchido tem "Preencher automaticamente"', async () => {
      const el = await render();
      expect(botoes(el).map((b) => b.textContent!.trim())).toEqual(['Preencher automaticamente']);
    });

    it('preencher chama a API e recarrega a situação', async () => {
      const el = await render();
      pilares['astrology'] = { id: 'as', revisao: 'a_revisar' };
      botoes(el)[0].click();
      await render();
      expect(revisao.preencher).toHaveBeenCalledWith('astrology', 'u1');
      expect(el.querySelectorAll('app-map-row')[2].textContent).toContain('A revisar');
    });

    it('o formulário do pilar só carrega ao abrir: vê o pilar recém-preenchido', async () => {
      await render();
      // Antes de abrir nenhum pilar, nenhum formulário consulta a situação.
      expect(dnaStatus.getStatusByUserId).not.toHaveBeenCalled();
      pilares['astrology'] = { id: 'as', revisao: 'a_revisar' };
      await fixture.componentInstance.preencher('astrology');
      fixture.componentInstance.openModal.set('astrology');
      await render();
      expect(dnaStatus.getStatusByUserId).toHaveBeenCalledTimes(1);
      fixture.componentInstance.fechar();
      await render();
      fixture.componentInstance.openModal.set('astrology');
      await render();
      // Cada abertura lê de novo (o pilar pode ter mudado entre uma e outra).
      expect(dnaStatus.getStatusByUserId).toHaveBeenCalledTimes(2);
    });

    it('cidade fora da lista (422): abre o cadastro com a mensagem', async () => {
      revisao.preencher.and.returnValue(throwError(() => new HttpErrorResponse({ status: 422 })));
      const el = await render();
      botoes(el)[0].click();
      await render();
      expect(el.querySelector('[role=alert]')!.textContent).toContain(MENSAGEM_ESCOLHER_CIDADE);
      expect(el.querySelector('app-new-user-form form')).not.toBeNull();
    });

    it('dados de nascimento alterados depois da revisão: aviso no pilar', async () => {
      pilares['numerology'] = { id: 'num', revisao: 'revisado', nascimentoAlterado: true };
      const el = await render();
      expect(el.querySelectorAll('.pilar')[1].textContent).toContain(
        'Os dados de nascimento mudaram',
      );
      expect(el.querySelectorAll('.pilar')[0].textContent).not.toContain(
        'Os dados de nascimento mudaram',
      );
    });
  });

  describe('análise na gestão (spec 013)', () => {
    const links = (el: HTMLElement) =>
      [...el.querySelectorAll<HTMLButtonElement>('.pilar-analise')].map((b) =>
        b.getAttribute('aria-label'),
      );

    it('"Ver e editar análise" só no pilar com a análise gerada', async () => {
      const el = await render();
      expect(links(el)).toEqual(['Ver e editar análise de Desenho Humano']);
    });

    it('o link abre user-supply/:userId/analise/:pilar', async () => {
      const el = await render();
      const router = TestBed.inject(Router);
      spyOn(router, 'navigate').and.resolveTo(true);
      el.querySelector<HTMLButtonElement>('.pilar-analise')!.click();
      expect(router.navigate).toHaveBeenCalledWith([
        '/user-supply',
        'u1',
        'analise',
        'human-design',
      ]);
    });

    it('situação ilegível (403 da Analista): links dos 3 pilares e do Plano Perfeito', async () => {
      revisao.doUsuario.and.returnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
      const el = await render();
      expect(links(el)).toEqual([
        'Ver e editar análise de Desenho Humano',
        'Ver e editar análise de Numerologia',
        'Ver e editar análise de Astrologia',
        'Ver e editar análise do Plano Perfeito',
      ]);
    });
  });
});

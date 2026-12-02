import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { UserSupplyDetails } from './user-supply-details';
import { UserService } from '../../core/services/user.service';
import { DnaStatusService } from '../../core/services/dna-status.service';
import { SupplyService } from '../../core/services/supply.service';
import { LoginService } from '../../core/services/login.service';
import { UserData } from '../../core/models/userdata.model';
import { FakeLoginService } from '../../testing/fake-login-service';

describe('UserSupplyDetails', () => {
  let fixture: ComponentFixture<UserSupplyDetails>;
  let status: { getStatusByUserId: jasmine.Spy };
  let supply: { isSupplyForThisUser: jasmine.Spy; createFullPillar: jasmine.Spy };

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
    status = {
      getStatusByUserId: jasmine
        .createSpy()
        .and.returnValue(of({ human_design: true, numerology: true, astrology: false })),
    };
    supply = {
      isSupplyForThisUser: jasmine
        .createSpy()
        .and.callFake((_id: string, pilar: string) => of(pilar === 'human-design')),
      createFullPillar: jasmine.createSpy().and.returnValue(of(null)),
    };
    await TestBed.configureTestingModule({
      imports: [UserSupplyDetails],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UserService, useValue: { findUserById: () => of(user) } },
        { provide: DnaStatusService, useValue: status },
        { provide: SupplyService, useValue: supply },
        { provide: LoginService, useValue: login },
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

  it('usuário sem status (404): os três como não preenchidos', async () => {
    status.getStatusByUserId.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    const el = await render();
    expect(el.querySelectorAll('.status-badge').length).toBe(3);
    expect(supply.isSupplyForThisUser).not.toHaveBeenCalled();
  });
});

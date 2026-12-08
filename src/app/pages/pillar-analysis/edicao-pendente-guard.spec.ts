import { DOCUMENT, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { edicaoPendenteGuard, MENSAGEM_EDICAO_PENDENTE } from './edicao-pendente-guard';

describe('edicaoPendenteGuard (spec 013)', () => {
  const confirmar = jasmine.createSpy('confirm');

  beforeEach(() => {
    confirmar.calls.reset();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: DOCUMENT, useValue: { defaultView: { confirm: confirmar } } },
      ],
    });
  });

  const rodar = (aberta: boolean) =>
    TestBed.runInInjectionContext(() =>
      edicaoPendenteGuard(
        { temEdicaoAberta: () => aberta },
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

  it('sem edição aberta, sai sem perguntar', () => {
    expect(rodar(false)).toBeTrue();
    expect(confirmar).not.toHaveBeenCalled();
  });

  it('com edição aberta, segue a resposta da confirmação', () => {
    confirmar.and.returnValue(false);
    expect(rodar(true)).toBeFalse();
    expect(confirmar).toHaveBeenCalledWith(MENSAGEM_EDICAO_PENDENTE);
    confirmar.and.returnValue(true);
    expect(rodar(true)).toBeTrue();
  });
});

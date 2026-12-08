import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { pilarAnaliseGuard } from './pilar-analise-guard';

describe('pilarAnaliseGuard (spec 013)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
  });

  const rodar = (pilar: string) =>
    TestBed.runInInjectionContext(() =>
      pilarAnaliseGuard(
        { paramMap: convertToParamMap({ userId: 'u1', pilar }) } as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

  it('deixa passar os 4 pilares da análise', () => {
    for (const p of ['human-design', 'numerology', 'astrology', 'perfect-plain']) {
      expect(rodar(p)).toBeTrue();
    }
  });

  it('pilar desconhecido volta para a ficha do usuário', () => {
    const res = rodar('tarot') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(res)).toBe('/user-supply/u1');
  });
});

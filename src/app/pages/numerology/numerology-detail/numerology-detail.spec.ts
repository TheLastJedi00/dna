import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { SupplyService } from '../../../core/services/supply.service';
import { NumerologyDetail } from './numerology-detail';

/** Spec 013: título e agrupamento vêm do catálogo único. */
function montar(module: string) {
  const supply = jasmine.createSpyObj<SupplyService>('SupplyService', ['getNumerologyModule']);
  supply.getNumerologyModule.and.callFake((_u, m) =>
    of({
      id: m,
      pillar: 'numerology',
      module: m,
      userId: 'u1',
      topics: [{ title: m, items: ['x'] }],
    }),
  );
  TestBed.configureTestingModule({
    imports: [NumerologyDetail],
    providers: [
      provideZonelessChangeDetection(),
      { provide: SupplyService, useValue: supply },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap({ module }),
            parent: { paramMap: convertToParamMap({ userId: 'u1' }) },
          },
        },
      },
    ],
  });
  const component = TestBed.createComponent(NumerologyDetail).componentInstance;
  return { component, supply };
}

describe('NumerologyDetail', () => {
  it('seção agrupada busca os 3 ciclos de vida', async () => {
    const { component, supply } = montar('ciclos-de-vida');
    await component.ngOnInit();
    expect(component.moduleTitle()).toBe('Ciclos de Vida');
    expect(supply.getNumerologyModule.calls.allArgs().map((a) => a[1])).toEqual([
      'ciclos-de-vida-1-formativo',
      'ciclos-de-vida-2-produtivo',
      'ciclos-de-vida-3-colheita',
    ]);
    expect(component.topics()?.length).toBe(3);
  });

  it('módulo desconhecido vira vazio, sem requisição', async () => {
    const { component, supply } = montar('tarot');
    await component.ngOnInit();
    expect(component.topics()).toEqual([]);
    expect(component.emptyMessage()).toBe('Módulo não encontrado.');
    expect(supply.getNumerologyModule).not.toHaveBeenCalled();
  });
});

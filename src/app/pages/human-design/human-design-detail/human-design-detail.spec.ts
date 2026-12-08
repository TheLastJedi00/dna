import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { SupplyService } from '../../../core/services/supply.service';
import { HumanDesignDetail } from './human-design-detail';

/** Spec 013: título e módulo do catálogo; os textos fixos continuam na página. */
function montar(module: string) {
  const supply = jasmine.createSpyObj<SupplyService>('SupplyService', ['getHumanDesignModule']);
  supply.getHumanDesignModule.and.callFake((_u, m) =>
    of({
      id: m,
      pillar: 'human-design',
      module: m,
      userId: 'u1',
      topics: [{ title: m, items: ['x'] }],
    }),
  );
  TestBed.configureTestingModule({
    imports: [HumanDesignDetail],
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
  const component = TestBed.createComponent(HumanDesignDetail).componentInstance;
  return { component, supply };
}

describe('HumanDesignDetail', () => {
  it('perfil: título do catálogo e o módulo do supply', async () => {
    const { component, supply } = montar('perfil');
    await component.ngOnInit();
    expect(component.moduleTitle()).toBe('Perfil');
    expect(component.config()?.accordions?.length).toBeGreaterThan(0);
    expect(supply.getHumanDesignModule).toHaveBeenCalledWith('u1', 'perfil');
  });

  it('canais (só a gestão vê) não abre página para a usuária', async () => {
    const { component, supply } = montar('canais');
    await component.ngOnInit();
    expect(component.topics()).toEqual([]);
    expect(supply.getHumanDesignModule).not.toHaveBeenCalled();
  });
});

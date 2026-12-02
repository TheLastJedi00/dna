import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';

import { NumerologyForm } from './numerology-form';
import { NumerologyService } from '../../../core/services/numerology.service';
import { DnaStatusService } from '../../../core/services/dna-status.service';
import { SupplyService } from '../../../core/services/supply.service';
import { NumerologyData } from '../../../core/models/numdata.model';

describe('NumerologyForm', () => {
  let component: NumerologyForm;
  let fixture: ComponentFixture<NumerologyForm>;
  let numService: jasmine.SpyObj<NumerologyService>;

  const form = () => component['numForm'];

  beforeEach(async () => {
    numService = jasmine.createSpyObj('NumerologyService', [
      'createNumerologyByUser',
      'getByUserId',
      'updateNumerology',
    ]);
    numService.createNumerologyByUser.and.returnValue(of({} as NumerologyData));
    numService.getByUserId.and.returnValue(of({} as NumerologyData));

    await TestBed.configureTestingModule({
      imports: [NumerologyForm],
      providers: [
        provideZonelessChangeDetection(),
        { provide: NumerologyService, useValue: numService },
        { provide: DnaStatusService, useValue: { getStatusByUserId: () => of(null) } },
        {
          provide: SupplyService,
          useValue: { isSupplyForThisUser: () => of(false), createFullPillar: () => of(null) },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ userId: 'm1' }) } },
        },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NumerologyForm);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('perfil e períodos (spec 011)', () => {
    it('perfil aceita de 1 a 33', () => {
      const missao = form().controls.perfil.controls.missao;
      missao.setValue(34);
      expect(missao.hasError('inteiroEntre')).toBe(true);
      missao.setValue(33);
      expect(missao.valid).toBe(true);
    });

    it('desafios vão de 0 a 8; ciclos de 1 a 33', () => {
      const desafio = form().controls.desafios.at(0).controls.numero;
      desafio.setValue(0);
      expect(desafio.valid).toBe(true);
      desafio.setValue(9);
      expect(desafio.valid).toBe(false);
      const ciclo = form().controls.ciclos_de_vida.at(0).controls.numero;
      ciclo.setValue(0);
      expect(ciclo.valid).toBe(false);
    });

    it('"em diante" só no último período de cada grupo', () => {
      const ciclos = form().controls.ciclos_de_vida;
      ciclos.at(0).controls.inicio.setValue(2000);
      ciclos.at(0).controls.fim.setValue('em diante');
      expect(ciclos.at(0).controls.fim.hasError('fimDoPeriodo')).toBe(true);
      ciclos.at(2).controls.inicio.setValue(2060);
      ciclos.at(2).controls.fim.setValue('em diante');
      expect(ciclos.at(2).controls.fim.valid).toBe(true);
      expect(form().controls.momentos_decisivos.at(3).controls.fim.validator).toBeTruthy();
    });

    it('o fim é revalidado quando o início muda', () => {
      const linha = form().controls.desafios.at(1);
      linha.controls.inicio.setValue(2033);
      linha.controls.fim.setValue(2060);
      expect(linha.controls.fim.valid).toBe(true);
      linha.controls.inicio.setValue(2070);
      expect(linha.controls.fim.hasError('fimDoPeriodo')).toBe(true);
    });

    it('a caixa "em diante" troca o ano pelo texto e volta', async () => {
      await fixture.whenStable();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const caixas = el.querySelectorAll<HTMLInputElement>('.em-diante input');
      // Uma caixa por grupo: só no último período.
      expect(caixas.length).toBe(3);
      caixas[0].click();
      await fixture.whenStable();
      expect(form().controls.ciclos_de_vida.at(2).controls.fim.value).toBe('em diante');
      caixas[0].click();
      expect(form().controls.ciclos_de_vida.at(2).controls.fim.value).toBeNull();
    });

    it('na reedição, valor fora da regra aparece com erro', () => {
      component.numerologyData.set({
        perfil: { motivacao: 1, impressao: 40 },
        ciclos_de_vida: [{ inicio: 0, fim: 28, numero: 2 }],
      } as unknown as NumerologyData);
      component.startEdit();
      const perfil = form().controls.perfil.controls;
      expect(perfil.impressao.touched).toBe(true);
      expect(perfil.motivacao.touched).toBe(false);
      expect(form().controls.ciclos_de_vida.at(0).controls.inicio.touched).toBe(true);
    });

    it('salvar com pendências não envia nada', async () => {
      await component.salvar();
      expect(numService.createNumerologyByUser).not.toHaveBeenCalled();
    });
  });
});

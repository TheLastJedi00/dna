import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';

import { NumerologyForm } from './numerology-form';
import { NumerologyService } from '../../../core/services/numerology.service';
import { DnaStatusService } from '../../../core/services/dna-status.service';
import { SupplyService } from '../../../core/services/supply.service';
import { PilarRevisaoService } from '../../../core/services/pilar-revisao.service';
import { NumerologyData } from '../../../core/models/numdata.model';

describe('NumerologyForm', () => {
  const revisao = jasmine.createSpyObj('PilarRevisaoService', ['confirmar']);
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
        { provide: PilarRevisaoService, useValue: revisao },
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

  it('"Ver Análise do DNA" abre a análise do pilar na gestão (spec 013)', () => {
    component.userId.set('m1');
    component.verAnalise();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith([
      '/user-supply',
      'm1',
      'analise',
      'numerology',
    ]);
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

  describe('ano pessoal (spec 011, decisão 10)', () => {
    const ano = () => form().controls.ano_pessoal.controls;

    it('sugere De e Até pelo aniversário', async () => {
      const hoje = new Date();
      const nascimento = `1990-01-01`;
      fixture.componentRef.setInput('nascimento', nascimento);
      await fixture.whenStable();
      const y = hoje.getFullYear();
      expect(ano().atual.getRawValue()).toEqual(
        jasmine.objectContaining({ de: `${y}-01-01`, ate: `${y}-12-31` }),
      );
      expect(ano().proximo.getRawValue()).toEqual(
        jasmine.objectContaining({ de: `${y + 1}-01-01`, ate: `${y + 1}-12-31` }),
      );
    });

    it('não sobrescreve o que já foi preenchido', async () => {
      ano().atual.patchValue({ de: '2025-08-13', ate: '2026-08-12' });
      fixture.componentRef.setInput('nascimento', '1990-01-01');
      await fixture.whenStable();
      expect(ano().atual.controls.de.value).toBe('2025-08-13');
    });

    it('"Até" depois do "De" e antes de 1 ano', () => {
      ano().atual.patchValue({ de: '2026-08-12', ate: '2027-08-12' });
      expect(ano().atual.controls.ate.hasError('periodoAnoPessoal')).toBe(true);
      ano().atual.controls.de.setValue('2026-08-13');
      expect(ano().atual.controls.ate.valid).toBe(true);
    });

    it('grava "de dd/mm/aaaa até dd/mm/aaaa"', async () => {
      ano().atual.patchValue({ numero: 2, de: '2025-08-13', ate: '2026-08-12' });
      ano().proximo.patchValue({ numero: 3, de: '2026-08-13', ate: '2027-08-12' });
      await component.saveNumerologyData();
      const enviado = numService.createNumerologyByUser.calls.mostRecent().args[0];
      expect(enviado.ano_pessoal).toEqual({
        atual: { numero: 2, validade: 'de 13/08/2025 até 12/08/2026' },
        proximo: { numero: 3, validade: 'de 13/08/2026 até 12/08/2027' },
      });
    });

    it('na reedição lê o período de volta; texto antigo fica vazio com erro', () => {
      component.numerologyData.set({
        ano_pessoal: {
          atual: { numero: 2, validade: 'de 13/08/2025 até 12/08/2026' },
          proximo: { numero: 3, validade: 'até 12/08/27' },
        },
      } as unknown as NumerologyData);
      component.startEdit();
      expect(ano().atual.getRawValue()).toEqual({ numero: 2, de: '2025-08-13', ate: '2026-08-12' });
      expect(ano().proximo.controls.de.value).toBe('');
      expect(ano().proximo.controls.de.touched).toBe(true);
    });
  });

  describe('extras', () => {
    it('respostas subconscientes de 2 a 9', () => {
      const respostas = form().controls.respostas_subconscientes;
      respostas.setValue(1);
      expect(respostas.hasError('inteiroEntre')).toBe(true);
      respostas.setValue(9);
      expect(respostas.valid).toBe(true);
    });

    it('listas de 1 a 99, inclusive itens adicionados e os da reedição', () => {
      component.addNumeroFavoravel();
      const novo = form().controls.numeros_favoraveis.at(1);
      novo.setValue(100);
      expect(novo.hasError('inteiroEntre')).toBe(true);

      component.numerologyData.set({
        extras: { tendencias_ocultas: [1, 120], numeros_favoraveis: [27] },
      } as unknown as NumerologyData);
      component.startEdit();
      const tendencias = form().controls.tendencias_ocultas;
      expect(tendencias.length).toBe(2);
      expect(tendencias.at(1).hasError('inteiroEntre')).toBe(true);
      expect(tendencias.at(1).touched).toBe(true);
      expect(form().controls.numeros_favoraveis.at(0).valid).toBe(true);
    });
  });

  it('o bloco de leitura mostra as seções do formulário', async () => {
    const status = TestBed.inject(DnaStatusService) as unknown as {
      getStatusByUserId: () => unknown;
    };
    status.getStatusByUserId = () => of({ numerology: true });
    numService.getByUserId.and.returnValue(
      of({
        perfil: { motivacao: 1 },
        ciclos_de_vida: [{ inicio: 2060, fim: 'em diante', numero: 8 }],
        ano_pessoal: { atual: { numero: 2, validade: 'de 13/08/2025 até 12/08/2026' } },
        extras: { tendencias_ocultas: [1, 2] },
      } as unknown as NumerologyData),
    );
    await fixture.whenStable();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const titulos = Array.from(el.querySelectorAll('.data-section h3')).map((h) =>
      h.textContent!.trim(),
    );
    expect(titulos).toEqual([
      'Perfil',
      'Ciclos de vida',
      'Desafios',
      'Momentos decisivos',
      'Ano pessoal',
      'Extras',
    ]);
    expect(el.textContent).toContain('2060 em diante, número 8');
    expect(el.textContent).toContain('de 13/08/2025 até 12/08/2026');
    expect(el.textContent).toContain('1, 2');
  });
});

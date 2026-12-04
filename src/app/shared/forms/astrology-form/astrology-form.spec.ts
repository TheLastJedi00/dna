import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';

import { AstrologyForm } from './astrology-form';
import { AstrologyService } from '../../../core/services/astrology.service';
import { DnaStatusService } from '../../../core/services/dna-status.service';
import { SupplyService } from '../../../core/services/supply.service';
import { PilarRevisaoService } from '../../../core/services/pilar-revisao.service';
import { LeituraAstrologica } from '../../../core/models/astrology.model';

describe('AstrologyForm', () => {
  const revisao = jasmine.createSpyObj('PilarRevisaoService', ['confirmar']);
  let dnaStatus: { getStatusByUserId: jasmine.Spy };
  let component: AstrologyForm;
  let fixture: ComponentFixture<AstrologyForm>;
  let astroService: jasmine.SpyObj<AstrologyService>;

  const form = () => component['astroForm'];
  const pontos = () => form().controls.pontos.controls;

  beforeEach(async () => {
    dnaStatus = { getStatusByUserId: jasmine.createSpy().and.returnValue(of(null)) };
    astroService = jasmine.createSpyObj('AstrologyService', [
      'createAstrologyByUser',
      'getByUserId',
      'updateAstrology',
    ]);
    astroService.createAstrologyByUser.and.returnValue(of({} as LeituraAstrologica));
    astroService.getByUserId.and.returnValue(of({} as LeituraAstrologica));

    await TestBed.configureTestingModule({
      imports: [AstrologyForm],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AstrologyService, useValue: astroService },
        { provide: DnaStatusService, useValue: dnaStatus },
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

    fixture = TestBed.createComponent(AstrologyForm);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('tríade e casas importantes (spec 011)', () => {
    it('casa de 1 a 12; planetas opcional', () => {
      const lua = pontos().lua.controls;
      lua.casa.setValue(13);
      expect(lua.casa.hasError('inteiroEntre')).toBe(true);
      lua.casa.setValue(12);
      expect(lua.casa.valid).toBe(true);
      expect(lua.planetas.valid).toBe(true);
    });

    it('as duas tabelas têm signo em lista nas seis linhas', async () => {
      await fixture.whenStable();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const selects = el.querySelectorAll('#astro-triade select, #astro-casas select');
      expect(selects.length).toBe(6);
      expect(selects[0].querySelectorAll('option').length).toBe(13);
    });

    it('envia planetas vazio como null e o resto no formato da API', async () => {
      pontos().sol.setValue({ signo: 'Leão', casa: 10, planetas: ' Vênus ' });
      pontos().dinheiro.setValue({ signo: 'Capricórnio', casa: 2, planetas: '' });
      await component.saveAstrologyData();
      const enviado = astroService.createAstrologyByUser.calls.mostRecent().args[0];
      expect(enviado.triadeAstrologica.sol).toEqual({
        signo: 'Leão',
        casaAstrologica: 10,
        planetas: 'Vênus',
      });
      expect(enviado.dinheiro.planetas).toBeNull();
    });

    it('na reedição, signo fora da lista volta vazio com erro', () => {
      component.astrologyData.set({
        triadeAstrologica: {
          sol: { signo: 'leao', casaAstrologica: 10, planetas: null },
          lua: { signo: 'Peixes', casaAstrologica: 13, planetas: null },
        },
      } as unknown as LeituraAstrologica);
      component.startEdit();
      expect(pontos().sol.controls.signo.value).toBe('');
      expect(pontos().sol.controls.signo.touched).toBe(true);
      expect(pontos().lua.controls.signo.value).toBe('Peixes');
      expect(pontos().lua.controls.casa.touched).toBe(true);
    });

    it('salvar com pendências não envia nada', async () => {
      await component.salvar();
      expect(astroService.createAstrologyByUser).not.toHaveBeenCalled();
    });
  });

  it('elementos: quantidade de pontos de 0 a 14 (tabela do astro.com)', () => {
    const agua = form().controls.elementos_agua;
    agua.setValue(0);
    expect(agua.valid).toBe(true);
    agua.setValue(14);
    expect(agua.valid).toBe(true);
    agua.setValue(15);
    expect(agua.hasError('inteiroEntre')).toBe(true);
    agua.setValue(1.5);
    expect(agua.hasError('inteiroEntre')).toBe(true);
  });

  it('o bloco de leitura mostra as seções do formulário', async () => {
    const status = TestBed.inject(DnaStatusService) as unknown as {
      getStatusByUserId: () => unknown;
    };
    status.getStatusByUserId = () => of({ astrology: true });
    astroService.getByUserId.and.returnValue(
      of({
        triadeAstrologica: { sol: { signo: 'Leão', casaAstrologica: 10, planetas: 'Vênus' } },
        dinheiro: { signo: 'Capricórnio', casaAstrologica: 2, planetas: null },
        elementos: { fogo: 2, terra: 5, ar: 1, agua: 5 },
      } as unknown as LeituraAstrologica),
    );
    await fixture.whenStable();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const titulos = Array.from(el.querySelectorAll('.data-section h3')).map((h) =>
      h.textContent!.trim(),
    );
    expect(titulos).toEqual(['Tríade', 'Casas importantes', 'Elementos']);
    expect(el.textContent).toContain('Leão, casa 10');
    expect(el.textContent).toContain('Planetas: Vênus');
    expect(el.textContent).toContain('5 planetas');
    expect(el.textContent).toContain('1 planeta');
    expect(el.textContent).not.toContain('1 planetas');
  });

  describe('pilar preenchido automaticamente (spec 012)', () => {
    const el = () => fixture.nativeElement as HTMLElement;
    const abrir = async (dados: Partial<LeituraAstrologica>) => {
      dnaStatus.getStatusByUserId.and.returnValue(
        of({ human_design: false, numerology: false, astrology: true }),
      );
      astroService.getByUserId.and.returnValue(of(dados as LeituraAstrologica));
      revisao.confirmar.and.returnValue(of(undefined));
      await fixture.whenStable();
      fixture.detectChanges();
      await fixture.whenStable();
    };

    it('"A revisar": faixa, "Confirmar sem alterar" e gerar análise desabilitado', async () => {
      await abrir({ id: 'as1', revisao: 'a_revisar' });
      expect(el().querySelector('app-pillar-review')!.textContent).toContain(
        'Preenchido automaticamente a partir do cadastro. Confira cada campo e salve.',
      );
      const gerar = Array.from(el().querySelectorAll('button')).find((b) =>
        b.textContent!.includes('Gerar Análise do DNA'),
      )!;
      expect(gerar.disabled).toBe(true);
      expect(el().textContent).toContain('Confirme os dados do pilar antes de gerar a análise');
    });

    it('"Confirmar sem alterar" chama a API com o id do pilar', async () => {
      await abrir({ id: 'as1', revisao: 'a_revisar' });
      const confirmar = Array.from(el().querySelectorAll('button')).find((b) =>
        b.textContent!.includes('Confirmar sem alterar'),
      )!;
      confirmar.click();
      await fixture.whenStable();
      expect(revisao.confirmar).toHaveBeenCalledWith('astrology', 'as1');
    });

    it('revisado: sem faixa e gerar análise habilitado', async () => {
      await abrir({ id: 'as1', revisao: 'revisado' });
      expect(el().querySelector('.pillar-review')).toBeNull();
      const gerar = Array.from(el().querySelectorAll('button')).find((b) =>
        b.textContent!.includes('Gerar Análise do DNA'),
      )!;
      expect(gerar.disabled).toBe(false);
    });
  });
});

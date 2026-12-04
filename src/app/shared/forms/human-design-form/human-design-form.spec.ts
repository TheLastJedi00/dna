import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';

import { HumanDesignForm } from './human-design-form';
import { HumanDesignService } from '../../../core/services/human-design.service';
import { DnaStatusService } from '../../../core/services/dna-status.service';
import { SupplyService } from '../../../core/services/supply.service';
import { PilarRevisaoService } from '../../../core/services/pilar-revisao.service';
import { HumanDesignData } from '../../../core/models/dhdata.model';

/**
 * Cobre a otimização da spec 006: o Tipo Áurico preenche aura, energia,
 * palavra-chave e estratégia; o Ângulo preenche o Grupo de Destino; e ambos
 * chegam ao payload enviado à API.
 */
describe('HumanDesignForm', () => {
  const revisao = jasmine.createSpyObj('PilarRevisaoService', ['confirmar']);
  let component: HumanDesignForm;
  let fixture: ComponentFixture<HumanDesignForm>;
  let hdService: jasmine.SpyObj<HumanDesignService>;

  const form = () => component['dhForm'];

  beforeEach(async () => {
    hdService = jasmine.createSpyObj('HumanDesignService', [
      'createHumanDesignByUser',
      'getByUserId',
    ]);
    hdService.createHumanDesignByUser.and.returnValue(of({} as HumanDesignData));
    hdService.getByUserId.and.returnValue(of({} as HumanDesignData));

    await TestBed.configureTestingModule({
      imports: [HumanDesignForm],
      providers: [
        provideZonelessChangeDetection(),
        { provide: HumanDesignService, useValue: hdService },
        {
          provide: DnaStatusService,
          useValue: { getStatusByUserId: () => of(null) },
        },
        { provide: PilarRevisaoService, useValue: revisao },
        {
          provide: SupplyService,
          useValue: {
            isSupplyForThisUser: () => of(false),
            createFullPillar: () => of(null),
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ userId: 'm1' }) },
          },
        },
        {
          provide: Router,
          useValue: jasmine.createSpyObj('Router', ['navigate']),
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HumanDesignForm);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const derivados = [
    {
      tipo: 'Geradora',
      aura: 'Aberta e Envolvente',
      energia: 'Gera Energia',
      palavra_chave: 'Construtora',
      estrategia: 'Responder à Vida',
      assinatura: 'Satisfação',
      nao_ser: 'Frustração',
    },
    {
      tipo: 'Geradora Manifestante',
      aura: 'Aberta e Envolvente',
      energia: 'Gera Energia',
      palavra_chave: 'Construtora',
      estrategia: 'Responder à Vida',
      assinatura: 'Satisfação',
      nao_ser: 'Frustração',
    },
    {
      tipo: 'Projetora',
      aura: 'Focalizada e Absorvente',
      energia: 'Não Energético',
      palavra_chave: 'Guia',
      estrategia: 'Aguardar os Convites',
      assinatura: 'Sucesso',
      nao_ser: 'Amargura',
    },
    {
      tipo: 'Manifestadora',
      aura: 'Fechada e Repelente',
      energia: 'Inicia Energia',
      palavra_chave: 'Guia',
      estrategia: 'Informar Antes de Agir',
      assinatura: 'Paz',
      nao_ser: 'Raiva',
    },
    {
      tipo: 'Refletora',
      aura: 'Que Tira Amostras',
      energia: 'Não Energético',
      palavra_chave: 'Discernidora',
      estrategia: 'Aguardar o Ciclo Lunar',
      assinatura: 'Surpresa',
      nao_ser: 'Decepção',
    },
  ];

  derivados.forEach(({ tipo, ...esperado }) => {
    it(`preenche os derivados de ${tipo} (inclui assinatura e não-ser)`, () => {
      form().controls.tipo_aurico.setValue(tipo);
      expect(form().getRawValue()).toEqual(jasmine.objectContaining(esperado));
    });
  });

  const grupos = [
    { angulo: 'Ângulo Direito', grupo: 'Pessoal' },
    { angulo: 'Ângulo Esquerdo', grupo: 'Transpessoal' },
    { angulo: 'Justa Posição', grupo: 'Justa Posição' },
  ];

  grupos.forEach(({ angulo, grupo }) => {
    it(`preenche o grupo de destino de ${angulo}`, () => {
      form().controls.angulo.setValue(angulo);
      expect(form().controls.grupo_de_destino.value).toBe(grupo);
    });
  });

  it('envia os campos derivados no payload', async () => {
    form().controls.tipo_aurico.setValue('Projetora');
    form().controls.angulo.setValue('Ângulo Esquerdo');
    form().controls.quarto_cruz.setValue('Quarto 2 - Civilização');

    await component.saveHumanDesignData();

    const enviado = hdService.createHumanDesignByUser.calls.mostRecent().args[0] as HumanDesignData;
    expect(enviado.encarnacao.grupo_de_destino).toBe('Transpessoal');
    expect(enviado.encarnacao.quarto_de_cruz).toBe('Quarto 2 - Civilização');
    expect(enviado.tipo_aurico).toBe('Projetora');
    expect(enviado.estrategia).toBe('Aguardar os Convites');
  });

  it('salvar com pendências não envia nada', async () => {
    await component.salvar();
    expect(hdService.createHumanDesignByUser).not.toHaveBeenCalled();
    expect(form().controls.tipo_aurico.touched).toBe(true);
  });

  it('na reedição os derivados vêm do tipo áurico, não do registro', () => {
    component.humanDesignData.set({
      tipo_aurico: 'Refletora',
      assinatura: 'Alegria',
      tema_do_nao_ser: '',
      encarnacao: { angulo: 'Ângulo Direito', grupo_de_destino: 'X' },
    } as unknown as HumanDesignData);
    component.startEdit();
    expect(form().controls.assinatura.value).toBe('Surpresa');
    expect(form().controls.nao_ser.value).toBe('Decepção');
    expect(form().controls.grupo_de_destino.value).toBe('Pessoal');
  });

  it('valor gravado fora da lista aparece vazio e com erro', () => {
    component.humanDesignData.set({
      tipo_aurico: 'Projetora',
      autoridade: 'Plexo Solar',
      perfil: '2/4',
      encarnacao: { angulo: 'Ângulo Direito', quarto_de_cruz: 'Quarto 9' },
    } as unknown as HumanDesignData);
    component.startEdit();
    expect(form().controls.autoridade.value).toBe('');
    expect(form().controls.autoridade.touched).toBe(true);
    expect(form().controls.quarto_cruz.value).toBe('');
    expect(form().controls.perfil.value).toBe('2/4');
    expect(form().controls.perfil.touched).toBe(false);
  });

  describe('grade dos centros', () => {
    const centrosGravados = {
      definidos: 'G, Garganta, Ajna',
      indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
      abertos: 'Baço',
    };

    it('lê o texto gravado para a grade', () => {
      component.humanDesignData.set({
        centros_energeticos: centrosGravados,
      } as unknown as HumanDesignData);
      component.startEdit();
      const centros = form().controls.centros.controls;
      expect(centros.G.value).toBe('definido');
      expect(centros['Baço'].value).toBe('aberto');
      expect(form().controls.centros.valid).toBe(true);
    });

    it('nome desconhecido deixa o centro sem marcação e com erro', () => {
      component.humanDesignData.set({
        centros_energeticos: { ...centrosGravados, abertos: 'Esplênico' },
      } as unknown as HumanDesignData);
      component.startEdit();
      const baco = form().controls.centros.controls['Baço'];
      expect(baco.value).toBe('');
      expect(baco.touched).toBe(true);
      expect(form().controls.centros.valid).toBe(false);
    });

    it('envia os 3 textos de hoje, na ordem da grade', async () => {
      form().controls.centros.setValue({
        Cabeça: 'indefinido',
        Ajna: 'definido',
        Garganta: 'definido',
        G: 'definido',
        Coração: 'indefinido',
        Sacral: 'indefinido',
        'Plexo Solar': 'indefinido',
        Baço: 'aberto',
        Raiz: 'indefinido',
      });
      await component.saveHumanDesignData();
      const enviado = hdService.createHumanDesignByUser.calls.mostRecent().args[0];
      expect(enviado.centros_energeticos).toEqual({
        definidos: 'Ajna, Garganta, G',
        indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
        abertos: 'Baço',
      });
    });

    it('centro sem marcação aparece no resumo de pendências', async () => {
      await fixture.whenStable();
      await component.salvar();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelectorAll('.state-row.is-missing').length).toBe(9);
      expect(el.querySelector('.form-pending')!.textContent).toContain('Centro Cabeça');
    });
  });

  describe('formatos', () => {
    it('canal no formato 10-20', () => {
      const canal = component.canais.at(0).get('id')!;
      canal.setValue('10 20');
      expect(canal.hasError('pattern')).toBe(true);
      canal.setValue('10-20');
      expect(canal.valid).toBe(true);
    });

    it('ativação é portão de 1 a 64', () => {
      const sol = form().controls.personalidade_sol;
      sol.setValue('65');
      expect(sol.hasError('inteiroEntre')).toBe(true);
      sol.setValue('64');
      expect(sol.valid).toBe(true);
    });

    it('portões no formato 4/49 - 23/43', () => {
      const portoes = form().controls.portoes;
      portoes.setValue('4/49-23/43');
      expect(portoes.hasError('pattern')).toBe(true);
      portoes.setValue('4/49 - 23/43');
      expect(portoes.valid).toBe(true);
    });

    it('a tabela de ativações tem um campo por lado e planeta', async () => {
      await fixture.whenStable();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const rotulos = Array.from(el.querySelectorAll('#dh-ativacoes label')).map((l) =>
        l.textContent!.trim(),
      );
      expect(rotulos).toEqual([
        'Personalidade, Sol',
        'Personalidade, Terra',
        'Personalidade, Lua',
        'Desenho, Sol',
        'Desenho, Terra',
        'Desenho, Lua',
      ]);
    });
  });

  it('o bloco de leitura mostra as seções do formulário em lista de definição', async () => {
    const status = TestBed.inject(DnaStatusService) as unknown as {
      getStatusByUserId: () => unknown;
    };
    status.getStatusByUserId = () => of({ human_design: true });
    hdService.getByUserId.and.returnValue(
      of({
        tipo_aurico: 'Projetora',
        autoridade: 'Ego',
        perfil: '2/4',
        centros_energeticos: { definidos: 'G', indefinidos: '', abertos: '' },
        canais: [{ id: '10-20', nome: 'Despertar' }],
      } as unknown as HumanDesignData),
    );
    await fixture.whenStable();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const titulos = Array.from(el.querySelectorAll('.data-section h3')).map((h) =>
      h.textContent!.trim(),
    );
    expect(titulos).toEqual([
      'Tipo',
      'Autoridade e perfil',
      'Centros',
      'Canais',
      'Ativações',
      'Encarnação',
    ]);
    expect(el.querySelector('.data-list dd')!.textContent).toContain('Projetora');
    expect(el.textContent).toContain('Nenhum');
  });
});

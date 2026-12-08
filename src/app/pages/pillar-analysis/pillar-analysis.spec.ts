import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { SupplyService } from '../../core/services/supply.service';
import { UserService } from '../../core/services/user.service';
import { SupplyGestao } from '../../core/models/supply.model';
import { UserData } from '../../core/models/userdata.model';
import { PillarAnalysis, textoEdicao } from './pillar-analysis';

function modulo(module: string, extra: Partial<SupplyGestao> = {}): SupplyGestao {
  return {
    id: `u1-astrology-${module}`,
    pillar: 'astrology',
    module,
    userId: 'u1',
    topics: [{ title: `Tópico ${module}`, items: ['item 1', 'item 2'] }],
    editadoPorNome: null,
    ...extra,
  };
}

describe('PillarAnalysis (spec 013)', () => {
  let fixture: ComponentFixture<PillarAnalysis>;
  let supply: jasmine.SpyObj<SupplyService>;
  let users: jasmine.SpyObj<UserService>;

  async function montar(lista: SupplyGestao[] | HttpErrorResponse) {
    supply = jasmine.createSpyObj<SupplyService>('SupplyService', [
      'listarDaGestao',
      'editarTopico',
    ]);
    users = jasmine.createSpyObj<UserService>('UserService', ['findUserById']);
    users.findUserById.and.returnValue(
      of({ fullName: 'Ana Souza Dias', pronoun: 'feminino' } as unknown as UserData),
    );
    supply.listarDaGestao.and.returnValue(
      lista instanceof HttpErrorResponse ? throwError(() => lista) : of(lista),
    );

    TestBed.configureTestingModule({
      imports: [PillarAnalysis],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        { provide: SupplyService, useValue: supply },
        { provide: UserService, useValue: users },
      ],
    });
    fixture = TestBed.createComponent(PillarAnalysis);
    fixture.componentRef.setInput('userId', 'u1');
    fixture.componentRef.setInput('pilar', 'astrology');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('lista as seções do catálogo com os tópicos gerados', async () => {
    await montar([modulo('sol'), modulo('lua')]);
    expect(supply.listarDaGestao).toHaveBeenCalledWith('u1', 'astrology');
    expect(texto()).toContain('Tópico sol');
    expect(texto()).toContain('Tópico lua');
    expect(texto()).toContain('Este módulo ainda não foi gerado.');
    const indice = fixture.nativeElement.querySelectorAll('.indice-item');
    expect(indice.length).toBe(11);
  });

  it('marca a seção que a usuária não vê', async () => {
    await montar([modulo('conclusao')]);
    expect(texto()).toContain('Não aparece para a usuária');
  });

  it('mostra o selo de edição', async () => {
    await montar([modulo('sol', { editadoEm: '2026-12-08T12:00:00.000Z', editadoPorNome: 'Bia' })]);
    expect(texto()).toContain('Editado por Bia em');
  });

  it('vazio: avisa e oferece voltar à ficha', async () => {
    await montar([]);
    expect(texto()).toContain('A análise deste pilar ainda não foi gerada.');
  });

  it('erro (ex.: 403 de outra analista) mostra a mensagem com Tentar novamente', async () => {
    await montar(new HttpErrorResponse({ status: 403 }));
    expect(texto()).toContain('Você não tem permissão');
    expect(texto()).toContain('Tentar novamente');
  });

  it('abre no topo da página (não herda a rolagem da ficha)', async () => {
    spyOn(window, 'scrollTo');
    await montar([modulo('sol')]);
    expect(window.scrollTo as jasmine.Spy).toHaveBeenCalledWith({ top: 0 });
  });

  it('Voltar leva à ficha, com o primeiro nome', async () => {
    await montar([modulo('sol')]);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    const voltar = fixture.nativeElement.querySelector('.band-back') as HTMLButtonElement;
    expect(voltar.textContent).toContain('Ficha de Ana');
    voltar.click();
    expect(router.navigate).toHaveBeenCalledWith(['/user-supply', 'u1']);
  });
});

describe('PillarAnalysis — edição por tópico (spec 013)', () => {
  let fixture: ComponentFixture<PillarAnalysis>;
  let supply: jasmine.SpyObj<SupplyService>;

  beforeEach(async () => {
    supply = jasmine.createSpyObj<SupplyService>('SupplyService', [
      'listarDaGestao',
      'editarTopico',
    ]);
    const users = jasmine.createSpyObj<UserService>('UserService', ['findUserById']);
    users.findUserById.and.returnValue(of({ fullName: 'Ana' } as unknown as UserData));
    supply.listarDaGestao.and.returnValue(of([modulo('sol'), modulo('lua')]));
    TestBed.configureTestingModule({
      imports: [PillarAnalysis],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        { provide: SupplyService, useValue: supply },
        { provide: UserService, useValue: users },
      ],
    });
    fixture = TestBed.createComponent(PillarAnalysis);
    fixture.componentRef.setInput('userId', 'u1');
    fixture.componentRef.setInput('pilar', 'astrology');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  async function render() {
    fixture.detectChanges();
    await fixture.whenStable();
  }
  const editar = () => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.btn-editar'),
  ];

  it('um tópico por vez: os outros botões Editar ficam desabilitados', async () => {
    expect(editar().length).toBe(2);
    editar()[0].click();
    await render();
    expect(fixture.componentInstance.temEdicaoAberta()).toBeTrue();
    expect(editar().every((b) => b.disabled)).toBeTrue();
  });

  it('salvar troca o módulo pelo devolvido, com o selo, e fecha a edição', async () => {
    supply.editarTopico.and.returnValue(
      of(
        modulo('sol', {
          topics: [{ title: 'Novo', items: ['x'] }],
          editadoEm: '2026-12-08T12:00:00.000Z',
          editadoPorNome: 'Bia',
        }),
      ),
    );
    const pagina = fixture.componentInstance;
    pagina.abrirEdicao('sol', 0);
    await pagina.salvarTopico('sol', 0, { title: 'Novo', items: ['x'] });
    await render();

    expect(supply.editarTopico).toHaveBeenCalledWith('u1', 'astrology', 'sol', 0, {
      title: 'Novo',
      items: ['x'],
    });
    expect(pagina.editando()).toBeNull();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Novo');
    expect(texto).toContain('Editado por Bia');
    expect(texto).toContain('Tópico lua');
  });

  it('erro ao salvar: mensagem do servidor no editor e a edição continua aberta', async () => {
    supply.editarTopico.and.returnValue(
      throwError(
        () => new HttpErrorResponse({ status: 400, error: { message: ['Item muito longo.'] } }),
      ),
    );
    const pagina = fixture.componentInstance;
    pagina.abrirEdicao('sol', 0);
    await pagina.salvarTopico('sol', 0, { title: 'Novo', items: ['x'] });
    await render();

    expect(pagina.editando()).toBe('sol:0');
    expect(pagina.erroEdicao()).toBe('Item muito longo.');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Item muito longo.');
  });

  it('cancelar fecha sem chamar a API', async () => {
    const pagina = fixture.componentInstance;
    pagina.abrirEdicao('lua', 0);
    pagina.cancelarEdicao();
    expect(pagina.temEdicaoAberta()).toBeFalse();
    expect(supply.editarTopico).not.toHaveBeenCalled();
  });
});

describe('textoEdicao', () => {
  it('sem edição → null', () => {
    expect(textoEdicao({ editadoPorNome: null })).toBeNull();
  });

  it('sem nome (conta excluída) → "alguém da equipe"', () => {
    expect(textoEdicao({ editadoEm: '2026-12-08T12:00:00.000Z', editadoPorNome: null })).toMatch(
      /^Editado por alguém da equipe em \d{2}\/12\/2026 às \d{2}:\d{2}$/,
    );
  });
});

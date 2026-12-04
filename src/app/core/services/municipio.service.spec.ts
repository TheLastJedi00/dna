import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { MunicipioService, municipioPorNome, normalizarNome } from './municipio.service';
import { environment } from '../../../environments/environment';

describe('MunicipioService', () => {
  let service: MunicipioService;
  let http: HttpTestingController;
  const api = `${environment.apiUrl}/municipios`;
  const PA = [
    { ibge: 1500107, nome: 'Abaetetuba' },
    { ibge: 1501402, nome: 'Belém' },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(MunicipioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('busca as cidades da UF', async () => {
    const lista = firstValueFrom(service.daUf('PA'));
    const req = http.expectOne((r) => r.url === api);
    expect(req.request.params.get('uf')).toBe('PA');
    req.flush(PA);
    expect(await lista).toEqual(PA);
  });

  it('guarda em cache por UF: a segunda busca não vai à API', async () => {
    const primeira = firstValueFrom(service.daUf('PA'));
    http.expectOne((r) => r.url === api).flush(PA);
    await primeira;
    expect(await firstValueFrom(service.daUf('PA'))).toEqual(PA);
    http.expectNone((r) => r.url === api);
  });

  it('erro não fica em cache', async () => {
    const falha = firstValueFrom(service.daUf('PA'));
    http.expectOne((r) => r.url === api).flush('x', { status: 500, statusText: 'x' });
    await expectAsync(falha).toBeRejected();
    service.daUf('PA').subscribe();
    http.expectOne((r) => r.url === api).flush(PA);
  });
});

describe('municipioPorNome', () => {
  const lista = [
    { ibge: 1501402, nome: 'Belém' },
    { ibge: 1500107, nome: 'Abaetetuba' },
  ];

  it('acha sem acento, sem caixa e com espaços a mais', () => {
    expect(normalizarNome('  São   Paulo ')).toBe('sao paulo');
    expect(municipioPorNome(lista, 'belem')?.ibge).toBe(1501402);
    expect(municipioPorNome(lista, ' BELÉM ')?.ibge).toBe(1501402);
  });

  it('nome fora da lista: null', () => {
    expect(municipioPorNome(lista, 'Atlântida')).toBeNull();
    expect(municipioPorNome(lista, '')).toBeNull();
  });
});

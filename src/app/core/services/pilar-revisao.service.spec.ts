import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { PilarRevisaoService } from './pilar-revisao.service';
import { environment } from '../../../environments/environment';

describe('PilarRevisaoService', () => {
  let service: PilarRevisaoService;
  let http: HttpTestingController;
  const api = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(PilarRevisaoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pilar do usuário', async () => {
    const r = firstValueFrom(service.doUsuario('astrology', 'u1'));
    http.expectOne(`${api}/astrology/user/u1`).flush({ id: 'a1', revisao: 'a_revisar' });
    expect(await r).toEqual({ id: 'a1', revisao: 'a_revisar' });
  });

  it('pilar inexistente (404) é null', async () => {
    const r = firstValueFrom(service.doUsuario('numerology', 'u1'));
    http
      .expectOne(`${api}/numerology/user/u1`)
      .flush('x', { status: 404, statusText: 'Not Found' });
    expect(await r).toBeNull();
  });

  it('outro erro propaga', async () => {
    const r = firstValueFrom(service.doUsuario('numerology', 'u1'));
    http.expectOne(`${api}/numerology/user/u1`).flush('x', { status: 500, statusText: 'x' });
    await expectAsync(r).toBeRejected();
  });

  it('preencher e confirmar', () => {
    service.preencher('human-design', 'u1').subscribe();
    expect(http.expectOne(`${api}/human-design/preencher/u1`).request.method).toBe('POST');
    service.confirmar('human-design', 'hd1').subscribe();
    expect(http.expectOne(`${api}/human-design/hd1/confirmar`).request.method).toBe('POST');
  });
});

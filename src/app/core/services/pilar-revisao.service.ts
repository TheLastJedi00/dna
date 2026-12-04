import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CamposDeRevisao } from '../models/revisao.model';
import { SHOW_ERROR_MODAL } from '../interceptors/error-interceptor';

export type Pilar = 'human-design' | 'numerology' | 'astrology';

/** Pilar como a ficha precisa: id e situação de revisão. */
export type PilarDoUsuario = CamposDeRevisao & { id: string };

/**
 * Preenchimento automático e revisão dos pilares (spec 012, Estratégias 6 e 7).
 */
@Injectable({ providedIn: 'root' })
export class PilarRevisaoService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /** Pilar do usuário, ou `null` se ainda não existe. */
  doUsuario(pilar: Pilar, userId: string): Observable<PilarDoUsuario | null> {
    return this.http
      .get<PilarDoUsuario>(`${this.api}/${pilar}/user/${userId}`)
      .pipe(
        catchError((e) =>
          e instanceof HttpErrorResponse && e.status === 404 ? of(null) : throwError(() => e),
        ),
      );
  }

  /**
   * Calcula e grava o pilar vazio. O 422 (cidade fora da lista) é tratado pela
   * ficha, que leva ao cadastro: sem o modal global.
   */
  preencher(pilar: Pilar, userId: string): Observable<void> {
    return this.http.post<void>(
      `${this.api}/${pilar}/preencher/${userId}`,
      {},
      { context: new HttpContext().set(SHOW_ERROR_MODAL, false) },
    );
  }

  /** "Confirmar sem alterar". */
  confirmar(pilar: Pilar, id: string): Observable<void> {
    return this.http.post<void>(`${this.api}/${pilar}/${id}/confirmar`, {});
  }
}

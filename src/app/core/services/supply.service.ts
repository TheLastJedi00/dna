import { HttpClient, HttpContext } from '@angular/common/http';
import { SHOW_ERROR_MODAL } from '../interceptors/error-interceptor';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';
import { Supply, SupplyGestao, Topic } from '../models/supply.model';
import { PilarAnalise } from '../constants/supply-catalog';

@Injectable({
  providedIn: 'root',
})
export class SupplyService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/supply`;

  isSupplyForThisUser(userId: string, pillar: string) {
    return this.http.get<boolean>(`${this.api}/check/${userId}/${pillar}`);
  }

  getHumanDesignModule(userId: string, module: string): Observable<Supply> {
    return this.http.get<Supply>(`${this.api}/human-design/${module}/${userId}`);
  }

  getNumerologyModule(userId: string, module: string): Observable<Supply> {
    return this.http.get<Supply>(`${this.api}/numerology/${module}/${userId}`);
  }

  getAstrologyModule(userId: string, module: string): Observable<Supply> {
    return this.http.get<Supply>(`${this.api}/astrology/${module}/${userId}`);
  }

  getPerfectPlain(userId: string): Observable<Supply> {
    return this.http.get<Supply>(`${this.api}/perfect-plain/${userId}`);
  }

  createModule(userId: string, pillar: string, module: string) {
    // Backend: POST /supply/:pillar/:module/:userId
    return this.http.post<any>(`${this.api}/${pillar}/${module}/${userId}`, module);
  }

  createFullPillar(pillar: string, userId: string) {
    return this.http.post<any>(`${this.api}/${pillar}/${userId}`, null);
  }

  /** Spec 013: todos os módulos gerados do pilar, para a tela da gestão. */
  listarDaGestao(userId: string, pilar: PilarAnalise): Observable<SupplyGestao[]> {
    return this.http.get<SupplyGestao[]>(`${this.api}/gestao/${userId}/${pilar}`);
  }

  /** Spec 013: troca um tópico (título e itens) de um módulo gerado. */
  editarTopico(
    userId: string,
    pilar: PilarAnalise,
    modulo: string,
    indice: number,
    topico: Topic,
  ): Observable<SupplyGestao> {
    return this.http.patch<SupplyGestao>(
      `${this.api}/gestao/${userId}/${pilar}/${modulo}/topicos/${indice}`,
      { title: topico.title, items: topico.items },
      // O erro aparece dentro do editor, que mantém o rascunho.
      { context: new HttpContext().set(SHOW_ERROR_MODAL, false) },
    );
  }
}
